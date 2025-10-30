const { orders, users, orderDetails, factories, printingMethods,scheduleCall, factoryAdmins, orderTrackings, fabricTypes, orderFeedbacks, collections, products, productDetails, sizes, colors, weights, quotations } = require("../db/models");
const { Op, fn, col, where, literal, json, or } = require("sequelize");
const { sequelize } = require("../db/models");
const { successResponse, errorResponse } = require("../utils/responseHandler.js");
const { errorName, successName } = require("../utils/constants.js");
const getErrorCode = require("../utils/error.js");
const { getOrderTrackingData, storeWalletTransaction, storeTransaction } = require("../helper/helper.js");
const validator = require("validator");
const NodeCache = require("node-cache");
const ScheduleCall = require("../db/models/ScheduleCall.js");
const cache = new NodeCache({ stdTTL: 3600 });


const create = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const loggedInUser = req.user;
    const {
      collection_id,
      order_ref,
      order_type,
      specification,
      phone,
      address,
      status,
      product_id,
      total_qty,
      order_product_details,
    } = req.body;

    // 🟢 Validate required fields
    if (!collection_id || !product_id || !phone || !address || !total_qty || !Array.isArray(order_product_details)) {
      await t.rollback();
      return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
    }

    // 🟢 Validate product and collection
    // const [product, collection] = await Promise.all([
    //   products.findByPk(product_id),
    //   collections.findByPk(collection_id)
    // ]);
    const product = await products.findByPk(product_id);
    const collection = await collections.findByPk(collection_id);


    if (!product) {
      await t.rollback();
      return errorResponse(res, getErrorCode(errorName.INVALIDPRODUCTID));
    }
    if (!product.status) {
      await t.rollback();
      return errorResponse(res, getErrorCode(errorName.INACTIVEPRODUCT));
    }

    if (!collection || product.collection_id != collection_id) {
      await t.rollback();
      return errorResponse(res, getErrorCode(errorName.INVALIDCOLLECTION));
    }

    // 🟢 Validate product relations
    const validRelations = await validateProductRelations(product_id, order_product_details);
    if (!validRelations) {
      await t.rollback();
      return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
    }

    // 🟢 Validate total qty
    const sumQty = order_product_details.reduce((sum, opd) => sum + Number(opd.qty || 0), 0);
    if (sumQty !== Number(total_qty)) {
      await t.rollback();
      return errorResponse(res, getErrorCode(errorName.QTYNOTMATCHED));
    }

    // 🟢 Stock check
    if (product.stock < total_qty) {
      await t.rollback();
      return errorResponse(res, getErrorCode(errorName.STOCKNOTAVAILABLE));
    }

    // 🟢 File validation
    const designFiles = req.files?.filter(f => f.fieldname === "design" || f.fieldname.startsWith("design["));
    const chartFile = req.files?.find(f => f.fieldname === "chart");
    const techpackFile = req.files?.find(f => f.fieldname === "techpack");

    if (!designFiles?.length) {
      await t.rollback();
      return errorResponse(res, getErrorCode(errorName.DESIGNFILEMISSING));
    }
    if (!chartFile) {
      await t.rollback();
      return errorResponse(res, getErrorCode(errorName.SIZECHARTMISSING));
    }

    // 🟢 Bulk fetch related rates (5 total queries instead of 25+)
    const factoryId = product.factory_id;
    const [allSizes, allColors, allWeights, allPrintings, allFabrics] = await Promise.all([
      sizes.findAll({ where: { factory_id: factoryId }, raw: true }),
      colors.findAll({ where: { factory_id: factoryId }, raw: true }),
      weights.findAll({ where: { factory_id: factoryId }, raw: true }),
      printingMethods.findAll({ where: { factory_id: factoryId }, raw: true }),
      fabricTypes.findAll({ where: { factory_id: factoryId }, raw: true }),
    ]);

    // 🟢 Create lookup maps for fast in-memory access
    const sizeMap = new Map(allSizes.map(s => [s.id, s.rate]));
    const colorMap = new Map(allColors.map(c => [c.id, c.rate]));
    const weightMap = new Map(allWeights.map(w => [w.id, w.rate]));
    const printingMap = new Map(allPrintings.map(p => [p.id, p.rate]));
    const fabricMap = new Map(allFabrics.map(f => [f.id, f.rate]));

    // 🟢 Calculate order amount
    const basePrice = product.base_price;
    let orderAmount = 0;

    for (const opd of order_product_details) {
      const sizeRate = sizeMap.get(Number(opd.size_id)) || 0;
      const colorRate = colorMap.get(Number(opd.color_id)) || 0;
      const weightRate = weightMap.get(Number(opd.weight_id)) || 0;
      const printingRate = printingMap.get(Number(opd.printing_method_id)) || 0;
      const fabricRate = fabricMap.get(Number(opd.fabric_type_id)) || 0;

      const totalRatePercent = sizeRate + colorRate + weightRate + printingRate + fabricRate;
      const variantPrice = basePrice + (basePrice * (totalRatePercent / 100));
      orderAmount += variantPrice * (Number(opd.qty) || 1);
    }

    // 🟢 Create order
    const order = await orders.create({
      user_id: loggedInUser.id,
      collection_id,
      factory_id: factoryId,
      product_id,
      order_ref,
      order_type,
      specification,
      phone,
      address,
      status: status || "under review",
      total_qty,
      order_amount: orderAmount.toFixed(2),
      design_file: designFiles.map(f => `/public/order/design/${f.filename}`),
      size_chart_file: `/public/order/chart/${chartFile.filename}`,
      techpack_file: techpackFile ? `/public/order/techpack/${techpackFile.filename}` : null,
    }, { transaction: t });

    // 🟢 Bulk insert order details
    const orderDetailsData = order_product_details.map(opd => ({
      order_id: order.id,
      size_id: opd.size_id,
      color_id: opd.color_id,
      weight_id: opd.weight_id,
      printing_method_id: opd.printing_method_id,
      fabric_type_id: opd.fabric_type_id,
      qty: opd.qty || 1,
    }));

    await orderDetails.bulkCreate(orderDetailsData, { transaction: t });

    // 🟢 Insert order tracking records
    await orderTrackings.bulkCreate([
      { order_id: order.id, status: 'order created' },
      { order_id: order.id, status: 'under review' }
    ], { transaction: t });

    await t.commit();

    // ✅ No need to re-fetch from DB — attach relations manually
    order.dataValues.orderDetails = orderDetailsData;
    order.dataValues.product = product;

    return successResponse(res, successName.CREATED, order, 200);
  } catch (err) {
    console.error("❌ Order creation error:", err);
    await t.rollback();
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};


