const { colors, factoryAdmins, factories } = require("../db/models");
const { Op, fn, col, where, literal, json } = require("sequelize");
const { successResponse, errorResponse } = require("../utils/responseHandler.js");
const { errorName, successName } = require("../utils/constants.js");
const getErrorCode = require("../utils/error.js");
const validator = require("validator");

const create = async (req, res) => {
    try {
        const { name, hex_code, rate } = req.body;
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
        if (!/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(hex_code.trim())) {
            return errorResponse(res, getErrorCode(errorName.INVALIDHEXCODE));
        }
        if (!name || !rate) {
            return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
        }
        const factory = await factories.findByPk(factory_id);
        if (!factory) {
            return errorResponse(res, getErrorCode(errorName.FACTORYNOTFOUND));
        }

        const exists = await colors.findOne({
            where: { factory_id, name, hex_code },
        });
        if (exists) return errorResponse(res, getErrorCode(errorName.RECORDALREADYEXIST));
        const color = await colors.create({ factory_id, name, hex_code, rate });
        return successResponse(res, successName.CREATED, {
            color: color
        }, 200);
    } catch (error) {
        console.log(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};

const update = async (req, res) => {
    try {
        const { id, name, hex_code, rate } = req.body;
        let { factory_id } = req.body;
        const loggedInUser = req.user;
        if (!id || isNaN(id)) {
            return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
        }
        if (!validator.isLength(name.trim(), { min: 3, max: 50 }) || !/^[a-zA-Z\s]+$/.test(name.trim())) {
            return errorResponse(res, getErrorCode(errorName.INVALIDNAME));
        }
        if (!/^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/.test(hex_code.trim())) {
            return errorResponse(res, getErrorCode(errorName.INVALIDHEXCODE));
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

        const color = await colors.findByPk(id);

        if (!color) return errorResponse(res, getErrorCode(errorName.NOTFOUND));
        const exists = await colors.findOne({
            where: { factory_id, name, hex_code },
        });
        if (exists) return errorResponse(res, getErrorCode(errorName.RECORDALREADYEXIST));
        color.name = name ?? color.name;
        color.factory_id = factory_id ?? color.factory_id;
        color.hex_code = hex_code ?? color.hex_code;
        color.rate = rate ?? color.rate;
        color.save();
        return successResponse(res, successName.UPDATED, {
            color: color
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
        const fabricType = await colors.findByPk(id);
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
        const offset = (page - 1) * limit;
        const factory_id = req.query.factory_id || null;

        const whereCondition = {};
        if (search) {
            whereCondition.name = { [Op.iLike]: `%${search}%` };
        }
        if (factory_id) {
            whereCondition.factory_id = factory_id;
        }

        // 🔹 Non-admin restriction
        if (user.role.id !== successName.ADMINROLEID) {
            const factory = await factoryAdmins.findOne({ where: { user_id: user.id } });
            if (!factory) return errorResponse(res, getErrorCode(errorName.FACTORYNOTFOUND));
            whereCondition.factory_id = factory.factory_id;
        }

        let colorsData, paginationData = null;

        if (pagination) {
            const { rows, count } = await colors.findAndCountAll({
                where: whereCondition,
                limit,
                offset,
                order: [['id', 'desc']],
                include: [
                    {
                        model: factories,
                        as: 'factory',
                        attributes: ['id', 'name'],
                    },
                ],
            });
            colorsData = rows;
            paginationData = {
                total: count,
                page,
                limit,
                totalPages: Math.ceil(count / limit),
            };
        } else {
            colorsData = await colors.findAll({
                where: whereCondition,
                order: [['id', 'desc']],
                include: [
                    {
                        model: factories,
                        as: 'factory',
                        attributes: ['id', 'name'],
                    },
                ],
            });
        }

        return successResponse(res, successName.SUCCESS, {
            colors: colorsData,
            pagination: paginationData,
        }, 200);

    } catch (error) {
        console.log(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};




module.exports = { create, update, modify, get_all };