const { printingMethods, factoryAdmins, factories } = require("../db/models");
const { Op, fn, col, where, literal, json } = require("sequelize");
const { successResponse, errorResponse } = require("../utils/responseHandler.js");
const { errorName, successName } = require("../utils/constants.js");
const getErrorCode = require("../utils/error.js");
const validator = require("validator");

const create = async (req, res) => {
    try {
        const { method_name, description, rate } = req.body;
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
        if (!method_name || !rate) {
            return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
        }
        if (!validator.isLength(method_name.trim(), { min: 3, max: 50 }) || !/^[a-zA-Z-\s]+$/.test(method_name.trim())) {
            return errorResponse(res, getErrorCode(errorName.INVALIDNAME));
        }
        const factory = await factories.findByPk(factory_id);
        if (!factory) {
            return errorResponse(res, getErrorCode(errorName.FACTORYNOTFOUND));
        }
        const exists = await printingMethods.findOne({
            where: { factory_id, method_name },
        });
        if (exists) {
            return errorResponse(res, getErrorCode(errorName.RECORDALREADYEXIST));
        }

        const printingMethod = await printingMethods.create({ factory_id, method_name, description, rate });
        return successResponse(res, successName.CREATED, {
            printingMethod: printingMethod
        }, 200);
    } catch (error) {
        console.log(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};

const update = async (req, res) => {
    try {
        const { id, method_name, description, rate } = req.body;
        let { factory_id } = req.body;
        const loggedInUser = req.user;
        if (!id || isNaN(id)) {
            return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
        }
        if (!validator.isLength(method_name.trim(), { min: 3, max: 50 }) || !/^[a-zA-Z\s]+$/.test(method_name.trim())) {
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

        const printingMethod = await printingMethods.findByPk(id);
        if (!printingMethod) {
            return errorResponse(res, getErrorCode(errorName.NOTFOUND));
        }

        // ✅ check duplicate excluding current record
        const exists = await printingMethods.findOne({
            where: {
                factory_id,
                method_name,
                id: { [Op.ne]: id }, // exclude current record
            },
        });
        if (exists) {
            return errorResponse(res, getErrorCode(errorName.ALREADYEXIST));
        }
        printingMethod.method_name = method_name ?? printingMethod.method_name;
        printingMethod.description = description ?? printingMethod.description;
        printingMethod.rate = rate ?? printingMethod.rate;
        printingMethod.factory_id = factory_id ?? printingMethod.factory_id;
        await printingMethod.save();
        return successResponse(res, successName.UPDATED, {
            printingMethod: printingMethod
        }, 200);
    } catch (error) {
        console.log(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};

const modify = async (req, res) => {
    try {
        const { id } = req.params;
        if (!id || isNaN(id)) {
            return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
        }
        const printingMethod = await printingMethods.findByPk(id);
        if (!printingMethod) return errorResponse(res, getErrorCode(errorName.NOTFOUND));

        printingMethod.is_active = !printingMethod.is_active;
        printingMethod.save();
        return successResponse(res, successResponse.UPDATED, {
            printingMethod: printingMethod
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
        const factory_id = req.query.factory_id ? parseInt(req.query.factory_id) : null; // <-- new
        const offset = (page - 1) * limit;

        // 🔹 base where condition
        const whereCondition = {};
        if (search) {
            whereCondition.name = where(
                fn('LOWER', col('printing_methods.method_name')), {
                [Op.like]: `%${search.toLowerCase()}%`
            }
            );
        }
        if (factory_id) {
            whereCondition.factory_id = factory_id;
        }
        // 🔹 Non-admin → restrict by factory_id
        if (user.role.id !== successName.ADMINROLEID) {
            const factory = await factoryAdmins.findOne({ where: { user_id: user.id } });
            if (!factory) return errorResponse(res, getErrorCode(errorName.FACTORYNOTFOUND));
            whereCondition.factory_id = factory.factory_id;
        }
        let printingMethodsData, paginationData = null;
        // 🔹 fetch with pagination
        if (pagination) {
            const { rows, count } = await printingMethods.findAndCountAll({
                where: whereCondition,
                limit,
                offset,
                order: [['id', 'DESC']],
                include: [
                    {
                        model: factories,
                        as: 'factory',
                        attributes: ['id', 'name'],
                    },
                ],
            });

            printingMethodsData = rows;
            paginationData = {
                total: count,
                page,
                limit,
                totalPages: Math.ceil(count / limit),
            };
        } else {
            printingMethodsData = await printingMethods.findAll({
                where: whereCondition,
                order: [['id', 'DESC']],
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
            printingMethods: printingMethodsData,
            pagination: paginationData,
        }, 200);

    } catch (error) {
        console.log(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};


module.exports = { create, update, modify, get_all };