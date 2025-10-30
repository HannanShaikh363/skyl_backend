const { users, factoryAdmins, roles, factories, walletTransactions } = require("../db/models");
const { errorResponse, successResponse } = require("../utils/responseHandler.js");
const { errorName, successName } = require("../utils/constants.js");
const getErrorCode = require("../utils/error.js");
const validator = require("validator");
const { where, Op } = require("sequelize");

const getUsers = async (req, res) => {
  try {
    const search = req.query.search ? req.query.search.trim().toLowerCase() : '';
    const role_id = req.query.role_id ? parseInt(req.query.role_id) : null;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;

    const whereCondition = {};
    if (search) {
      whereCondition[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { phone: { [Op.iLike]: `%${search}%` } },
        { address: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } }
      ];
    }
    if (role_id) {
      whereCondition.role_id = role_id;
    }

    // Get users with count for pagination
    const { rows, count } = await users.findAndCountAll({
      where: whereCondition,
      limit,
      offset,
      order: [['id', 'desc']]
    });

    const usersData = rows.map(u => u.get({ plain: true }));

    return successResponse(res, successName.SUCCESS, {
      users: usersData,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit)
      }
    }, 200);

  } catch (error) {
    console.error(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};


const createUser = async (req, res) => {
  try {
    const { name, email, address, phone, password, role_id, factory_id, user_role } = req.body;
    // console.log(req);return false;


    if (!name || !email || !password || !role_id) {
      return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
    }

    if (!validator.isLength(name.trim(), { min: 3, max: 50 }) || !/^[a-zA-Z\s]+$/.test(name.trim())) {
      return errorResponse(res, getErrorCode(errorName.INVALIDNAME));
    }
    if (!validator.isEmail(email)) {
      return errorResponse(res, getErrorCode(errorName.INVALIDEMAIL));
    }
    if (!validator.isMobilePhone(phone.toString(), "any", { strictMode: true })) {
      return errorResponse(res, getErrorCode(errorName.INVALIDPHONE));
    }

    if (!validator.isStrongPassword(password, {
      minLength: 8,
      minLowercase: 1,
      minUppercase: 1,
      minNumbers: 1,
      minSymbols: 1
    })) {
      return errorResponse(res, getErrorCode(errorName.PASSWORDTOOSHORT));
    };
    const role = await roles.findByPk(role_id);
    if (!role) return errorResponse(res, getErrorCode(errorName.INVALIDROLE));
    let factory = null;

    // 🟢 Manufacturer Validation
    if (role_id == successName.MANUFACTURERID) {
      if (!factory_id) return errorResponse(res, getErrorCode(errorName.INVALIDFACTORY));

      const id = parseInt(factory_id);
      factory = await factories.findByPk(id);
      if (!factory) return errorResponse(res, getErrorCode(errorName.INVALIDFACTORY));

      // 🟢 user_role must be provided and valid
      const validRoles = ["super admin", "sub admin", "manager", "support"];
      if (!user_role || !validRoles.includes(user_role.toLowerCase())) {
        return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
      }

      // 🟢 Only one super admin per factory
      if (user_role.toLowerCase() === "super admin") {
        const existingSuper = await factoryAdmins.findOne({
          where: { factory_id: factory.id, user_role: "super admin" }
        });
        if (existingSuper) {
          return errorResponse(res, getErrorCode(errorName.SUPERADMINALREADYEXIST));
        }
      }
    }
    // console.log(factory);return false;
    const existing = await users.findOne({ where: { [Op.or]: [{ email }, { phone }] } });
    if (existing) return errorResponse(res, getErrorCode(errorName.ALREADYEXIST));

    let profile_pic = null;
    if (req.file) {
      const allowedMimeTypes = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
      if (!allowedMimeTypes.includes(req.file.mimetype)) {
        return errorResponse(res, getErrorCode(errorName.INVALIDFILETYPE));
      }
      if (req.file.size > 5 * 1024 * 1024) {
        return errorResponse(res, getErrorCode(errorName.FILETOOLARGE));
      }

      profile_pic = `/public/user/${req.file.filename}`;
    }

    const user = await users.create({ name, email, address, phone, password, role_id: role.id, profile_pic });
    if (factory_id && role_id == successName.MANUFACTURERID) {


      await factoryAdmins.create({ user_id: user.id, factory_id: factory.id, user_role });
    }
    return successResponse(
      res,
      successName.CREATED,
      {
        user: user
      },
      201
    );
  } catch (error) {
    console.log(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));

  }
};
const updateuser = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, address, phone, password, role_id, factory_id, user_role } = req.body;

    if (!id) return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));

    const user = await users.findByPk(id);
    if (!user) return errorResponse(res, getErrorCode(errorName.USERNOTFOUND));

    if (!name && !email && !phone && !address && !password && !role_id && !factory_id && !req.file) {
      return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
    }

    if (name && (!validator.isLength(name.trim(), { min: 3, max: 50 }) || !/^[a-zA-Z\s]+$/.test(name.trim()))) {
      return errorResponse(res, getErrorCode(errorName.INVALIDNAME));
    }

    if (email && !validator.isEmail(email)) {
      return errorResponse(res, getErrorCode(errorName.INVALIDEMAIL));
    }

    if (phone && !validator.isMobilePhone(phone.toString(), "any", { strictMode: true })) {
      return errorResponse(res, getErrorCode(errorName.INVALIDPHONE));
    }

    if (password && !validator.isStrongPassword(password, {
      minLength: 8,
      minLowercase: 1,
      minUppercase: 1,
      minNumbers: 1,
      minSymbols: 1
    })) {
      return errorResponse(res, getErrorCode(errorName.PASSWORDTOOSHORT));
    }

    let role = null;
    if (role_id) {
      role = await roles.findByPk(role_id);
      if (!role) return errorResponse(res, getErrorCode(errorName.INVALIDROLE));
    }

    let factory = null;
    if (factory_id && role_id == successName.MANUFACTURERID) {
      const idParsed = parseInt(factory_id);
      factory = await factories.findByPk(idParsed);
      if (!factory) return errorResponse(res, getErrorCode(errorName.INVALIDFACTORY));

      // 🟢 user_role validation
      const validRoles = ["super admin", "sub admin", "manager", "support"];
      if (!user_role || !validRoles.includes(user_role.toLowerCase())) {
        return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
      }

      // 🟢 Only one super admin per factory
      if (user_role.toLowerCase() === "super admin") {
        const existingSuper = await factoryAdmins.findOne({
          where: {
            factory_id: factory.id,
            user_role: "super admin",
            user_id: { [Op.ne]: user.id },
          },
        });
        if (existingSuper) {
          return errorResponse(res, getErrorCode(errorName.SUPERADMINALREADYEXIST));
        }
      }
    }

    let profile_pic = user.profile_pic;
    if (req.file) {
      const allowedMimeTypes = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
      if (!allowedMimeTypes.includes(req.file.mimetype)) {
        return errorResponse(res, getErrorCode(errorName.INVALIDFILETYPE));
      }
      if (req.file.size > 5 * 1024 * 1024) {
        return errorResponse(res, getErrorCode(errorName.FILETOOLARGE));
      }
      profile_pic = `/public/user/${req.file.filename}`;
    }

    if (email || phone) {
      const existing = await users.findOne({
        where: {
          [Op.and]: [
            { id: { [Op.ne]: user.id } },
            {
              [Op.or]: [
                email ? { email } : null,
                phone ? { phone } : null,
              ].filter(Boolean),
            },
          ],
        },
      });
      if (existing) return errorResponse(res, getErrorCode(errorName.ALREADYEXIST));
    }

    await user.update({
      ...(name && { name }),
      ...(email && { email }),
      ...(address && { address }),
      ...(phone && { phone }),
      ...(password && { password }),
      ...(role_id && { role_id }),
      profile_pic,
    });

    // 🟢 Update Factory Admin if manufacturer
    if (factory_id && role_id == successName.MANUFACTURERID) {
      const existingFactoryAdmin = await factoryAdmins.findOne({ where: { user_id: user.id } });
      if (existingFactoryAdmin) {
        await existingFactoryAdmin.update({ factory_id: factory.id, user_role });
      } else {
        await factoryAdmins.create({ user_id: user.id, factory_id: factory.id, user_role });
      }
    }

    return successResponse(res, successName.UPDATED, { user }, 200);
  } catch (error) {
    console.error("❌ Update User Error:", error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};



const deleteUser = async (req, res) => {
  try {
    const { id } = req.body;

    if (!id) {
      return res.status(400).json({ message: "User ID is required." });
    }

    const deleted = await users.destroy({ where: { id } });

    if (!deleted) {
      return res.status(404).json({ message: "User not found." });
    }

    return res.status(204).json(); // No content
  } catch (error) {
    return res.status(500).json({ message: "Internal Server Error" });
  }
};

const getFactoryUsers = async (req, res) => {
  try {
    const { factory_id } = req.params;
    const search = req.query.search ? req.query.search.trim().toLowerCase() : '';
    const role_id = req.query.role_id ? parseInt(req.query.role_id) : null;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    if (!factory_id || isNaN(factory_id)) {
      return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
    }

    const whereCondition = {};

    if (search) {
      whereCondition[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { phone: { [Op.iLike]: `%${search}%` } },
        { email: { [Op.iLike]: `%${search}%` } },
        { address: { [Op.iLike]: `%${search}%` } }
      ];
    }

    if (role_id) {
      whereCondition.role_id = role_id;
    }

    // Fetch users linked to this factory
    const { rows, count } = await users.findAndCountAll({
      where: whereCondition,
      include: [
        {
          model: factoryAdmins,
          as: 'factoryAdmins',
          required: true, // only users linked to the factory
          where: { factory_id }
        }
      ],
      limit,
      offset,
      order: [['id', 'desc']],
      distinct: true
    });

    const usersData = rows.map(u => u.get({ plain: true }));

    return successResponse(res, successName.SUCCESS, {
      users: usersData,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit)
      }
    }, 200);

  } catch (error) {
    console.error(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};



const wallet_transactions = async (req, res) => {
  try {
    const loggedInUser = req.user;
    // console.log(loggedInUser.role.id);
    if (loggedInUser.role.id != successName.CUSTOMERID) {
      return errorResponse(res, getErrorCode(errorName.INVALIDUSER));
    }
    const transactions = await walletTransactions.findAll({
      where: {
        user_id: loggedInUser.id
      },
      order: [['created_at', 'DESC']], // optional: latest first
    });
    return successResponse(res, successName.SUCCESS, transactions, 200);
  } catch (error) {
    console.log(error);
  }
}
const wallet_amount = async (req, res) => {
  try {
    const loggedInUser = req.user;
    if (loggedInUser.role.id != successName.CUSTOMERID) {
      return errorResponse(res, getErrorCode(errorName.INVALIDUSER));
    }
    const user = await users.findByPk(loggedInUser.id);
    if (!user) return errorResponse(res, getErrorCode(errorName.USERNOTFOUND));
    const transactions = await walletTransactions.findAll({
      where: { user_id: user.id },
      order: [['created_at', 'DESC']], // latest first
      limit: 1, // get last 10 transactions (you can change this)
    });
    const response = {
      wallet_amount: user.wallet_amount,
      last_transaction: transactions
    };
    return successResponse(res, successName.SUCCESS, response, 200);
  } catch (error) {
    console.log(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
}


module.exports = {
  getUsers,
  createUser,
  deleteUser,
  getFactoryUsers,
  updateuser,
  wallet_transactions,
  wallet_amount
};
