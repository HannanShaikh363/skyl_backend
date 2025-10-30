const { collections } = require("../db/models");
const { Op, fn, col, where, literal, json } = require("sequelize");
const path = require("path");
const fs = require("fs");
const { errorResponse, successResponse } = require("../utils/responseHandler.js");
const { errorName, successName } = require("../utils/constants.js");
const getErrorCode = require("../utils/error.js");
const validator = require("validator");

const create = async (req, res) => {
    try {
        const { name } = req.body;
        // console.log("console", req);
        let logo = null;
        if (!validator.isLength(name.trim(), { min: 3, max: 50 }) || !/^[a-zA-Z-\s]+$/.test(name.trim())) {
            return errorResponse(res, getErrorCode(errorName.INVALIDNAME));
        }
        const exist = await collections.findOne({
            where: where(fn('LOWER', col('name')), name.toLowerCase())

        });
        if (exist) return errorResponse(res, getErrorCode(errorName.COLLECTIONALREADYEXIST));



        if (req.file) {
            const allowedMimeTypes = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
            if (!allowedMimeTypes.includes(req.file.mimetype)) {
                return errorResponse(res, getErrorCode(errorName.INVALIDFILETYPE));
            }
            if (req.file.size > 5 * 1024 * 1024) {
                return errorResponse(res, getErrorCode(errorName.FILETOOLARGE));
            }
            logo = `/public/collection/${req.file.filename}`;
        }

        const collection = await collections.create({ name, logo });
        return successResponse(res, successName.CREATED, {
            collection: collection
        }, 200);


    } catch (error) {
        console.log(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};


const get = async (req, res) => {
  try {
    const search = req.query.search?.trim() || '';
    const pagination = String(req.query.pagination).toLowerCase() === 'true'; // ✅ strict and safe
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const offset = (page - 1) * limit;
    const whereCondition = {};

    // 🟢 Search filter
    if (search) {
      whereCondition.name = where(fn('LOWER', col('name')), {
        [Op.like]: `%${search.toLowerCase()}%`,
      });
    }

    let result;

    if (pagination) {
      // ✅ Apply pagination ONLY when explicitly true
      const { rows, count } = await collections.findAndCountAll({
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
      const allCollections = await collections.findAll({
        where: whereCondition,
        order: [['id', 'DESC']],
      });

      result = {
        data: allCollections,
      };
    }

    return res.status(200).json(result);
  } catch (error) {
    console.error('Error fetching collections:', error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};


const update = async(req,res)=>{
    try {
        const {name , id} = req.body;
        if(!id || !name){
            return errorResponse(res,getErrorCode(errorName.INVALIDDETAILS));
        }
        if (!validator.isLength(name.trim(), { min: 3, max: 50 }) || !/^[a-zA-Z-\s]+$/.test(name.trim())) {
            return errorResponse(res, getErrorCode(errorName.INVALIDNAME));
        }
        const collection = await collections.findByPk(id);
        if(!collection){
            return errorResponse(res,getErrorCode(errorName.NOTFOUND));
        }
        if(req.file){
            const allowedMimeTypes = ["imeg/jpg","image/png","image/webp","image.jpeg"];
            if(!allowedMimeTypes.includes(req.file.mimetype)){
                return errorResponse(res,getErrorCode(errorName.INVALIDFILETYPE));
            }
            if(req.file.size > 5 * 1024 * 1024){
                return errorResponse(res,getErrorCode(errorName.FILETOOLARGE));
            }

            const old_path = path.join(__dirname,`../public/collection/${collection.logo?.split('/').pop()}`);
            if(collection.logo && fs.existsSync(old_path)){
                fs.unlinkSync(old_path);
            }
            collection.logo = `/public/collection/${req.file.filename}`;
        }
        collection.name =  name ?? collection.name;

        await collection.save();
        return successResponse(res,successName.UPDATED,{
            collection:collection
        },200);

    } catch (error) {
        console.log(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};

const modify = async(req,res) =>{
    try {
        const {id} = req.params;
        if(!id || isNaN(id)){
            return errorResponse(res,getErrorCode(errorName.INVALIDDETAILS));
        }
        const collection = await collections.findByPk(id);
        if(!collection){
            return errorResponse(res,getErrorCode(errorName.NOTFOUND));
        }
        collection.is_active = !collection.is_active;
        await collection.save();
        return successResponse(res,successName.COLLECTIONUPDATED,{
            collection:collection
        },200);

    } catch (error) {
        console.log(error);
        return errorResponse(res,getErrorCode(errorName.INTERNALSERVER));
    }
};

module.exports = { create,get,update,modify };