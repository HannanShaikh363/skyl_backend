const {genders} = require("../db/models");
const { successResponse, errorResponse } = require("../utils/responseHandler.js");
const { errorName, successName } = require("../utils/constants.js");
const getErrorCode = require("../utils/error.js");

const get = async(req,res)=>{
    try {
        const allGenders  = await genders.findAll({});
    return successResponse(res,successName.SUCCESS,allGenders);
    } catch (error) {
        return errorResponse(res,getErrorCode(errorName.INTERNALSERVER));
    }
    
};

module.exports={get};