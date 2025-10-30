const { sizes, factories } = require("../db/models/index.js");
const { Op, fn, col, where, literal, json } = require("sequelize");
const { successResponse, errorResponse } = require("../utils/responseHandler.js");
const { errorName, successName } = require("../utils/constants.js");
const getErrorCode = require("../utils/error.js");
const validator = require("validator");

const create = async (req, res) => {
    try {
        const { size_name, size_code, rate } = req.body;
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
        if (!validator.isLength(size_name.trim(), { min: 3, max: 50 }) || !/^[a-zA-Z-\s]+$/.test(size_name.trim())) {
            return errorResponse(res, getErrorCode(errorName.INVALIDNAME));
        }
        const factory = await factories.findByPk(factory_id);
        if (!factory) {
            return errorResponse(res, getErrorCode(errorName.FACTORYNOTFOUND));
        }
        const exists = await sizes.findOne({
            where: { factory_id, size_name },
        });
        if (exists) return errorResponse(res, getErrorCode(errorName.RECORDALREADYEXIST));

        const allsize = await sizes.create({ factory_id, size_name, size_code, rate });
        return successResponse(res, successName.CREATED, {
            sizes: allsize
        }, 200);
    } catch (error) {
        console.log(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};

const update = async (req, res) => {
    try {
        const { id, size_name, size_code, rate } = req.body;
        let { factory_id } = req.body;
        const loggedInUser = req.user;
        if (!id || isNaN(id)) {
            return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
        }
        if (!validator.isLength(size_name.trim(), { min: 3, max: 50 }) || !/^[a-zA-Z\s]+$/.test(size_name.trim())) {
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

        const size = await sizes.findByPk(id);

        if (!size) return errorResponse(res, getErrorCode(errorName.NOTFOUND));
        const exists = await sizes.findOne({
            where: {
                factory_id,
                size_name,
                size_code,
                id: { [Op.ne]: id }, // exclude current record
            },
        });
        if (exists) return errorResponse(res, getErrorCode(errorName.RECORDALREADYEXIST));

        size.size_name = size_name ?? size.size_name;
        size.size_code = size_code ?? size.size_code;
        size.rate = rate ?? size.rate;
        size.factory_id = factory_id ?? size.factory_id;
        size.save();
        return successResponse(res, successName.UPDATED, {
            size: size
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
        const size = await sizes.findByPk(id);
        if (!sizes) return errorResponse(res, getErrorCode(errorName.NOTFOUND));

        size.is_active = !size.is_active;
        size.save();
        return successResponse(res, successResponse.UPDATED, {
            sizes: size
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
            whereCondition.size_name = { [Op.iLike]: `%${search}%` };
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

        let sizesData, paginationData = null;

        if (pagination) {
            const { rows, count } = await sizes.findAndCountAll({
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
            sizesData = rows;
            paginationData = {
                total: count,
                page,
                limit,
                totalPages: Math.ceil(count / limit),
            };
        } else {
            sizesData = await sizes.findAll({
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
            sizes: sizesData,
            pagination: paginationData,
        }, 200);

    } catch (error) {
        console.log(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};




module.exports = { create, update, modify, get_all };