const {taskTypes} = require("../db/models");
const { Op, fn, col, where, literal, json } = require("sequelize");
const { errorResponse,successResponse } =  require("../utils/responseHandler.js");
const { errorName, successName } = require("../utils/constants.js");
const getErrorCode = require("../utils/error.js");
const validator = require('validator');

const create = async (req, res) => {
    try {
        console.log(req.body);
        const {name} =  req.body;
        if(!name){
            return errorResponse(res,getErrorCode(errorName.INVALIDDETAILS));
        }
        if(!validator.isLength(name.trim(),{min:3,max:50}) || !/^[a-zA-Z\s]+$/.test(name.trim())) {
            return errorResponse(res,getErrorCode(errorName.INVALIDNAME));
        }
        const existing = await taskTypes.findOne({
            where : where(
                fn('LOWER',col('name')),
                name.toLowerCase()
            )
        });
        if(existing) return errorResponse(res,getErrorCode(errorName.TASKTYPEALREADYEXIST));
        const taskType = await taskTypes.create({name});
            return successResponse(res,successName.TASKTYPECREATED,{
                taskType :taskType
            },
            200
        );
    } catch (error) {
        console.log(error);
        return errorResponse(res,getErrorCode(errorName.INTERNALSERVER));
    }
};

const update =async (req,res) => {
    try {
        
        const {id,name} =  req.body;
       if (!id || isNaN(id) || !name) {
            return errorResponse(res,getErrorCode(errorName.INVALIDDETAILS));
        }
        if (!validator.isLength(name.trim(), { min: 3, max: 50 }) || !/^[a-zA-Z\s]+$/.test(name.trim())) {
            return errorResponse(res, getErrorCode(errorName.INVALIDNAME));
        }
        const taskType = await taskTypes.findByPk(id);
        if(!taskType){
            return errorResponse(res,getErrorCode(errorName.NOTFOUND));
        }
        const existing = await taskTypes.findOne({
            where: {
                name: name,
                id: { [Op.ne]: id }  // not the current record
            }
        });

        if (existing) {
            return errorResponse(res, getErrorCode(errorName.TASKTYPEALREADYEXIST)); // define ALREADYEXIST in your constants
        }
        taskType.name = name ?? taskTypes.name;
        await taskType.save();

        return successResponse(res,successName.TASKTYPEUPDATED,{
            taskType:taskTypes
        });
       
    } catch (error) {
        console.log(error);
        return errorResponse(res,getErrorCode(errorName.INTERNALSERVER));
    }
};

const modify = async (req,res) => {
    try {
        const {id} =  req.params;
        if(!id || isNaN(id)){
            return errorResponse(res,getErrorCode(errorName.INVALIDDETAILS));
        }
        const taskType =  await taskTypes.findByPk(id);
        if(!taskType){
            return errorResponse(res.getErrorCode(errorName.NOTFOUND));
        }

        taskType.is_active = !taskType.is_active;
        await taskType.save();
        return successResponse(res,successName.TASKTYPEUPDATED,
            {
                taskType:taskType
            },
            200
        );
    } catch (error) {
         console.log(error);
        return errorResponse(res,getErrorCode(errorName.INTERNALSERVER));
    }
};

const get = async(req,res)=> {
    try {
        const search = req.query.search ?  req.query.search.trim() : '';
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit);
        const offset = (page - 1) * limit;
        const whereCondition = {};
        
        if(search){
            whereCondition.name = where(
                fn('LOWER',col('name')),
                {
                    [Op.like]: `%${search.toLowerCase()}%`
                }
            );
        }
        const {rows: taskType ,count} = await taskTypes.findAndCountAll({
            where: whereCondition,
            limit,
            offset,
            order : [['id','desc']]
        });

        return res.status(200).json({
            data : taskType,
            pagination : {
                total :count,
                page,
                limit,
                totalPages : Math.ceil(count/limit)
            }
        });
    } catch (error) {
        console.log(error);
        return errorResponse(res,getErrorCode(errorName.INTERNALSERVER));
    }
};
module.exports ={
create,update,modify,get
};
