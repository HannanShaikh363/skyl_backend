const { categories, collections, factories, factoryCollections,factoryAdmins } = require("../db/models");
const { Op, fn, col, where, literal, json } = require("sequelize");
const { successResponse, errorResponse } = require("../utils/responseHandler.js");
const { errorName, successName } = require("../utils/constants.js");
const getErrorCode = require("../utils/error.js");
const validator = require("validator");


const create = async (req, res) => {
    try {
        const { name, collection_id, factory_id } = req.body;

        if (!collection_id || !name) return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
        const factory = await factories.findByPk(factory_id);
        if (!factory) return errorResponse(res, getErrorCode(errorName.FACTORYNOTFOUND));
        const collection = await factoryCollections.findOne({
            where: { factory_id, collection_id }
        });

        console.log("adadasd", collection);
        if (!collection) return errorResponse(res, getErrorCode(errorName.INVALIDCOLLECTION));

        const existing = await categories.findOne({
            where: {
                name: name.trim(),
                collection_id,
                factory_id
            }
        });
        if (existing) return errorResponse(res, getErrorCode(errorName.CATEGORYALREADYEXIST));
        const category = await categories.create({ collection_id, name, factory_id: factory.id });

        return successResponse(res, successName.CREATED, {
            category: category
        }, 200);
        return;
    } catch (error) {
        console.log("====?>>", error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};

const update = async (req, res) => {
    try {
        const { id, name, collection_id, factory_id } = req.body;
        const loggedInUser = req.user;

        if (!id || isNaN(id)) return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));

        if (!validator.isLength(name.trim(), { min: 3, max: 50 })) {
            return errorResponse(res, getErrorCode(errorName.INVALIDNAME));
        }
        const category = await categories.findByPk(id);
        if (!category) return errorResponse(res, getErrorCode(errorName.NOTFOUND));
        const factory = await factories.findByPk(factory_id);
        if (!factory) return errorResponse(res, getErrorCode(errorName.FACTORYNOTFOUND));
        const collection = await factoryCollections.findOne({
            where: { factory_id, collection_id }
        });
        if (!collection) return errorResponse(res, getErrorCode(errorName.INVALIDCOLLECTION));
        const existing = await categories.findOne({
            where: {
                name: name.trim(),
                collection_id,
                factory_id,
                id: { [Op.ne]: id }
            }
        });
        if (existing) return errorResponse(res, getErrorCode(errorName.CATEGORYALREADYEXIST));
        category.name = name ?? category.name;
        category.collection_id = collection_id ?? category.collection_id;
        category.factory_id = factory_id ?? category.factory_id;
        category.save();
        return successResponse(res, successName.UPDATED, {
            category: category
        }, 200);

    } catch (error) {
        console.log(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};

const modify = async (req, res) => {
    try {
        const { id } = req.params;
        if (!id || isNaN(id)) return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));

        const category = await categories.findByPk(id);
        if (!category) return errorResponse(res, getErrorCode(errorName.NOTFOUND));

        category.is_active = !category.is_active;
        category.save();

        return successResponse(res, successName.UPDATED, {
            category: category
        }, 200);
    } catch (error) {
        console.log(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};
const get = async (req, res) => {
    try {
        const { user } = req;
        const search = req.query.search?.trim().toLowerCase() || '';
        const page = +req.query.page || 1;
        const limit = +req.query.limit || 10;
        const factory_id = req.query.factory_id ? parseInt(req.query.factory_id) : null;
        const pagination = req.query.pagination === 'true';
        const offset = (page - 1) * limit;

        const whereCondition = {};
        if (search) {
            whereCondition.name = where(fn('LOWER', col('categories.name')), {
                [Op.like]: `%${search}%`
            });
        }
        if (factory_id) whereCondition.factory_id = factory_id;

        // Non-admin restriction
        if (user.role.id == successName.MANUFACTURERID) {
            const factory = await factoryAdmins.findOne({ where: { user_id: user.id } });
            if (!factory) return errorResponse(res, getErrorCode(errorName.FACTORYNOTFOUND));
            whereCondition.factory_id = factory.factory_id;
        }

        const queryOptions = {
            where: whereCondition,
            order: [['id', 'desc']]
        };
        if (pagination) {
            queryOptions.limit = limit;
            queryOptions.offset = offset;
        }

        const { rows, count } = await categories.findAndCountAll(queryOptions);

        return successResponse(res, successName.SUCCESS, {
            categories: rows,
            pagination: pagination
                ? { total: count, page, limit, totalPages: Math.ceil(count / limit) }
                : undefined,
        }, 200);
    } catch (error) {
        console.log(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};


module.exports = { create, update, modify, get };
