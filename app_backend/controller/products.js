const { products, collections, categories, colors,factoryAdmins, fabricTypes, factories, genders, productDetails, sizes, factoryCollections, weights, printingMethods } = require("../db/models");
const { sequelize } = require("../db/models");
const { Op, fn, col, where, literal, json } = require("sequelize");
const { successResponse, errorResponse } = require("../utils/responseHandler.js");
const { errorName, successName } = require("../utils/constants.js");
const getErrorCode = require("../utils/error.js");
const validator = require("validator");
const path = require("path");
const fs = require("fs");
const { stripCamelCase } = require("../helper/helper.js");

const create = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const {
      name,
      sku,
      description,
      collection_id,
      category_id,
      stock,
      status,
      factory_id,
      gender_id,
      base_price,
      details
    } = req.body;

    // 🔹 Required fields check
    if (!name || !sku || !collection_id || !category_id || !factory_id || !gender_id || !base_price) {
      await t.rollback();
      return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
    }

    // 🔹 Name validation
    if (!validator.isLength(name.trim(), { min: 3, max: 50 }) || !/^[a-zA-Z0-9\s\W]+$/.test(name.trim())) {
      await t.rollback();
      return errorResponse(res, getErrorCode(errorName.INVALIDNAME));
    }

    // 🔹 Factory check
    const factoryExist = await factories.findByPk(factory_id, { transaction: t });
    if (!factoryExist) {
      await t.rollback();
      return errorResponse(res, getErrorCode(errorName.INVALIDFACTORY));
    }

    // 🔹 SKU unique check
    const skuExist = await products.findOne({ where: { sku: sku.trim() }, transaction: t });
    if (skuExist) {
      await t.rollback();
      return errorResponse(res, getErrorCode(errorName.SKUALREADYEXIST));
    }

    // 🔹 Validate collection belongs to factory
    const collectionExist = await factoryCollections.findOne({ where: { factory_id, collection_id }, transaction: t });
    if (!collectionExist) {
      await t.rollback();
      return errorResponse(res, getErrorCode(errorName.INVALIDCOLLECTION));
    }

    // 🔹 Category check
    const categoryExist = await categories.findOne({ where: { id: category_id, factory_id }, transaction: t });
    if (!categoryExist) {
      await t.rollback();
      return errorResponse(res, getErrorCode(errorName.INVALIDCATEGORY));
    }



    // 🔹 Gender check
    const genderExist = await genders.findByPk(gender_id, { transaction: t });
    if (!genderExist) {
      await t.rollback();
      return errorResponse(res, getErrorCode(errorName.INVALIDGENDER));
    }

    // 🔹 Images handling
    let images = [];
    if (req.files && req.files.product) {
      const allowedMimeTypes = ["image/jpeg", "image/png", "image/jpg", "image/webp"];

      for (const file of req.files.product) {
        if (!allowedMimeTypes.includes(file.mimetype)) {
          await t.rollback();
          return errorResponse(res, getErrorCode(errorName.INVALIDFILETYPE));
        }
        if (file.size > 5 * 1024 * 1024) {
          await t.rollback();
          return errorResponse(res, getErrorCode(errorName.FILETOOLARGE));
        }
        images.push(`/public/product/${file.filename}`);
      }
    }

    // 🔹 Create product
    const product = await products.create(
      {
        name,
        sku: sku.trim(),
        description,
        collection_id,
        category_id,
        stock,
        status,
        gender_id,
        factory_id,
        base_price,
        images: images
      },
      { transaction: t }
    );

    // 🔹 Product details
    const productDetailsData = [];

    if (details && Array.isArray(details)) {
      const seen = new Set();

      for (const d of details) {
        const key = `${d.color_id}-${d.size_id}-${d.weight_id}-${d.printing_method_id}-${d.fabric_type_id}`;
        if (seen.has(key)) {
          await t.rollback();
          return errorResponse(res, getErrorCode(errorName.DUPLICATEDETAIL));
        }
        seen.add(key);

        // Validate color, size, weight, printing_method, fabric_type
        const [colorExist, sizeExist, weightExist, printingMethodExist, fabricTypeExist] =
          await Promise.all([
            colors.findOne({ where: { id: d.color_id, factory_id }, transaction: t }),
            sizes.findOne({ where: { id: d.size_id, factory_id }, transaction: t }),
            weights.findOne({ where: { id: d.weight_id, factory_id }, transaction: t }),
            printingMethods.findOne({ where: { id: d.printing_method_id, factory_id }, transaction: t }),
            fabricTypes.findOne({ where: { id: d.fabric_type_id, factory_id }, transaction: t })
          ]);

        if (!colorExist) return errorResponse(res, getErrorCode(errorName.INVALIDCOLOR));
        if (!sizeExist) return errorResponse(res, getErrorCode(errorName.INVALIDSIZE));
        if (!weightExist) return errorResponse(res, getErrorCode(errorName.INVALIDWEIGHT));
        if (!printingMethodExist) return errorResponse(res, getErrorCode(errorName.INVALIDPRINTINGMETHOD));
        if (!fabricTypeExist) return errorResponse(res, getErrorCode(errorName.INVALIDFABRIC));

        // Check DB duplicate
        const duplicateDetail = await productDetails.findOne({
          where: {
            product_id: product.id,
            color_id: d.color_id,
            size_id: d.size_id,
            weight_id: d.weight_id,
            printing_method_id: d.printing_method_id,
            fabric_type_id: d.fabric_type_id
          },
          transaction: t
        });

        if (duplicateDetail) {
          await t.rollback();
          return errorResponse(res, getErrorCode(errorName.DETAILALREADYEXIST));
        }

        const detail = await productDetails.create(
          {
            product_id: product.id,
            color_id: d.color_id,
            size_id: d.size_id,
            weight_id: d.weight_id,
            printing_method_id: d.printing_method_id,
            fabric_type_id: d.fabric_type_id
          },
          { transaction: t }
        );

        productDetailsData.push(detail);
      }
    }

    await t.commit();
    return successResponse(res, successName.CREATED, {
      product: product.get({ plain: true }),
      details: productDetailsData.map(d => stripCamelCase(d.get({ plain: true })))
    }, 200);

  } catch (error) {
    await t.rollback();
    console.log("====>>>>", error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const get = async (req, res) => {
  try {
    const search = req.query.search ? req.query.search.trim().toLowerCase() : '';
    const collection_id = req.query.collection_id ? parseInt(req.query.collection_id) : null;
    const factory_id = req.query.factory_id ? parseInt(req.query.factory_id) : null;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const loggedInUser = req.user;

    const whereCondition = {};
    const productDetailsWhere = {};

    if (collection_id) whereCondition.collection_id = collection_id;
    if (factory_id) whereCondition.factory_id = factory_id;
    if(loggedInUser.role.id==successName.CUSTOMERID){
      whereCondition.status=true;
    }
    if (loggedInUser?.role?.id == successName.MANUFACTURERID) {
      const factoryIds = (await factoryAdmins.findAll({
        where: { user_id: loggedInUser.id },
        attributes: ["factory_id"],
        raw: true,
      })).map(f => f.factory_id);
          // console.log("factroy id ",factoryIds);

      if (!factoryIds.length)
        return successResponse(res, successName.SUCCESS, { products: [], pagination: null }, 200);

      whereCondition.factory_id = factoryIds;
    }

    if (search) {
      whereCondition[Op.or] = [
        { name: { [Op.iLike]: `%${search}%` } },
        { description: { [Op.iLike]: `%${search}%` } },
        { sku: { [Op.iLike]: `%${search}%` } }
      ];
      productDetailsWhere[Op.or] = [
        { '$size.size_name$': { [Op.iLike]: `%${search}%` } },
        { '$color.name$': { [Op.iLike]: `%${search}%` } }
      ];
    }

    const { rows, count } = await products.findAndCountAll({
      where: whereCondition,
      limit,
      offset,
      order: [['id', 'desc']],
      include: [
        {
          model: productDetails,
          as: 'product_details',
          required: false,
          where: Object.keys(productDetailsWhere).length ? productDetailsWhere : undefined,
          include: [
            { model: colors, as: 'color', attributes: ['id', 'name','hex_code'] },
            { model: sizes, as: 'size', attributes: ['id', 'size_name'] },
            { model: weights, as: 'weight', attributes: ['id', 'name'] },
            { model: fabricTypes, as: 'fabricType', attributes: ['id', 'name'] },
            { model: printingMethods, as: 'printingMethod', attributes: ['id', 'method_name','description'] },
          ]
        }
      ]
    });

    // 🧩 Format data same as view()
    const formattedProducts = rows.map((p) => {
      const productData = p.get({ plain: true });
      const details = productData.product_details || [];

      const groupedDetails = {
        colors: [],
        sizes: [],
        weights: [],
        fabric_types: [],
        printing_methods: []
      };

      details.forEach(d => {
        if (d.color && !groupedDetails.colors.some(c => c.id === d.color.id)) {
          groupedDetails.colors.push({ id: d.color.id, name: d.color.name, hex_code:d.color.hex_code });
        }
        if (d.size && !groupedDetails.sizes.some(s => s.id === d.size.id)) {
          groupedDetails.sizes.push({ id: d.size.id, size_name: d.size.size_name });
        }
        if (d.weight && !groupedDetails.weights.some(w => w.id === d.weight.id)) {
          groupedDetails.weights.push({ id: d.weight.id, name: d.weight.name });
        }
        if (d.fabricType && !groupedDetails.fabric_types.some(f => f.id === d.fabricType.id)) {
        groupedDetails.fabric_types.push({ id: d.fabricType.id, name: d.fabricType.name });
      }
        if (d.printingMethod && !groupedDetails.printing_methods.some(p => p.id === d.printingMethod.id)) {
          groupedDetails.printing_methods.push({ id: d.printingMethod.id, method_name: d.printingMethod.method_name,description: d.printingMethod.description });
        }
      });

      productData.product_details = groupedDetails;
      return productData;
    });

    // ✅ Return final formatted response
    return successResponse(res, successName.SUCCESS, {
      products: formattedProducts,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit),
      }
    });

  } catch (error) {
    console.error("❌ Product list error:", error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};





const modify = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(id)) return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));

    const product = await products.findByPk(id);
    if (!product) return errorResponse(res, getErrorCode(errorName.NOTFOUND));

    product.status = !product.status;
    product.save();

    return successResponse(res, successName.UPDATED, {
      product: product
    }, 200);
  } catch (error) {
    console.log(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const update = async (req, res) => {
  let t;
  try {
    const { id } = req.params;
    const {
      name,
      sku,
      description,
      collection_id,
      category_id,
      stock,
      status,
      factory_id,
      gender_id,
      base_price,
      details
    } = req.body;

    if (!id || isNaN(id))
      return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));

    // 🔹 Fetch product
    const product = await products.findByPk(id);
    if (!product)
      return errorResponse(res, getErrorCode(errorName.NOTFOUND));

    // 🔹 Name validation
    if (!validator.isLength(name.trim(), { min: 3, max: 50 }) || !/^[a-zA-Z0-9\s\W]+$/.test(name.trim()))
      return errorResponse(res, getErrorCode(errorName.INVALIDNAME));

    // 🔹 SKU uniqueness check
    const skuExist = await products.findOne({
      where: { sku: sku.trim(), id: { [Op.ne]: id } },
    });
    if (skuExist)
      return errorResponse(res, getErrorCode(errorName.SKUALREADYEXIST));

    // 🔹 Factory validation
    const factoryExist = await factories.findByPk(factory_id);
    if (!factoryExist)
      return errorResponse(res, getErrorCode(errorName.INVALIDFACTORY));

    // 🔹 Collection validation
    const collectionExist = await factoryCollections.findOne({
      where: { factory_id, collection_id },
    });
    if (!collectionExist)
      return errorResponse(res, getErrorCode(errorName.INVALIDCOLLECTION));

    // 🔹 Category validation
    const categoryExist = await categories.findOne({
      where: { id: category_id, factory_id },
    });
    if (!categoryExist)
      return errorResponse(res, getErrorCode(errorName.INVALIDCATEGORY));

    // 🔹 Gender validation
    const genderExist = await genders.findByPk(gender_id);
    if (!genderExist)
      return errorResponse(res, getErrorCode(errorName.INVALIDGENDER));

    // ---------- VALIDATE uploaded images ----------
    let imagesArr = [];
    if (req.files && req.files.product) {
      const allowedMimeTypes = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
      for (const file of req.files.product) {
        if (!allowedMimeTypes.includes(file.mimetype))
          return errorResponse(res, getErrorCode(errorName.INVALIDFILETYPE));
        if (file.size > 5 * 1024 * 1024)
          return errorResponse(res, getErrorCode(errorName.FILETOOLARGE));
        imagesArr.push(`/public/product/${file.filename}`);
      }

      // delete old files
      if (product.images) {
        try {
          const oldImages = Array.isArray(product.images)
            ? product.images
            : JSON.parse(product.images);
          for (const imgPath of oldImages) {
            const fullPath = path.join(__dirname, "..", "..", imgPath);
            if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
          }
        } catch (e) {
          console.log("Invalid old images JSON", e);
        }
      }
    } else {
      try {
        imagesArr = product.images ? JSON.parse(product.images) : [];
      } catch {
        imagesArr = [];
      }
    }
    const images = imagesArr;

    // ---------- VALIDATE details ----------
    if (Array.isArray(details) && details.length > 0) {
      const seen = new Set();

      for (const d of details) {
        const key = `${d.color_id}-${d.size_id}-${d.weight_id}-${d.printing_method_id}-${d.fabric_type_id}`;
        if (seen.has(key))
          return errorResponse(res, getErrorCode(errorName.DUPLICATEDETAIL));
        seen.add(key);

        const [colorExist, sizeExist, weightExist, printingMethodExist, fabricTypeExist] =
          await Promise.all([
            colors.findOne({ where: { id: d.color_id, factory_id } }),
            sizes.findOne({ where: { id: d.size_id, factory_id } }),
            weights.findOne({ where: { id: d.weight_id, factory_id } }),
            printingMethods.findOne({ where: { id: d.printing_method_id, factory_id } }),
            fabricTypes.findOne({ where: { id: d.fabric_type_id, factory_id } })
          ]);

        if (!colorExist)
          return errorResponse(res, getErrorCode(errorName.INVALIDCOLOR));
        if (!sizeExist)
          return errorResponse(res, getErrorCode(errorName.INVALIDSIZE));
        if (!weightExist)
          return errorResponse(res, getErrorCode(errorName.INVALIDWEIGHT));
        if (!printingMethodExist)
          return errorResponse(res, getErrorCode(errorName.INVALIDPRINTINGMETHOD));
        if (!fabricTypeExist)
          return errorResponse(res, getErrorCode(errorName.INVALIDFABRIC));

        // Check DB duplicate (ignore same record if updating)
        const duplicate = await productDetails.findOne({
          where: {
            product_id: id,
            color_id: d.color_id,
            size_id: d.size_id,
            weight_id: d.weight_id,
            printing_method_id: d.printing_method_id,
            fabric_type_id: d.fabric_type_id,
            ...(d.id && { id: { [Op.ne]: d.id } }),
          },
        });
        if (duplicate)
          return errorResponse(res, getErrorCode(errorName.DETAILALREADYEXIST));
      }
    }

    // ---------- START TRANSACTION ----------
    t = await sequelize.transaction();

    // 🔹 Update main product
    await product.update(
      {
        name,
        sku,
        description,
        collection_id,
        category_id,
        stock,
        status,
        gender_id,
        factory_id,
        base_price,
        images
      },
      { transaction: t }
    );

    // ---------- Update/Create/Delete details ----------
    if (Array.isArray(details) && details.length > 0) {
      const existingDetails = await productDetails.findAll({
        where: { product_id: id },
        transaction: t,
      });

      const existingIds = existingDetails.map(d => d.id);
      const requestIds = details
        .filter(d => d.id && !isNaN(parseInt(d.id)))
        .map(d => parseInt(d.id));

      // delete removed
      const toDelete = existingIds.filter(dbId => !requestIds.includes(dbId));
      if (toDelete.length > 0)
        await productDetails.destroy({ where: { id: toDelete }, transaction: t });

      // update or create
      for (const d of details) {
        const payload = {
          product_id: id,
          color_id: d.color_id,
          size_id: d.size_id,
          weight_id: d.weight_id,
          printing_method_id: d.printing_method_id,
          fabric_type_id: d.fabric_type_id,
        };

        if (d.id && !isNaN(parseInt(d.id))) {
          // update existing detail
          await productDetails.update(payload, {
            where: { id: parseInt(d.id), product_id: id },
            transaction: t,
          });
        } else {
          // create new detail
          await productDetails.create(payload, { transaction: t });
        }
      }
    }

    await t.commit();

    // ---------- Return updated product ----------
    const updatedProduct = await products.findByPk(id, {
      include: [{ model: productDetails, as: "product_details" }],
    });

    return successResponse(
      res,
      successName.UPDATED,
      { product: stripCamelCase(updatedProduct.get({ plain: true })) },
      200
    );

  } catch (error) {
    console.log(error);
    if (t) await t.rollback();
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const view = async (req, res) => {
  try {
    const { id } = req.params;
    if (!id || isNaN(id))
      return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));

    const product = await products.findByPk(id, {
      include: [
        {
          model: productDetails,
          as: 'product_details',
          required: false,
          include: [
            { model: colors, as: 'color', attributes: ['id', 'name','hex_code'] },
            { model: sizes, as: 'size', attributes: ['id', 'size_name'] },
            { model: weights, as: 'weight', attributes: ['id', 'name'] },
            { model: fabricTypes, as: 'fabricType', attributes: ['id', 'name'] },
            { model: printingMethods, as: 'printingMethod', attributes: ['id', 'method_name','description'] },
          ]
        }
      ]
    });

    if (!product)
      return errorResponse(res, getErrorCode(errorName.NOTFOUND));

    const productData = product.get({ plain: true });

    // ✅ Transform product_details
    const details = productData.product_details || [];

    const groupedDetails = {
      colors: [],
      sizes: [],
      weights: [],
      fabric_types: [],
      printing_methods: []
    };

    details.forEach(d => {
      if (d.color && !groupedDetails.colors.some(c => c.id === d.color.id)) {
        groupedDetails.colors.push({ id: d.color.id, name: d.color.name, hex_code: d.color.hex_code });
      }
      if (d.size && !groupedDetails.sizes.some(s => s.id === d.size.id)) {
        groupedDetails.sizes.push({ id: d.size.id, name: d.size.size_name });
      }
      if (d.weight && !groupedDetails.weights.some(w => w.id === d.weight.id)) {
        groupedDetails.weights.push({ id: d.weight.id, name: d.weight.name });
      }
      if (d.fabricType && !groupedDetails.fabric_types.some(f => f.id === d.fabricType.id)) {
        groupedDetails.fabric_types.push({ id: d.fabricType.id, name: d.fabricType.name });
      }
      if (d.printingMethod && !groupedDetails.printing_methods.some(p => p.id === d.printingMethod.id)) {
        groupedDetails.printing_methods.push({ id: d.printingMethod.id, method_name: d.printingMethod.method_name,description: d.printingMethod.description });
      }
    });

    // Replace product_details with grouped format
    productData.product_details = groupedDetails;

    return successResponse(res, successName.SUCCESS, { product: productData });

  } catch (error) {
    console.error(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};







module.exports = { create, get, modify, update, view };