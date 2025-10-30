const {goals} = require("../db/models");
const { Op, fn, col, where, literal, json } = require("sequelize");
const { errorResponse, successResponse } = require("../utils/responseHandler.js");
const { errorName, successName } = require("../utils/constants.js");
const getErrorCode = require("../utils/error.js");
const validator = require("validator");



const create = async(req,res) => {
    try {
        const loggedInUser = req.user;
        const user_id = loggedInUser.id;
       const {goal} = req.body;
       if(!goal){
        return errorResponse(res,getErrorCode(errorName.INVALIDDETAILS));
       }
       const user_goal = await goals.create({goal,user_id});
       return successResponse(res,successName.CREATED,{
        goal:goals
       },200);
    } catch (error) {
        console.log(error);
        return errorResponse(res,getErrorCode(errorName.INTERNALSERVER));
    }
};

const get = async(req,res)=> {
    try {
        const search = req.query.search ? req.query.search.trim():'';
        const page =  parseInt(req.query.page) ||1;
        const limit = parseInt(req.query.limit);
        const offset = (page - 1) * limit;
        const loggedInUser = req.user;
        const user_id = loggedInUser.id;
        
        const whereCondition = {
        user_id,
        createdAt: {
            [Op.gte]: new Date(new Date().getFullYear(), new Date().getMonth(), 1), // 1st day of current month
            [Op.lte]: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0, 23, 59, 59) // last day of current month
            }
        };
        if(search){
            const columns = ["goal"];
            whereCondition[Op.or] = columns.map(colName => 
                where(fn('LOWER', col(colName)), { [Op.like]: `%${search.toLowerCase()}%` })
            );

        }
        const {rows: goal,count} = await goals.findAndCountAll({
            where: whereCondition,
            limit,
            offset,
            order:[['id','desc']]
        });
           return res.status(200).json({
                data:goal,
                pagination:{
                    total :count,
                    page,
                    limit,
                    totalPages:Math.ceil(count/limit)
                }
            });
       
    } catch (error) {
        console.log(error);
        return errorResponse(res,getErrorCode(errorName.INTERNALSERVER));
    }  
};

module.exports = {create,get};