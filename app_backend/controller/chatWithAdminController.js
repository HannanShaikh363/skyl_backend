const getErrorCode = require("../utils/error");
const { errorResponse, successResponse } = require("../utils/responseHandler");
const { errorName, successName } = require("../utils/constants");
const { chatWithAdmins, users, messageWithAdmins, notifications, Sequelize } = require("../db/models");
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

    const { message, toId: requestToId } = req.body;
    let toId;

    // ✅ Case 1: Non-admin user → message always goes to admin
    if (loggedInUser.role.id !== successName.ADMINROLEID) {
      const admin = await users.findOne({
        where: { role_id: 1, is_active: true },
        attributes: ["id"],
      });

      if (!admin) {
        deleteUploadedImageIfExists(req, "chats");
        return errorResponse(res, getErrorCode(errorName.ADMINNOTFOUND));
      }

      toId = admin.id;
    }
    // ✅ Case 2: Admin user → must specify `toId` in request body
    else {
      if (!requestToId) {
        deleteUploadedImageIfExists(req, "chats");
        return errorResponse(res, getErrorCode(errorName.BADREQUEST));
      }
      toId = requestToId;
    }

    // ✅ Start transaction
    transaction = await chatWithAdmins.sequelize.transaction();

    // ✅ Check if chat already exists between these users
    let chat = await chatWithAdmins.findOne({
      where: {
        [Op.or]: [
          { [Op.and]: [{ to: toId }, { from: loggedInUser.id }] },
          { [Op.and]: [{ to: loggedInUser.id }, { from: toId }] },
        ],
      },
      transaction,
    });

    // ✅ If no chat exists, create one
    if (!chat) {
      chat = await chatWithAdmins.create(
        { from: loggedInUser.id, to: toId },
        { transaction }
      );
    }

    // ✅ Handle media uploads
    const mediaImagePaths = (req.files?.media || []).map(
      (img) => `/public/chats/${img.filename}`
    );

    // ✅ Create message
    const newMessage = await messageWithAdmins.create(
      {
        media: mediaImagePaths,
        message,
        sender_id: loggedInUser.id,
        chat_id: chat.id,
      },
      { transaction }
    );

    // ✅ Emit socket event
    const io = getIO();
    io.to(String(chat.id)).emit("newMessage", {
      message: newMessage,
      senderId: loggedInUser.id,
      chatId: chat.id,
    });

    const sender = await users.findByPk(loggedInUser.id);
    const receiver = await users.findByPk(toId);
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
      [Op.or]: [{ to: userId }, { from: userId }],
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

    const chats = await chatWithAdmins.findAll({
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
    const lastMessages = await messageWithAdmins.findAll({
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
    const unreadCounts = await messageWithAdmins.findAll({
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

    const chat = await chatWithAdmins.findByPk(id);
    if (!chat) {
      return errorResponse(res, getErrorCode(errorName.CHATSNOTFOUND));
    }

    const whereClause = {
      chat_id: id,
    };

    if (numCursor) {
      whereClause.id = { [Op.lte]: numCursor };
    }

    const messages = await messageWithAdmins.findAll({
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
      await messageWithAdmins.update(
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
    const { toId } = req.body;
    let chat = await chatWithAdmins.findOne({
      where: {
        [Op.or]: [
          { [Op.and]: [{ to: toId }, { from: fromId }] },
          { [Op.and]: [{ to: fromId }, { from: toId }] },
        ],
      },
    });

    if (!chat) {
      chat = await chatWithAdmins.create({ from: fromId, to: toId });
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

module.exports = { sendMessage, getAllChats, getAllMessages, getOrCreateChat };
