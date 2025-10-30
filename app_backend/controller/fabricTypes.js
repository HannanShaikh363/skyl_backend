const { fabricTypes, factoryAdmins, factories } = require("../db/models");
const { Op, fn, col, where, literal, json } = require("sequelize");
const { successResponse, errorResponse } = require("../utils/responseHandler.js");
const { errorName, successName } = require("../utils/constants.js");
const getErrorCode = require("../utils/error.js");
const validator = require("validator");

const create = async (req, res) => {
    try {
        const { name, rate } = req.body;
        let { factory_id } = req.body;
        const loggedInUser = req.user;
        if (loggedInUser.role.id != successName.ADMINROLEID) {
            const factory = await factoryAdmins.findOne({
                where: { user_id: loggedInUser.id }
            });
            if (!factory) {
                return errorResponse(res, getErrorCode(errorName.NOTFOUND));
            }
            factory_id = factory.factory_id;
        }
        if (!validator.isLength(name.trim(), { min: 3, max: 50 }) || !/^[a-zA-Z-\s]+$/.test(name.trim())) {
            return errorResponse(res, getErrorCode(errorName.INVALIDNAME));
        }
        const factory = await factories.findByPk(factory_id);
        if (!factory) {
            return errorResponse(res, getErrorCode(errorName.FACTORYNOTFOUND));
        }
        const exists = await fabricTypes.findOne({
            where: { factory_id, name },
        });
        if (exists) return errorResponse(res, getErrorCode(errorName.RECORDALREADYEXIST));

        const fabricType = await fabricTypes.create({ factory_id, name, rate });
        return successResponse(res, successName.CREATED, {
            fabricType: fabricType
        }, 200);
    } catch (error) {
        console.log(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};

const update = async (req, res) => {
    try {
        const { id, name, rate } = req.body;
        let { factory_id } = req.body;
        const loggedInUser = req.user;
        if (!id || isNaN(id)) {
            return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
        }
        if (!validator.isLength(name.trim(), { min: 3, max: 50 }) || !/^[a-zA-Z\s]+$/.test(name.trim())) {
            return errorResponse(res, getErrorCode(errorName.INVALIDNAME));
        }
        if (loggedInUser.role.id != successName.ADMINROLEID) {
            const factory = await factoryAdmins.findOne({
                where: { user_id: loggedInUser.id }
            });
            if (!factory) {
                return errorResponse(res, getErrorCode(errorName.NOTFOUND));
            }
            factory_id = factory.factory_id;
        }
        const factory = await factories.findByPk(factory_id);
        if (!factory) {
            return errorResponse(res, getErrorCode(errorName.FACTORYNOTFOUND));
        }

        const fabricType = await fabricTypes.findByPk(id);

        if (!fabricType) return errorResponse(res, getErrorCode(errorName.NOTFOUND));
        const exists = await fabricTypes.findOne({
            where: {
                factory_id,
                name,
                id: { [Op.ne]: id }, // exclude current record
            },
        });
        if (exists) return errorResponse(res, getErrorCode(errorName.RECORDALREADYEXIST));

        fabricType.name = name ?? fabricType.name;
        fabricType.rate = rate ?? fabricType.rate;
        fabricType.factory_id = factory_id ?? fabricType.factory_id;
        fabricType.save();
        return successResponse(res, successName.UPDATED, {
            fabricType: fabricType
        });
    } catch (error) {
        console.log(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
}

const modify = async (req, res) => {
    try {
        const { id } = req.params;
        if (!id || isNaN(id)) {
            return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
        }
        const fabricType = await fabricTypes.findByPk(id);
        if (!fabricType) return errorResponse(res, getErrorCode(errorName.NOTFOUND));

        fabricType.is_active = !fabricType.is_active;
        fabricType.save();
        return successResponse(res, successResponse.UPDATED, {
            fabricType: fabricType
        });
    } catch (error) {
        console.log(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};

const get_all = async (req, res) => {
  try {
    const { user } = req;
    const search = req.query.search?.trim() || '';
    const pagination = req.query.pagination === 'true';
    const page = +req.query.page || 1;
    const limit = +req.query.limit || 10;
    const factory_id = req.query.factory_id ? +req.query.factory_id : null;
    const offset = (page - 1) * limit;

    const whereCondition = {};
    if (search) whereCondition.name = { [Op.iLike]: `%${search}%` };
    if (factory_id) whereCondition.factory_id = factory_id;

    if (user.role.id === successName.MANUFACTURERID) {
      const factory = await factoryAdmins.findOne({ where: { user_id: user.id } });
      if (!factory) return errorResponse(res, getErrorCode(errorName.FACTORYNOTFOUND));
      whereCondition.factory_id = factory.factory_id;
    }

    let fabricTypesData, paginationData = null;

    if (pagination) {
      const { rows, count } = await fabricTypes.findAndCountAll({
        where: whereCondition,
        limit,
        offset,
        order: [['id', 'DESC']],
      });
      fabricTypesData = rows;
      paginationData = {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit),
      };
    } else {
      fabricTypesData = await fabricTypes.findAll({
        where: whereCondition,
        order: [['id', 'DESC']],
      });
    }

    return successResponse(res, successName.SUCCESS, {
      fabricTypes: fabricTypesData,
      pagination: paginationData,
    }, 200);

  } catch (error) {
    console.error(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};


module.exports = { create, update, modify, get_all };