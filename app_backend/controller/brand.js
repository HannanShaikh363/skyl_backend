const {brands, brandTypes, assignBrandTypes} = require("../db/models");
const { formatUserResponse } = require("../helper/helper");
const path = require("path");
const { Op, literal } = require("sequelize");
const fs = require("fs");
const { errorResponse, successResponse } = require("../utils/responseHandler.js");
const { errorName, successName } = require("../utils/constants.js");
const getErrorCode = require("../utils/error.js");
const validator = require("validator");

const create = async (req, res) => {

    try {

        const { name, email, address, phone,description, type_id} = req.body;
        const loggedInUser = req.user;
        const  user_id = loggedInUser.id;
        let logo = null;

        const userBrand = await brands.findOne({ where: { user_id } });
        if (userBrand) {
            return errorResponse(res, getErrorCode(errorName.BRANDALREADYCREATED));
        }

        if (!name || !phone || !email || !type_id || !Array.isArray(type_id)) {
            return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
        }

        const brandTypesALL = await brandTypes.findAll({ where:{id: type_id}});
        
        if(brandTypesALL.length !== type_id.length){
            return errorResponse(res,getErrorCode(errorName.BRANDTYPENOTFOUND));
        }   

        const inactive = brandTypesALL.find(bt=> !bt.is_active);
        if(inactive){
            return errorResponse(res,getErrorCode(errorName.BRANDTYPEINACTIVE));
        }
       

        if (!validator.isLength(name.trim(), { min: 3, max: 50 }) || !/^[a-zA-Z0-9\s\W]+$/.test(name.trim())) {
          return errorResponse(res, getErrorCode(errorName.INVALIDNAME));
        }

        if (!validator.isEmail(email)) {
            return errorResponse(res, getErrorCode(errorName.INVALIDEMAIL));
        }

        if (!validator.isMobilePhone(phone.toString(), "any", { strictMode: true })) {
            return errorResponse(res, getErrorCode(errorName.INVALIDPHONE));
        }

        const existing = await brands.findOne({ where: { [Op.or]: [{ email },{ phone },{name} ] } });

        if (existing) return errorResponse(res, getErrorCode(errorName.ALREADYEXIST));

        if (req.file) {
            const allowedMimeTypes = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
            if (!allowedMimeTypes.includes(req.file.mimetype)) {
                return errorResponse(res, getErrorCode(errorName.INVALIDFILETYPE));
            }
            if (req.file.size > 2 * 1024 * 1024) { 
                return errorResponse(res, getErrorCode(errorName.FILETOOLARGE));
            }
            logo = `/public/brand/${req.file.filename}`;
        }
        
        const brand = await brands.create({ name, email, address, phone, logo,description,user_id});

        const rows = type_id.map((typeId) => ({
            brand_id: brand.id,
            brand_type_id: typeId,
        }));

        await assignBrandTypes.bulkCreate(rows);
        
        return successResponse(
            res,
            successName.CREATED,
            {
                brand: brand
            },
            200
        );
    } catch (error) {
        console.error(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }

};

const get = async (req, res) => {
  try {
    const loggedInUser = req.user;

    const brand = await brands.findOne({
      where: { user_id: loggedInUser.id },
      include: [
        {
          model: brandTypes,
          as: "types", // alias must match your association
          through: { attributes: [] }, // hide pivot/pivot table columns
        },
      ],
    });

    if (!brand) {
      return errorResponse(res, getErrorCode(errorName.NOTFOUND));
    }

    return successResponse(
      res,
      successName.SUCCESS,
      { brand },
      200
    );
  } catch (error) {
    console.error("Error fetching brand:", error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};


const get_all = async (req, res) => {
  try {
    const search = req.query.search?.trim() || '';
    const pagination = req.query.pagination === 'true';
    const page = +req.query.page || 1;
    const limit = +req.query.limit || 10;
    const offset = (page - 1) * limit;
    const whereCondition = {};

    if (search) {
      whereCondition.name = where(fn('LOWER', col('name')), {
        [Op.like]: `%${search.toLowerCase()}%`,
      });
    }

    let brandsData, paginationData = null;

    if (pagination) {
      const { rows, count } = await brands.findAndCountAll({
        where: whereCondition,
        limit,
        offset,
        order: [['id', 'DESC']],
      });
      brandsData = rows;
      paginationData = {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit),
      };
    } else {
      brandsData = await brands.findAll({
        where: whereCondition,
        order: [['id', 'DESC']],
      });
    }

    return successResponse(res, successName.SUCCESS, {
      brands: brandsData,
      pagination: paginationData,
    }, 200);

  } catch (error) {
    console.error(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};



const update = async (req, res) => {
    try {

        const { id, name, email, address, phone, type_id,description} = req.body;

        const brand = await brands.findByPk(id);
        if (!brand) {
            return errorResponse(res, getErrorCode(errorName.NOTFOUND));
        }

         const brandTypesALL = await brandTypes.findAll({ where:{id: type_id}});
        
        if(brandTypesALL.length !== type_id.length){
            return errorResponse(res,getErrorCode(errorName.BRANDTYPENOTFOUND));
        }   

        const inactive = brandTypesALL.find(bt=> !bt.is_active);
        if(inactive){
            return errorResponse(res,getErrorCode(errorName.BRANDTYPEINACTIVE));
        }


        if (!name || !phone || !email || !type_id || !Array.isArray(type_id)) {
            return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
        }

        if (!validator.isLength(name.trim(), { min: 3, max: 50 }) || !/^[a-zA-Z\s]+$/.test(name.trim())) {
          return errorResponse(res, getErrorCode(errorName.INVALIDNAME));
        }

        if (!validator.isEmail(email)) {
            return errorResponse(res, getErrorCode(errorName.INVALIDEMAIL));
        }

        if (!validator.isMobilePhone(phone.toString(), "any", { strictMode: true })) {
            return errorResponse(res, getErrorCode(errorName.INVALIDPHONE));
        }
        const existing = await brands.findOne({  where: { [Op.or]: [{ email },{ phone },{name} ],id: { [Op.ne]: brand.id }} });
        

        if (existing) return errorResponse(res, getErrorCode(errorName.ALREADYEXIST));

        if (req.file) {
            const allowedMimeTypes = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
            if (!allowedMimeTypes.includes(req.file.mimetype)) {
                return errorResponse(res, getErrorCode(errorName.INVALIDFILETYPE));
            }

            if (req.file.size > 2 * 1024 * 1024) { 
                return errorResponse(res, getErrorCode(errorName.FILETOOLARGE));
            }

            const oldPath = path.join(__dirname, `../public/brand/${brand.logo?.split('/').pop()}`);
            if (brand.logo && fs.existsSync(oldPath)) {
                fs.unlinkSync(oldPath);
            }
            
            brand.logo = `/public/brand/${req.file.filename}`;
        }

        
        
        // const brand = await brands.create({ name, email, address, phone, logo, type_id, user_id});
        brand.name = name ?? brand.name;
        brand.email = email ?? brand.email;
        brand.address = address ?? brand.address;
        brand.phone = phone ?? brand.phone;
        brand.description = description ?? brand.description;
        brand.type_id = type_id ?? brand.type_id;

        await brand.save();

        await assignBrandTypes.destroy({ where: { brand_id: brand.id } });

        const rows = type_id.map((typeId) => ({
            brand_id: brand.id,
            brand_type_id: typeId,
        }));
        await assignBrandTypes.bulkCreate(rows);

        return successResponse(
            res,
            successName.UPDATED,
            {
                brand: brand
            },
            200
        );

    } catch (error) {
        console.error(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};

const modify = async (req, res) => {

};

module.exports = {
    create,
    update,
    modify,
    get,
    get_all
};