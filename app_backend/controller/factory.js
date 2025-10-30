const { factories, users, factoryAdmins,factoryCollections,weights,collections,productDetails,sequelize,products,printingMethods,fabricTypes} = require("../db/models");
const { Op, fn, col, where, literal, json } = require("sequelize");
const { successResponse, errorResponse } = require("../utils/responseHandler.js");
const { errorName, successName } = require("../utils/constants.js");
const getErrorCode = require("../utils/error.js");
const validator = require("validator");

const create = async (req, res) => {
    try {
        const { name, experience, minimum_qty, estimate_shipping_time, country_code, collection_id } = req.body;

        if (!validator.isLength(name.trim(), { min: 2, max: 50 })) {
            return errorResponse(res, getErrorCode(errorName.INVALIDNAME));
        }
        if (!validator.isLength(country_code.trim(), { min: 2, max: 2 }) || country_code !== country_code.toUpperCase()) {
            return errorResponse(res, getErrorCode(errorName.INVALIDCOUNTRY));
        }
        if (typeof minimum_qty !== "number" || !Number.isInteger(minimum_qty)) {
            return errorResponse(res, getErrorCode(errorName.INVALIDMINIMUMQTY));
        }

        const exist = await factories.findOne({
            where: where(fn("LOWER", col("name")), name.toLowerCase())
        });
        if (exist) return errorResponse(res, getErrorCode(errorName.FACTORYALREADYEXIST));

        // ✅ validate collections before inserting
        if (Array.isArray(collection_id) && collection_id.length > 0) {
            const validCollections = await collections.findAll({
                where: { id: { [Op.in]: collection_id } },
                attributes: ["id"]
            });
            if (validCollections.length !== collection_id.length) {
                return errorResponse(res, getErrorCode(errorName.INVALIDCOLLECTION));
            }
        }

        const factory = await factories.create({ name, experience, minimum_qty, estimate_shipping_time, country_code });
        let providedCollections = [];
        if (Array.isArray(collection_id) && collection_id.length > 0) {
            const bulkData = collection_id.map(cid => ({
                factory_id: factory.id,
                collection_id: cid
            }));
            await factoryCollections.bulkCreate(bulkData);

            // fetch related collections
            providedCollections = await collections.findAll({
                where: { id: { [Op.in]: collection_id } },
                attributes: ["id", "name"]
            });
        }

        return successResponse(res, successName.CREATED, { factory, collections: providedCollections }, 200);
    } catch (error) {
        console.log(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};

const update = async (req, res) => {
  try {
    const { id, name, experience, minimum_qty, estimate_shipping_time, country_code, collection_id } = req.body;
    const loggedInUser = req.user;

    if (!id || isNaN(id)) {
      return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
    }
    if (!validator.isLength(name.trim(), { min: 3, max: 50 })) {
      return errorResponse(res, getErrorCode(errorName.INVALIDNAME));
    }
    if (typeof minimum_qty !== "number" || !Number.isInteger(minimum_qty)) {
      return errorResponse(res, getErrorCode(errorName.INVALIDMINIMUMQTY));
    }

    const factory = await factories.findByPk(id);
    if (!factory) {
      return errorResponse(res, getErrorCode(errorName.NOTFOUND));
    }

    // ✅ check if user is allowed
    const user = await factoryAdmins.findOne({
      where: { user_id: loggedInUser.id, factory_id: id },
      include: [{ model: users }]
    });

    if (
      loggedInUser.role.id != successName.ADMINROLEID &&
      !(loggedInUser.role.id == successName.MANUFACTURERID && user)
    ) {
      return errorResponse(res, getErrorCode(errorName.NOTALLOWEDTOUPDATE));
    }

    // ✅ validate collections before updating
    if (Array.isArray(collection_id) && collection_id.length > 0) {
      const validCollections = await collections.findAll({
        where: { id: { [Op.in]: collection_id } },
        attributes: ["id"]
      });

      if (validCollections.length !== collection_id.length) {
        return errorResponse(res, getErrorCode(errorName.INVALIDCOLLECTION));
      }
    }

    // ✅ update fields
    factory.name = name ?? factory.name;
    factory.experience = experience || factory.experience;
    factory.minimum_qty = minimum_qty || factory.minimum_qty;
    factory.estimate_shipping_time = estimate_shipping_time || factory.estimate_shipping_time;
    factory.country_code = country_code || factory.country_code;
    await factory.save();

    // ✅ update collections mapping
    let providedCollections = [];
    if (Array.isArray(collection_id)) {
      await factoryCollections.destroy({ where: { factory_id: id } });
      if (collection_id.length > 0) {
        const bulkData = collection_id.map(cid => ({
          factory_id: id,
          collection_id: cid
        }));
        await factoryCollections.bulkCreate(bulkData);

        providedCollections = await collections.findAll({
          where: { id: { [Op.in]: collection_id } },
          attributes: ["id", "name"]
        });
      }
    }

    return successResponse(
      res,
      successName.UPDATED,
      { factory, collections: providedCollections },
      200
    );
  } catch (error) {
    console.log(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};


const get = async (req, res) => {
    try {
        const search = req.query.search ? req.query.search.trim() : '';
        const pagination = String(req.query.pagination).toLowerCase() === 'true'; // ✅ strict and safe
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;
        const whereCondition = {};
        if (search) {
            whereCondition.name = where(
                fn('LOWER', col('factories.name')), {
                [Op.like]: `%${search.toLowerCase()}%`
            }
            );
        }

        let result;

    if (pagination) {
      // ✅ Apply pagination ONLY when explicitly true
      const { rows, count } = await factories.findAndCountAll({
        where: whereCondition,
        limit,
        offset,
        order: [['id', 'DESC']],
      });

      result = {
        data: rows,
        pagination: {
          total: count,
          page,
          limit,
          totalPages: Math.ceil(count / limit),
        },
      };
    } else {
      // ✅ Fetch all records (no pagination)
      const allFactories = await factories.findAll({
        where: whereCondition,
        order: [['id', 'DESC']],
      });

      result = {
        data: allFactories,
      };
    }

    return res.status(200).json(result);
    } catch (error) {
        console.log(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};
const collection = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(id)) {
      return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
    }

    const factory = await factories.findByPk(id, {
      include: [
        {
          model: collections,
          as: "collections",
          attributes: ["id", "name"],
          through: { attributes: [] } // hide join table fields
        }
      ]
    });

    if (!factory) {
      return errorResponse(res, getErrorCode(errorName.NOTFOUND));
    }

    return successResponse(
      res,
      successName.SUCCESS,
      { factory },
      200
    );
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
        const factory = await factories.findByPk(id);
        if (!factory) return errorResponse(res, getErrorCode(errorName.NOTFOUND));

        factory.is_active = !factory.is_active;
        factory.save();
        return successResponse(res, successName.UPDATED, {
            factory: factory
        }, 200);

    } catch (error) {
        console.log(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};

const findManufacturer = async (req, res) => {
  try {
    const { collection_id } = req.body;

    // ✅ Validate collection
    const collection = await collections.findByPk(collection_id);
    if (!collection) {
      return errorResponse(res, getErrorCode(errorName.INVALIDCOLLECTION));
    }

    // ✅ Find factories linked to this collection
    const factoryList = await factories.findAll({
      where: { is_active: true },
      include: [
        {
          model: collections,
          as: "collections",
          where: { id: collection_id },
          through: { attributes: [] },
        },
      ],
    });

    if (!factoryList || factoryList.length === 0) {
      return errorResponse(res, getErrorCode(errorName.FACTORYNOTFOUND));
    }

    // ✅ For each factory → fetch all its collections (with product base_price)
    const customFactories = await Promise.all(
      factoryList.map(async (factory) => {

        const superAdmin = await factoryAdmins.findOne({
          where: { factory_id: factory.id, user_role: "super admin" },
          include: [
            {
              model: users,
              as: "user",
              attributes: ["id", "name", "email", "phone", "profile_pic"],
            },
          ],
        });
        const factoryCollections = await collections.findAll({
          include: [
            {
              model: products,
              as: "products",
              attributes: [],
            },
            {
              model: factories,
              as: "factories",
              where: { id: factory.id },
              through: { attributes: [] },
              attributes: [],
            },
          ],
          attributes: [
            "id",
            "name",
            [fn("MIN", col("products.base_price")), "min_price"],
          ],
          limit: 4,
          order: literal("RANDOM()"),
          group: ["collections.id"],
          subQuery: false,
          raw: true,
        });

        const collectionsData = factoryCollections.map((col) => ({
          collection_id: col.id,
          collection_name: col.name,
          base_price: col.min_price || null,
        }));

        return {
          id: factory.id,
          name: factory.name,
          country_code: factory.country_code,
          experience: factory.experience,
          minimum_qty: factory.minimum_qty,
          estimate_shipping_time: factory.estimate_shipping_time,
          orders: 0,
          ratings: "4.7/5",
          super_admin: superAdmin?.user || null,
          collections: collectionsData,
        };
      })
    );

    return successResponse(res, successName.SUCCESS, customFactories, 200);
  } catch (error) {
    console.error("❌ Error in findManufacturer:", error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};



const portfolio = async(req,res)=>{
    try {
        const { id } = req.params;

        const factory = await factories.findByPk(id,{
            attributes:["id","name","estimate_shipping_time","country_code"],
        });
        if(!factory) return errorResponse(res,getErrorCode(errorName.FACTORYNOTFOUND));

        const product_list = await products.findAll({
            where:{factory_id:id},
            // limit:10
        });
        const printing_methods = await printingMethods.findAll({
            where:{factory_id:id},
        });

        const response= {
            factory:factory,
            products:product_list,
            printing_methods:printing_methods
        }
        return successResponse(res,successName.SUCCESS,response);
    } catch (error) {
        console.log(error);
        return errorResponse(res,getErrorCode(errorName.INTERNALSERVER));
    }
};

const get_factory_data = async (req, res) => {
  try {
    const { id } = req.params;

    const factory = await factories.findOne({
      where: { id },
      include: [
        {
          model: printingMethods,
          as: "printing_methods",
          attributes: ["id", "method_name"],
        },
        {
          model: fabricTypes,
          as: "fabric_types",
          attributes: ["id", "name"],
        },
        {
          model: weights,
          as: "weights",
          attributes: ["id", "name"],
        },
      ],
    });

    if (!factory)
      return errorResponse(res, getErrorCode(errorName.FACTORYNOTFOUND));

    const superAdmin = await factoryAdmins.findOne({
      where: { factory_id: factory.id, user_role: "super admin" },
      include: [
        {
          model: users,
          as: "user",
          attributes: ["id", "name", "email", "phone", "profile_pic"],
        },
      ],
    });

    const response = {
      factory,
      super_admin: superAdmin ? superAdmin.user : null,
    };

    return successResponse(res, successName.SUCCESS, response);
  } catch (error) {
    console.log(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

module.exports = { create, get, update, modify,collection,findManufacturer,portfolio,get_factory_data };
