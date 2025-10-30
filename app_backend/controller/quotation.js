const { orders, users, orderDetails, quotations, factories, factoryAdmins, products, sizes, colors, weights, printingMethods, fabricTypes, orderFeedbacks, orderTrackings } = require("../db/models");
const { Op, fn, col, where, literal, json, Sequelize } = require("sequelize");
const { successResponse, errorResponse } = require("../utils/responseHandler.js");
const { errorName, successName } = require("../utils/constants.js");
const getErrorCode = require("../utils/error.js");
const validator = require("validator");

const create = async (req, res) => {
  try {
    const loggedInUser = req.user;
    const { order_id, quotation_ref, description, total_price, discount, add_on, shipping_cost, final_price, valid_until } = req.body;

    if (!order_id || !total_price || !valid_until) return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));

    const order = await orders.findByPk(order_id);
    if (!order) return errorResponse(res, getErrorCode(errorName.ORDERNOTFOUND));
    if (total_price - discount + add_on + shipping_cost != final_price) return errorResponse(res, getErrorCode(errorName.INAVLIDPRICE));
    if (valid_until) {
      const inputDate = new Date(valid_until);
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      if (inputDate < today) {
        return errorResponse(res, getErrorCode(errorName.INVALIDDATE));
      }
    }
    const data = await quotations.create({
      order_id,
      factory_id: order.factory_id,
      created_by: loggedInUser.id,
      quotation_ref,
      total_price,
      description,
      discount,
      add_on,
      shipping_cost,
      final_price,
      status: 'under review',
      valid_until
    });
    order.status = 'pending';
    await order.save();
    return successResponse(res, successName.QUOTATIONSUCCESS, data, 200);
  } catch (error) {
    console.log(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};


const list = async (req, res) => {
  try {
    const search = req.query.search?.trim().toLowerCase() || "";
    const status = req.query.status?.trim().toLowerCase() || "";
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const pagination = req.query.pagination?.toLowerCase() === "true";
    const user = req.user;

    const whereCondition = {};

    // ✅ Allowed statuses (must match ENUM in model)
    const allowedStatuses = ["under review", "revision", "accepted","rejected"];
    if (status) {
      if (!allowedStatuses.includes(status)) {
        return errorResponse(res, getErrorCode(errorName.INVALIDSTATUS));
      }
      whereCondition.status = status;
    }
    // ✅ Search filter across associations
    if (search) {
      whereCondition[Op.or] = [
        { quotation_ref: { [Op.iLike]: `%${search}%` } },
        { "$orderData.order_ref$": { [Op.iLike]: `%${search}%` } },
        { "$orderData.factory.name$": { [Op.iLike]: `%${search}%` } },
        { "$creator.name$": { [Op.iLike]: `%${search}%` } },
      ];
    }
    // ✅ Role-based access
    if (user.role.id === successName.MANUFACTURERID) {
      const factoryAdmin = await factoryAdmins.findOne({
        where: { user_id: user.id },
        attributes: ["factory_id"],
      });
      if (!factoryAdmin) {
        return errorResponse(res, getErrorCode(errorName.FACTORYNOTFOUND));
      }
      whereCondition.factory_id = factoryAdmin.factory_id;
    } else if (user.role.id === successName.CUSTOMERID) {
      const userOrders = await orders.findAll({
        where: { user_id: user.id },
        attributes: ["id"],
        raw: true,
      });

      const orderIds = userOrders.map((o) => o.id);
      if (!orderIds.length) {
        return successResponse(res, successName.SUCCESS, {
          quotations: [],
          total: 0,
          page,
          limit,
        });
      }
      whereCondition.order_id = { [Op.in]: orderIds };
    }

    // ✅ Include structure
    const include = [
      {
        model: orders,
        as: "orderData",
        // attributes: ["id", "user_id","collection_id","factory_id"],
        attributes: { exclude: ['collection_id', "factory_id", "product_id", "address", "techpack_file", "design_file", "size_chart_file", "production_video_status", "production_video"] },
        include: [
          // {
          //   model: orderDetails,
          //   as: "orderDetails",
          //   include: [
          //     { model: sizes, as: "size", attributes: ["id", "size_name"] },
          //     { model: colors, as: "color", attributes: ["id", "name"] },
          //     { model: weights, as: "weight", attributes: ["id", "name"] },
          //     { model: fabricTypes, as: "fabricType", attributes: ["id", "name"] },
          //     { model: printingMethods, as: "printingMethod", attributes: ["id", "method_name"] },
          //   ],
          // },
          { model: factories, as: "factory", attributes: ["id", "name"] },
          { model: products, as: "product", attributes: ["id", "name"] },
          { model: users, as: "user", attributes: ["id", "name", "email", "phone"] },
          // { model: orderFeedbacks, as: "orderFeedback", attributes: ["id", "rating", "review"] },
          // { model: orderTrackings, as: "orderTracking" },
        ],
      },
      {
        model: users,
        as: "creator",
        attributes: ["id", "name", "email"],
      },
    ];

    // ✅ Fetch quotations
    let quotationList, total;

    if (pagination) {
      console.log("query start --------------");

      const { count, rows } = await quotations.findAndCountAll({
        where: whereCondition,
        // distinct: true,
        include,
        limit,
        offset,
        attributes: { exclude: ["created_by", "description", "customer_comment", "admin_comment"] },
        order: [["createdAt", "DESC"]],
        // group: ['quotations.id'],
        // subQuery: false, 
      });
      console.log("tim", count);

      quotationList = rows;
      total = count;
    } else {
      quotationList = await quotations.findAll({
        where: whereCondition,
        include,
        order: [["createdAt", "DESC"]],
      });
      total = quotationList.length;
    }

    return successResponse(res, successName.SUCCESS, {
      quotations: quotationList,
      total,
      page,
      limit,
    });
  } catch (error) {
    console.error("❌ Quotation List Error:", error.message, error.stack);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};



const update_status = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, comment, quotation_ref, description, total_price, discount, final_price, valid_until } = req.body;
    const loggedInUser = req.user;
    const allowedStatuses = ["under review", "revision", "accepted","rejected"];
    if (status) {
      if (!allowedStatuses.includes(status)) {
        return errorResponse(res, getErrorCode(errorName.INVALIDSTATUS));
      }
    }
    if (loggedInUser.role.id == successName.CUSTOMERID) {
      if (!status) return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
    } else if (loggedInUser.role.id == successName.MANUFACTURERID || loggedInUser.role.id == successName.ADMINROLEID) {
      if (!status || !quotation_ref) return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));

    }
    const quotation = await quotations.findByPk(id);
    if (!quotation) return errorResponse(res, getErrorCode(errorName.NOTFOUND));

    if (loggedInUser.role.id == successName.CUSTOMERID) {
      quotation.customer_comment = comment;


    } else {
      quotation.admin_comment = comment;
      quotation.quotation_ref = quotation_ref;
      quotation.description = description;
      quotation.total_price = total_price;
      quotation.discount = discount;
      quotation.final_price = final_price;
      quotation.valid_until = valid_until;
    }
    quotation.status = status;
    await quotation.save();
    return successResponse(res, successName.UPDATED, 200);
  } catch (error) {
    console.log(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const view = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(id)) return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));

    const quotation = await quotations.findOne({
      where: { id },
      include: [
        {
          model: orders,
          as: "orderData",
        },
        {
          model: factories,
          as: "factory"
        },
        {
          model: users,
          as: "creator"
        }
      ]
    });
    if (!quotation) return errorResponse(res, getErrorCode(errorName.NOTFOUND));

    return successResponse(res, successName.SUCCESS, quotation);
  } catch (error) {
    console.log(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};


module.exports = { create, list, update_status, view };