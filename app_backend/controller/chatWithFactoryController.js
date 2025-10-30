const getErrorCode = require("../utils/error");
const { errorResponse, successResponse } = require("../utils/responseHandler");
const { errorName, successName } = require("../utils/constants");
const { chatWithFactory, users, messageWithFactory, notifications, Sequelize, factoryAdmins } = require("../db/models");
const { Op } = require("sequelize");
const { createFilter, deleteUploadedImageIfExists } = require("../helper/helper");
//sockect
const { getIO } = require("../../http-server");

const sendMessage = async (req, res) => {
  let transaction;
  try {
    const loggedInUser = req.user;
    if (!loggedInUser) {
      deleteUploadedImageIfExists(req, "chats");
      return errorResponse(res, getErrorCode(errorName.USERNOTFOUND));
    }

    const { message, to_id, factory_id, type } = req.body;

    // ✅ Start transaction
    transaction = await chatWithFactory.sequelize.transaction();

    // ✅ Check if chat already exists between these users
    let chat = await chatWithFactory.findOne({
      where: {
        type,
        [Op.or]: [
          { [Op.and]: [{ to: to_id }, { from: loggedInUser.id }] },
          { [Op.and]: [{ to: loggedInUser.id }, { from: to_id }] },
          { assigned_user: loggedInUser.id },
        ],
      },
      order: [["id", "DESC"]], // ✅ Get latest chat first
      transaction,
    });


    // ✅ If no chat exists, create one
    if (!chat) {
      chat = await chatWithFactory.create(
        { from: loggedInUser.id, to: to_id, factory_id: factory_id, type: type },
        { transaction }
      );
    }

    // ✅ Handle media uploads
    const mediaImagePaths = (req.files?.media || []).map(
      (img) => `/public/chats/${img.filename}`
    );
    // ✅ Determine correct sender_id
    let senderId = loggedInUser.id;
    const supportRecord = await factoryAdmins.findOne({
      where: {
        user_id: loggedInUser.id,
        factory_id,
        user_role: "support",
      },
    });
    if (supportRecord) {
      const adminRecord = await factoryAdmins.findOne({
        where: {
          factory_id,
          user_role: "super admin",
        },
      });

      if (adminRecord) {
        senderId = adminRecord.user_id;
      }
    }
    // ✅ Create message
    const newMessage = await messageWithFactory.create(
      {
        media: mediaImagePaths,
        message,
        sender_id: senderId,
        chat_id: chat.id,
      },
      { transaction }
    );

    // ✅ Emit socket event
    const io = getIO();
    console.log("📡 Emitting to room:", chat.id);
    io.to(String(chat.id)).emit("newMessage", {
      message: newMessage,
      senderId,
      chatId: chat.id,
    });

    const sender = await users.findByPk(loggedInUser.id);
    const receiver = await users.findByPk(to_id);
    // if (receiver) {
    //   await Notifications.create({
    //     user_id: toId,
    //     title: "New Message",
    //     sub_title: `You have a message from ${sender?.name || "a user"}`,
    //     data: {
    //       chat_id: chat.id,
    //       message_id: newMessage.id,
    //       sender_id: fromId,
    //       sender_name: sender?.name,
    //       message: message,
    //     },
    //   });

    //   const validFcmTokens = Array.isArray(receiver?.fcm_token)
    //     ? receiver.fcm_token.filter(
    //       (token) => typeof token === "string" && token.trim() !== ""
    //     )
    //     : [];

    //   if (receiver.is_notification && validFcmTokens.length > 0) {
    //     await sendNotification(
    //       validFcmTokens,
    //       "New Message",
    //       `You have a message from ${sender?.name || "a user"}`,
    //       {
    //         chat_id: chat.id,
    //         sender_id: fromId,
    //         message: message,
    //       }
    //     );
    //   }
    // }
    await transaction.commit();

    return successResponse(
      res,
      successName.MESSAGECREATED,
      { data: newMessage },
      201
    );
  } catch (error) {
    deleteUploadedImageIfExists(req, "chats");
    if (transaction) await transaction.rollback();
    console.error("Error in sending message API:", error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};


//get all chats

const getAllChats = async (req, res) => {
  try {
    // Defensive check
    if (!req.user || !req.user.id) {
      return errorResponse(res, getErrorCode(errorName.UNAUTHORIZED));
    }
    const { cursor, limit } = req.query;
    const numCursor = parseInt(cursor) || null;
    const numLimit = parseInt(limit) || 10;
    const userId = req.user?.id;

    if (!userId) {
      return errorResponse(res, getErrorCode(errorName.USERNOTFOUND));
    }

    const check = {
      [Op.or]: [{ to: userId }, { from: userId }, { assigned_user: userId }],
    };

    if (numCursor !== null) {
      check.id = { [Op.lte]: numCursor };
    }

    const checkwhere = await createFilter(check);
    const whereClause = { ...checkwhere };

    const includeOptions = [
      {
        model: users,
        as: "FromUser",
        attributes: ["id", "name", "email", "profile_pic"],
      },
      {
        model: users,
        as: "ToUser",
        attributes: ["id", "name", "email", "profile_pic"],
      },
    ];

    const chats = await chatWithFactory.findAll({
      where: whereClause,
      include: includeOptions,
      order: [["created_at", "DESC"]],
      limit: numLimit + 1, // Fetch one extra to check if next page exists
      raw: false,
      nest: true,
    });

    if (chats.length === 0) {
      return errorResponse(res, getErrorCode(errorName.CHATSNOTFOUND));
    }

    const chatIds = chats.map((chat) => chat.id);

    // Get last messages
    const lastMessages = await messageWithFactory.findAll({
      where: { chat_id: { [Op.in]: chatIds } },
      attributes: [
        "id",
        "message",
        "sender_id",
        "is_read",
        "media",
        "createdAt",
        "chat_id",
      ],
      order: [["createdAt", "DESC"]],
      raw: true,
    });

    const lastMessageMap = {};
    for (const msg of lastMessages) {
      if (!lastMessageMap[msg.chat_id]) {
        lastMessageMap[msg.chat_id] = msg;
      }
    }

    // Get unread counts
    const unreadCounts = await messageWithFactory.findAll({
      where: {
        chat_id: { [Op.in]: chatIds },
        is_read: false,
        sender_id: { [Op.ne]: userId }, // exclude messages sent by the current user
      },
      attributes: [
        "chat_id",
        [Sequelize.fn("COUNT", Sequelize.col("id")), "unreadCount"],
      ],
      group: ["chat_id"],
      raw: true,
    });

    const unreadCountMap = {};
    for (const item of unreadCounts) {
      unreadCountMap[item.chat_id] = parseInt(item.unreadCount, 10);
    }

    // Merge last message and unread count into chats
    const chatData = chats.map((chat) => {
      const chatJson = chat.toJSON();
      chatJson.lastMessage = lastMessageMap[chat.id] || null;
      chatJson.unreadCount = unreadCountMap[chat.id] || 0;
      return chatJson;
    });

    // Pagination
    const hasMore = chats.length > numLimit;
    const actualData = hasMore ? chatData.slice(0, numLimit) : chatData;
    const nextCursor = hasMore ? actualData[actualData.length - 1].id : null;

    return successResponse(
      res,
      successName.CHATSFETCHED,
      {
        data: actualData,
        nextCursor,
      },
      200
    );
  } catch (error) {
    console.log("Error in Get all chats API", error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const getAllMessages = async (req, res) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return errorResponse(res, getErrorCode(errorName.USERNOTFOUND));
    }

    const numCursor = parseInt(req.query.cursor) || null;
    const numLimit = parseInt(req.query.limit) || 10;

    const id = req.params?.id;

    const chat = await chatWithFactory.findOne({
      where: {
        id,
        [Op.or]: [
          { to: userId },
          { from: userId },
          { assigned_user: userId },
        ],
      },
    });
    if (!chat) {
      return errorResponse(res, getErrorCode(errorName.CHATSNOTFOUND));
    }

    const whereClause = {
      chat_id: id,
    };

    if (numCursor) {
      whereClause.id = { [Op.lte]: numCursor };
    }

    const messages = await messageWithFactory.findAll({
      where: whereClause,
      include: [
        {
          model: users,
          as: "Sender",
          attributes: ["id", "name", "profile_pic"],
        },
      ],
      order: [["id", "DESC"]],
      limit: numLimit + 1,
    });

    // ✅ Mark messages as read if they are from someone else and not already read
    const unreadMessageIds = messages
      .filter((msg) => msg.sender_id !== userId && !msg.is_read)
      .map((msg) => msg.id);

    if (unreadMessageIds.length > 0) {
      await messageWithFactory.update(
        { is_read: true },
        {
          where: {
            id: unreadMessageIds,
          },
        }
      );
    }

    const nextCursor =
      messages.length > numLimit ? messages[messages.length - 1].id : null;

    const resultMessages =
      messages.length > numLimit ? messages.slice(0, numLimit) : messages;

    return successResponse(
      res,
      successName.FETCHEDSUCCESS,
      {
        messages: resultMessages,
        nextCursor: nextCursor,
      },
      200
    );
  } catch (error) {
    console.log("Error in getMessagesByChatId API:", error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

// POST /chat/get-or-create
const getOrCreateChat = async (req, res) => {
  try {
    const fromId = req.user.id;
    const { to_id, factory_id, type } = req.body;
    let chat = await chatWithFactory.findOne({
      where: {
        type,
        [Op.or]: [
          { [Op.and]: [{ to: to_id }, { from: fromId }] },
          { [Op.and]: [{ to: fromId }, { from: to_id }] },
        ],
      },
    });

    if (!chat) {
      chat = await chatWithFactory.create({ from: fromId, to: to_id, factory_id: factory_id, type: type });
    }

    return successResponse(
      res,
      successName.CHATSFETCHED,
      { data: { chatId: chat.id } },
      200
    );
  } catch (error) {
    console.log("Error in Get or create Chat API", error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const listSupports = async (req, res) => {
  try {
    const loggedInUser = req.user;
    const { factory_id } = req.body;
    if (loggedInUser.role.id != successName.MANUFACTURERID) {
      return errorResponse(res, getErrorCode(errorName.INVALIDUSER));
    }
    const supportUsers = await factoryAdmins.findAll({
      where: {
        factory_id, user_role: 'support',
      },
      include: [
        {
          model: users,
          as: "user",
          attributes: ["id", "name", "email", "profile_pic"],
        },
      ],
    });
    return successResponse(res, successName.SUCCESS, supportUsers, 200);
  } catch (error) {
    console.log(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const assignUser = async (req, res) => {
  try {
    const { chat_id, user_id, factory_id } = req.body;
    if (!chat_id || !user_id) return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
    const chat = await chatWithFactory.findByPk(chat_id);
    if (!chat) return errorResponse(res, getErrorCode(errorName.CHATSNOTFOUND));
    const supportUsers = await factoryAdmins.findOne({
      where: {
        factory_id, user_role: 'support', user_id
      }
    });
    if (!supportUsers) return errorResponse(res, getErrorCode(errorName.INVALIDFACTORYUSER));
    chat.assigned_user = user_id;
    await chat.save();
    return successResponse(res, successName.CHATASSIGNED, 200);
  } catch (error) {
    console.log(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

module.exports = { sendMessage, getAllChats, getAllMessages, getOrCreateChat, listSupports, assignUser };
