const JWT = require("jsonwebtoken");
const { users, roles} = require("../db/models");
const { errorResponse } = require("../utils/responseHandler");
const { errorName } = require("../utils/constants");
const getErrorCode = require("../utils/error");

// REQUIRED SIGNIN
const requireSignIn = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return errorResponse(res, getErrorCode(errorName.TOKENREQUIRED));
    }

    const token = authHeader.split(" ")[1];

    const decoded = JWT.verify(token, process.env.JWT_SECRET);
    if (!decoded?.id) {
      return errorResponse(res, getErrorCode(errorName.UNAUTHORIZED));
    }

    const user = await users.findByPk(decoded.id, {
      attributes: { exclude: ["password"] },
      include:[{model:roles}]
    });

    if (!user) {
      return errorResponse(res, getErrorCode(errorName.UNAUTHORIZED));
    }

    if (!user.fcm_token) {
      return errorResponse(res, getErrorCode(errorName.UNAUTHORIZED));
    }

    if (!user.is_active) {
      return errorResponse(res, getErrorCode(errorName.USERINACTIVE));
    }

    req.user = {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role
      // Add role/permissions here if needed
    };

    next();
  } catch (error) {
    console.error("Token validation failed:", error?.message);


    if (error.name === "TokenExpiredError") {
      return errorResponse(res, getErrorCode(errorName.INVALIDTOKEN));
    }

    return errorResponse(res, getErrorCode(errorName.UNAUTHORIZED));
  }
};


const isAdmin = async (req, res, next) => {
  try {
    
    if (!req.user || !req.user.id) {
      return errorResponse(res, getErrorCode(errorName.UNAUTHORIZED));
    }
    if (req.user.role?.name !== "Admin") {
      return errorResponse(res, getErrorCode(errorName.UNAUTHORIZED));
    }
    next();
  } catch (error) {
    console.log(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const isCustomer = async (req, res, next) => {
  try {
    if (!req.user || !req.user.id) {
      return errorResponse(res, getErrorCode(errorName.UNAUTHORIZED));
    }
    if (req.user.role?.name !== "Customer") {
      return errorResponse(res, getErrorCode(errorName.UNAUTHORIZED));
    }
    next();
  } catch (error) {
    console.log(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const isServiceProvider = async (req, res, next) => {
  try {
    if (!req.user || !req.user.id) {
      return errorResponse(res, getErrorCode(errorName.UNAUTHORIZED));
    }
    if (req.user.role?.name !== "Service Provider") {
      return errorResponse(res, getErrorCode(errorName.UNAUTHORIZED));
    }
    next();
  } catch (error) {
    console.log(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const isManufacturer = async (req, res, next) => {
  try {
    if (!req.user || !req.user.id) {
      return errorResponse(res, getErrorCode(errorName.UNAUTHORIZED));
    }
    if (req.user.role?.name !== "Manufacturer") {
      return errorResponse(res, getErrorCode(errorName.UNAUTHORIZED));
    }
    next();
  } catch (error) {
    console.log(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

// middlewares/setUploadFolder.js
const setUploadFolder = (folderName) => (req, res, next) => {
  req.folder = folderName;
  next();
};


module.exports = {
  requireSignIn,
  setUploadFolder,
  isAdmin,
  isCustomer,
  isServiceProvider,
  isManufacturer
};