const update = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const orderId = req.params.id;
    const {
      collection_id,
      order_ref,
      order_type,
      specification,
      phone,
      address,
      status,
      total_qty,
      order_product_details,
    } = req.body;

    const loggedInUser = req.user;

    // 🟢 Validate input
    if (!orderId || !collection_id || !Array.isArray(order_product_details)) {
      await t.rollback();
      return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
    }

    // 🟢 Find order
    const order = await orders.findByPk(orderId, { transaction: t });
    if (!order) {
      await t.rollback();
      return errorResponse(res, getErrorCode(errorName.ORDERNOTFOUND));
    }

    // 🟢 Validate product
    const product = await products.findByPk(order.product_id);
    if (!product) {
      await t.rollback();
      return errorResponse(res, getErrorCode(errorName.INVALIDPRODUCTID));
    }

    // 🟢 Validate collection
    const collection = await collections.findByPk(collection_id);
    if (!collection || product.collection_id != collection_id) {
      await t.rollback();
      return errorResponse(res, getErrorCode(errorName.INVALIDCOLLECTION));
    }

    // 🟢 Validate product relations
    const validRelations = await validateProductRelations(product.id, order_product_details);
    if (!validRelations) {
      await t.rollback();
      return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
    }

    // 🟢 Validate quantity sum
    const sumQty = order_product_details.reduce((sum, opd) => sum + Number(opd.qty || 0), 0);
    if (sumQty !== Number(total_qty)) {
      await t.rollback();
      return errorResponse(res, getErrorCode(errorName.QTYNOTMATCHED));
    }

    // 🟢 Handle file uploads
    const designFiles = req.files?.filter(
      f => f.fieldname === "design" || f.fieldname.startsWith("design[")
    );
    const chartFile = req.files?.find(f => f.fieldname === "chart");
    const techpackFile = req.files?.find(f => f.fieldname === "techpack");

    const designFileList = designFiles?.length
      ? designFiles.map(f => `/public/order/design/${f.filename}`)
      : order.design_file || [];

    const sizeChartFile = chartFile
      ? `/public/order/chart/${chartFile.filename}`
      : order.size_chart_file;

    const techPackFile = techpackFile
      ? `/public/order/techpack/${techpackFile.filename}`
      : order.techpack_file;

    // 🟢 Fetch all related rates in bulk for performance
    const factoryId = product.factory_id;
    const basePrice = product.base_price;

    const [allSizes, allColors, allWeights, allPrintings, allFabrics] = await Promise.all([
      sizes.findAll({ where: { factory_id: factoryId }, raw: true }),
      colors.findAll({ where: { factory_id: factoryId }, raw: true }),
      weights.findAll({ where: { factory_id: factoryId }, raw: true }),
      printingMethods.findAll({ where: { factory_id: factoryId }, raw: true }),
      fabricTypes.findAll({ where: { factory_id: factoryId }, raw: true }),
    ]);

    // Convert to maps for fast lookups
    const sizeMap = new Map(allSizes.map(s => [s.id, s.rate]));
    const colorMap = new Map(allColors.map(c => [c.id, c.rate]));
    const weightMap = new Map(allWeights.map(w => [w.id, w.rate]));
    const printingMap = new Map(allPrintings.map(p => [p.id, p.rate]));
    const fabricMap = new Map(allFabrics.map(f => [f.id, f.rate]));

    // 🟢 Calculate total order amount
    let orderAmount = 0;
    for (const opd of order_product_details) {
      const totalRatePercent =
        (sizeMap.get(opd.size_id) || 0) +
        (colorMap.get(opd.color_id) || 0) +
        (weightMap.get(opd.weight_id) || 0) +
        (printingMap.get(opd.printing_method_id) || 0) +
        (fabricMap.get(opd.fabric_type_id) || 0);

      const variantPrice = basePrice + (basePrice * (totalRatePercent / 100));
      const variantTotal = variantPrice * (opd.qty || 1);
      orderAmount += variantTotal;
    }

    // 🟢 Update order
    await order.update(
      {
        collection_id,
        factory_id: factoryId,
        order_ref,
        order_type,
        specification,
        phone,
        address,
        status,
        total_qty,
        order_amount: orderAmount.toFixed(2),
        design_file: designFileList,
        size_chart_file: sizeChartFile,
        techpack_file: techPackFile,
      },
      { transaction: t }
    );

    // 🟢 Replace order details
    await orderDetails.destroy({ where: { order_id: orderId }, transaction: t });

    const orderDetailsData = order_product_details.map(opd => ({
      order_id: order.id,
      size_id: opd.size_id,
      color_id: opd.color_id,
      weight_id: opd.weight_id,
      printing_method_id: opd.printing_method_id,
      fabric_type_id: opd.fabric_type_id,
      qty: opd.qty || 1,
    }));

    await orderDetails.bulkCreate(orderDetailsData, { transaction: t });

    await t.commit();

    // 🟢 Fetch updated order with relations
    const updatedOrder = await orders.findOne({
      where: { id: orderId },
      include: [
        { model: products, as: "product" },
        { model: orderDetails, as: "orderDetails" },
        { model: factories, as: "factory" },
      ],
    });

    return successResponse(res, successName.UPDATED, updatedOrder, 200);
  } catch (err) {
    console.error("❌ Order update error:", err);
    await t.rollback();
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};


