const { weights, factoryAdmins, factories, productDetails } = require("../db/models");
const { Op, fn, col, where, literal, json, Sequelize } = require("sequelize");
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
        if (!validator.isLength(name.trim(), { min: 3, max: 50 }) || !/^[a-zA-Z0-9-\s]+$/.test(name.trim())) {
            return errorResponse(res, getErrorCode(errorName.INVALIDNAME));
        }
        const factory = await factories.findByPk(factory_id);
        if (!factory) {
            return errorResponse(res, getErrorCode(errorName.FACTORYNOTFOUND));
        }
        const exists = await weights.findOne({
            where: { factory_id, name },
        });
        if (exists) return errorResponse(res, getErrorCode(errorName.RECORDALREADYEXIST));

        const weight = await weights.create({ factory_id, name, rate });
        return successResponse(res, successName.CREATED, {
            weight: weight
        }, 200);
    } catch (error) {
        console.log(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};

const update = async (req, res) => {
    try {
        const { name, rate } = req.body;
        const id = parseInt(req.body.id, 10);
        let { factory_id } = req.body;
        const loggedInUser = req.user;
        if (!id || isNaN(id)) {
            return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
        }
        if (!validator.isLength(name.trim(), { min: 3, max: 50 }) || !/^[a-zA-Z0-9-\s]+$/.test(name.trim())) {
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

        const weight = await weights.findByPk(id);

        if (!weight) return errorResponse(res, getErrorCode(errorName.NOTFOUND));
        const exists = await weights.findOne({
            where: {
                factory_id,
                id: { [Op.ne]: id },
                [Op.and]: Sequelize.where(
                    Sequelize.fn("LOWER", Sequelize.col("name")),
                    name.trim().toLowerCase()
                )
            },
        });

        if (exists) return errorResponse(res, getErrorCode(errorName.RECORDALREADYEXIST));

        weight.name = name ?? weight.name;
        weight.rate = rate ?? weight.rate;
        weight.factory_id = factory_id ?? weight.factory_id;
        weight.save();
        return successResponse(res, successName.UPDATED, {
            weight: weight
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
        const weight = await weights.findByPk(id);
        if (!weight) return errorResponse(res, getErrorCode(errorName.NOTFOUND));

        weight.is_active = !weight.is_active;
        weight.save();
        return successResponse(res, successResponse.UPDATED, {
            weight: weight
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
        const product_id = req.query.product_id ? parseInt(req.query.product_id) : null; // <-- new


        // 🔹 base where condition
        const whereCondition = {};
        if (search) {
            // use Op.iLike for case-insensitive search (Postgres only)
            whereCondition.name = { [Op.iLike]: `%${search}%` };
        }

        // 🔹 Non-admin → restrict by factory_id
        if (user.role.id !== successName.ADMINROLEID) {
            const factory = await factoryAdmins.findOne({ where: { user_id: user.id } });
            if (!factory) return errorResponse(res, getErrorCode(errorName.FACTORYNOTFOUND));
            whereCondition.factory_id = factory.factory_id;
        }

        const include = [
            {
                model: factories,
                as: "factory",
                attributes: ["id", "name"],
            },
        ];

        if (product_id) {
            include.push({
                model: productDetails,
                as: 'product_details',
                attributes: [],
                where: { product_id },
                required: true
            });
        }

        // 🔹 fetch with pagination
        let weightsData, paginationData = null;

        if (pagination) {
            const { rows, count } = await weights.findAndCountAll({
                where: whereCondition,
                limit,
                offset,
                order: [["id", "desc"]],
                include,
                distinct: true,
            });
            weightsData = rows;
            paginationData = {
                total: count,
                page,
                limit,
                totalPages: Math.ceil(count / limit),
            };
        } else {
            weightsData = await weights.findAll({
                where: whereCondition,
                order: [["id", "desc"]],
                include,
                distinct: true,
            });
        }

        return successResponse(res, successName.SUCCESS, {
            weights: weightsData,
            pagination: paginationData,
        }, 200);

    } catch (error) {
        console.log(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};


module.exports = { create, update, modify, get_all };