const cancel = async (req, res) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const order = await orders.findByPk(id);
    if (!order) return errorResponse(res, getErrorCode(errorName.NOTFOUND));
    if (['in production', 'shipped', 'completed'].includes(order.status)) {
      return errorResponse(res, getErrorCode(errorName.CANNOTCANCEL));
    }
    if (order.status == 'cancelled') return errorResponse(res, getErrorCode(errorName.ALREADYCANCELLED));
    order.status = 'cancelled';
    order.cancel_reason = reason;
    await order.save();
    return successResponse(res, successName.SUCCESS, order, 200);


  } catch (error) {
    console.log(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};


const list = async (req, res) => {
  try {
    const { page = 1, limit = 10, pagination, status, quotation, is_paid } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    const loggedInUser = req.user;
    const whereCondition = {};
    const allowedStatuses = [
      "under review",
      "pending",
      "in production",
      "shipped",
      "completed",
      "cancelled",
    ];

    if (status) {
      if (!allowedStatuses.includes(status.toLowerCase())) {
        return errorResponse(res, getErrorCode(errorName.INVALIDSTATUS));
      }
      whereCondition.status = status.toLowerCase();
    }
    if (is_paid && (is_paid == 0 || is_paid == 1)) {
      whereCondition.is_paid = parseInt(is_paid);
    }
    if (loggedInUser.role.id == successName.CUSTOMERID) {
      whereCondition.user_id = loggedInUser.id;
    }
    if (loggedInUser?.role?.id == successName.MANUFACTURERID) {
      const factoryIds = (await factoryAdmins.findAll({
        where: { user_id: loggedInUser.id },
        attributes: ["factory_id"],
        raw: true,
      })).map(f => f.factory_id);

      if (!factoryIds.length)
        return successResponse(res, successName.SUCCESS, { orders: [], pagination: null }, 200);

      whereCondition.factory_id = factoryIds;
    }
    const includes = [
      {
        model: orderDetails,
        as: "orderDetails",
        include: [
          { model: sizes, as: "size", attributes: ["id", "size_name"] },
          { model: colors, as: "color", attributes: ["id", "name"] },
          { model: weights, as: "weight", attributes: ["id", "name"] },
          { model: fabricTypes, as: "fabricType", attributes: ["id", "name"] },
          { model: printingMethods, as: "printingMethod", attributes: ["id", "method_name"] },
        ],
      },
      { model: factories, as: "factory", attributes: ["id", "name"] },
      { model: products, as: "product", attributes: ["id", "name"] },
      { model: users, as: "user", attributes: ["id", "name", "email", "phone"] },
      { model: orderFeedbacks, as: "orderFeedback", attributes: ["id", "rating", "review"] },
      { model: orderTrackings, as: "orderTracking" },
      {
        model: quotations,
        as: "quotation",
        required: quotation === "true", // ✅ only filter if quotation=true
        attributes: [
          "id",
          "quotation_ref",
          "total_price",
          "discount",
          "shipping_cost",
          "add_on",
          "final_price",
          "valid_until",
        ],
      },
    ];


    const queryOptions = {
      where: whereCondition,
      include: includes,
      order: [["createdAt", "DESC"]],
    };
    if (pagination && pagination === "true") {
      queryOptions.limit = parseInt(limit);
      queryOptions.offset = offset;
    }
    const { count, rows } = await orders.findAndCountAll(queryOptions);
    const response = {
      orders: rows,
      pagination: pagination === "true"
        ? {
          total: count,
          page: parseInt(page),
          limit: parseInt(limit),
          totalPages: Math.ceil(count / limit),
        }
        : undefined,
    }
    return successResponse(res, successName.SUCCESS, response, 200);
  } catch (error) {
    console.log(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const view = async (req, res) => {
  try {
    const { id } = req.params;

    const order = await orders.findOne({
      where: { id },
      include: [
        {
          model: orderDetails,
          as: "orderDetails",
          include: [
            { model: sizes, as: "size", attributes: ["id", "size_name"] },
            { model: colors, as: "color", attributes: ["id", "name"] },
            { model: weights, as: "weight", attributes: ["id", "name"] },
            { model: fabricTypes, as: "fabricType", attributes: ["id", "name"] },
            { model: printingMethods, as: "printingMethod", attributes: ["id", "method_name"] },
          ],
        },
        { model: factories, as: "factory", attributes: ["id", "name"] },
        { model: users, as: "user", attributes: ["id", "name", "email", "phone"] },
        { model: orderFeedbacks, as: "orderFeedback", attributes: ["id", "rating", "review"] },
        { model: quotations, as: "quotation", attributes: ["id", "quotation_ref", "total_price", "discount", "shipping_cost", "add_on", "final_price", "valid_until"] },
        { model: orderTrackings, as: "orderTracking" }, // keep this to include all data if needed
      ],
    });

    if (!order) {
      return errorResponse(res, getErrorCode(errorName.NOTFOUND));
    }

    // ✅ Get formatted tracking data from helper
    const trackingResponse = await getOrderTrackingData(null, order.id, true);
    const formattedTracking = trackingResponse?.data || [];

    // ✅ Replace orderTracking with formatted version
    const orderData = {
      ...order.toJSON(),
      orderTracking: formattedTracking,
    };

    return successResponse(res, successName.SUCCESS, orderData, 200);
  } catch (error) {
    console.error("Order view error:", error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

// ✅ Validate that provided detail IDs belong to the given product (via productDetails table)
const validateProductRelations = async (productId, details) => {
  const productDetailRows = await productDetails.findAll({
    where: { product_id: productId },
    attributes: [
      'size_id',
      'color_id',
      'weight_id',
      'printing_method_id',
      'fabric_type_id',
    ],
    raw: true,
  });

  if (!productDetailRows.length) return false;

  // Build sets for fast lookup (convert to numbers)
  const validSizes = new Set(productDetailRows.map(r => Number(r.size_id)).filter(Boolean));
  const validColors = new Set(productDetailRows.map(r => Number(r.color_id)).filter(Boolean));
  const validWeights = new Set(productDetailRows.map(r => Number(r.weight_id)).filter(Boolean));
  const validPrintings = new Set(productDetailRows.map(r => Number(r.printing_method_id)).filter(Boolean));
  const validFabrics = new Set(productDetailRows.map(r => Number(r.fabric_type_id)).filter(Boolean));

  for (const d of details) {
    const sizeId = Number(d.size_id);
    const colorId = Number(d.color_id);
    const weightId = Number(d.weight_id);
    const printingId = Number(d.printing_method_id);
    const fabricId = Number(d.fabric_type_id);

    if (
      (sizeId && !validSizes.has(sizeId)) ||
      (colorId && !validColors.has(colorId)) ||
      (weightId && !validWeights.has(weightId)) ||
      (printingId && !validPrintings.has(printingId)) ||
      (fabricId && !validFabrics.has(fabricId))
    ) {
      console.log("❌ Invalid product detail:", d);
      return false;
    }
  }

  return true;
};


const payment_status = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, payment_reference, payment_type } = req.body;

    if (!id || isNaN(id))
      return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));

    const order = await orders.findByPk(id);
    if (!order)
      return errorResponse(res, getErrorCode(errorName.NOTFOUND));

    const quotation = await quotations.findOne({ where: { order_id: id } });
    if (!quotation || quotation.status == "rejected") {
      return errorResponse(res, getErrorCode(errorName.QUOTATIONISREJECTED));
    }
    quotation.status = "accepted";
    await quotation.save();



    // -------------------- WALLET PAYMENT --------------------
    if (payment_type === "wallet") {
      const user = await users.findByPk(order.user_id);
      if (!user)
        return errorResponse(res, getErrorCode(errorName.NOTFOUND));

      if (user.wallet_amount >= quotation.final_price) {
        const newBalance = user.wallet_amount - quotation.final_price;
        user.wallet_amount = newBalance;
        await user.save();

        // Save wallet transaction
        await storeWalletTransaction({
          user_id: user.id,
          debit: quotation.final_price,
          balance: newBalance,
          payment_type: "debit",
          transaction_type: "order_payment",
          reference: `ORDER-${id}`,
        });

        // Save transaction entry
        await storeTransaction({
          order_id: id,
          transaction_type: "order_payment",
          transaction_ref: `ORDER-${id}`,
          amount: quotation.final_price,
          platform: "wallet",
        });
      } else {
        return errorResponse(res, getErrorCode(errorName.NOTENOUGHAMOUNT));
      }
    }

    // -------------------- CARD PAYMENT --------------------
    else if (payment_type === "card") {
      await storeTransaction({
        order_id: id,
        transaction_type: "order_payment",
        transaction_ref: payment_reference || null,
        amount: quotation.final_price,
        platform: "card",
      });
    }

    // -------------------- UPDATE ORDER --------------------
    order.is_paid = status;
    order.payment_reference = payment_reference || `ORDER-${id}`;
    order.payment_type = payment_type;
    order.status='in production';
    await order.save();

    return successResponse(res, successName.SUCCESS, order, 200);
  } catch (error) {
    console.error("Payment status error:", error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};


const request_video = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(id)) return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));

    const order = await orders.findByPk(id);
    if (!order) return errorResponse(res, getErrorCode(errorName.NOTFOUND));
    if (order.status != 'in production' || order.production_video_status == 'requested') {
      return errorResponse(res, getErrorCode(errorName.CANNOTREQUEST));
    }
    order.production_video_status = 'requested';
    await order.save();
    return successResponse(res, successName.REQUESTED, order, 200);
  } catch (error) {
    console.log(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const upload_video = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(id))
      return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));

    const order = await orders.findByPk(id);
    if (!order)
      return errorResponse(res, getErrorCode(errorName.NOTFOUND));
    if (
      order.status != 'in production' ||
      order.production_video_status != 'requested' ||
      order.production_video_status == 'uploaded'
    ) {
      return errorResponse(res, getErrorCode(errorName.CANNOTUPLOAD));
    }

    // 🔹 You’re using req.files, so check it accordingly
    const videoFile = req.files?.find(f => f.fieldname === "video");

    if (!videoFile)
      return errorResponse(res, getErrorCode(errorName.FILE_REQUIRED));

    // ✅ Store video path
    const videoPath = `/public/order/videos/${videoFile.filename}`;

    order.production_video = videoPath;
    order.production_video_status = "uploaded"; // ENUM: not_requested, requested, uploaded, viewed
    await order.save();

    return successResponse(res, successName.UPDATED, order, 200);
  } catch (error) {
    console.error("❌ Video upload error:", error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const feedback = async (req, res) => {
  try {
    const { id } = req.params;
    const { rating, review } = req.body;
    const loggedInUser = req.user;

    if (!id || !rating) return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
    const order = await orders.findByPk(id);
    if (!order) return errorResponse(res, getErrorCode(errorName.ORDERNOTFOUND));
    if (order.user_id != loggedInUser.id) {
      return errorResponse(res, getErrorCode(errorName.ORDERNOTBELONGS));
    }
    if (order.status != 'completed') return errorResponse(res, getErrorCode(errorName.CANNOTGIVEFEEDBACK));

    const feedback = await orderFeedbacks.create({
      user_id: loggedInUser.id,
      order_id: id,
      factory_id: order.factory_id,
      product_id: order.product_id,
      rating,
      review
    });

    return successResponse(res, successName.CREATED, feedback, 200);
  } catch (error) {
    console.log(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const update_status = async (req, res) => {
  try {
    const t = await sequelize.transaction();
    const { id } = req.params;
    // console.log(id);
    const { status } = req.body;
    const loggedInUser = req.user;
    const allowedStatuses = [
      "under review",
      "pending",
      "in production",
      "shipped",
      "completed",
      "cancelled"
    ];
    if (loggedInUser.role.id == successName.CUSTOMERID) {
      return errorResponse(res, getErrorCode(errorName.UNAUTHORIZED));
    }
    const order = await orders.findByPk(id);
    if (!order) {
      return errorResponse(res, getErrorCode(errorName.NOTFOUND));
    }
    // If manufacturer, verify they belong to the factory for this order
    if (loggedInUser.role.id === successName.MANUFACTURERID) {
      const factoryAdmin = await factoryAdmins.findOne({
        where: {
          factory_id: order.factory_id,
          user_id: loggedInUser.id,
        },
      });

      if (!factoryAdmin) {
        return errorResponse(res, getErrorCode(errorName.UNAUTHORIZED));
      }
    }
    if (status) {
      if (!allowedStatuses.includes(status)) {
        return errorResponse(res, getErrorCode(errorName.INVALIDSTATUS));
      }
    }
    await order.update({ status }, { transaction: t });
    await orderTrackings.create(
      {
        order_id: order.id,
        status,
      },
      { transaction: t }
    );
    await t.commit();
    return successResponse(res, successName.SUCCESS, order, 200);
  } catch (error) {
    console.log(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const order_track = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(id)) return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));

    const order = await orders.findByPk(id);
    if (!order) return errorResponse(res, getErrorCode(errorName.ORDERNOTFOUND));

    // 👇 Just call the helper now
    return await getOrderTrackingData(res, id, true);
  } catch (error) {
    console.log(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const schedule_call = async(req,res)=>{
  try {
    const {order_id,status} = req.body;
    const loggedInUser = req.user;
    if(loggedInUser.role.id!=successName.CUSTOMERID) return errorResponse(res,getErrorCode(errorName.UNAUTHORIZED));

    if(!order_id) return errorResponse(res,getErrorCode(errorName.INVALIDDETAILS));
    const schedule_call = await scheduleCall.create({
      order_id,
      status,
      user_id:loggedInUser.id
    });
    return successResponse(res,successName.CREATED,schedule_call,200);
  } catch (error) {
    console.log(error);
    return errorResponse(res,getErrorCode(errorName.INTERNALSERVER));
  }
};

const schedule_calls = async (req,res)=>{
  try {
    const loggedInUser = req.user;
      const { page = 1, limit = 10, search } = req.query;
    const offset = (parseInt(page) - 1) * parseInt(limit);
    if(loggedInUser.role.id!=successName.ADMINROLEID) return errorResponse(res,getErrorCode(errorName.UNAUTHORIZED));
    const whereUser = {};
    if (search) {
      whereUser[Op.or] = [
        { name: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
      ];
    }

    const data = await scheduleCall.findAndCountAll({
      include: [
        {
          model: users,
          as: "user",
          where: whereUser,
          attributes: ["id", "name", "email"]
        }
      ],
      limit: parseInt(limit),
      offset,
      order: [["created_at", "DESC"]],
    }); 
const response = {
      Schedules: data.rows,
      pagination: {
        total: data.count,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(data.count / limit),
      },
    };
 return successResponse(res, successName.SUCCESS,response,200);
  } catch (error) {
    console.log(error);
    return errorResponse(res,getErrorCode(errorName.INTERNALSERVER));
  }
};







module.exports = { create, list, update, view, cancel, payment_status, request_video, upload_video,schedule_calls, schedule_call,order_track, feedback, update_status, order_track };