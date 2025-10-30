const {users, roles,taskTypes,brandTypes} = require("../db/models");
const bcrypt = require("bcrypt");
const crypto = require('crypto');
const { createToken, verifyAccessToken, createAccessToken, generateAndSetNewOTP, formatUserResponse } = require("../helper/helper");
const path = require("path");
const { Op, literal } = require("sequelize");
const fs = require("fs");
const { v4: uuidv4 } = require('uuid');
const { errorResponse, successResponse } = require("../utils/responseHandler.js");
const { errorName, successName } = require("../utils/constants.js");
const validator = require("validator");
const getErrorCode = require("../utils/error.js");
const { sequelize } = require("../db/models/index.js");

const refreshToken = async (req, res) => {
  try {
    const { refresh_token } = req.body;
    var { accessToken, refreshToken } = await createAccessToken(refresh_token);
    return successResponse(
      res,
      successName.TOKENREFRESH,
      { access_token: accessToken, refresh_token: refreshToken },
      200
    );
  } catch (error) {
    console.error(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const signUp = async (req, res) => {

    try {

        const { name, email, address, phone, password, fcm_token } = req.body;
        
        let profile_pic = null;
        if (req.file) {
            const allowedMimeTypes = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
            if (!allowedMimeTypes.includes(req.file.mimetype)) {
                return errorResponse(res, getErrorCode(errorName.INVALIDFILETYPE));
            }
            if (req.file.size > 5 * 1024 * 1024) { 
                return errorResponse(res, getErrorCode(errorName.FILETOOLARGE));
            }
            profile_pic = `/public/user/${req.file.filename}`;
        }

        if (!name || !phone || !email || !password) {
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

        if (
            !validator.isStrongPassword(password, {
                minLength: 8,
                minLowercase: 1,
                minUppercase: 1,
                minNumbers: 1,
                minSymbols: 1
            })
        ) {
            return errorResponse(res, getErrorCode(errorName.PASSWORDTOOSHORT));
        }

        const existing = await users.findOne({ where: { [Op.or]: [{ email },{ phone } ] } });

        if (existing) return errorResponse(res, getErrorCode(errorName.ALREADYEXIST));
        
        // if(!isStrongPassword(password)){
        //     return errorResponse(res, getErrorCode(errorName.PASSWORDTOOSHORT));
        // }
        const verification_token = crypto.randomBytes(32).toString('hex');
        const role = await roles.findOne({ where: {name:'Customer' } });
        const user = await users.create({ name, email, address, phone, password, profile_pic, fcm_token, verification_token, role_id: role.id});
        generateAndSetNewOTP(user);
        const payload = { id: user.id, email: user.email };
        const tokens =  await createToken(payload);
      
        return successResponse(
            res,
            successName.REGISTER,
            { 

            
                access_token : tokens.accessToken,
                refresh_token: tokens.refreshToken,
                user: formatUserResponse(user)
            
            },
            200
        );
    } catch (error) {
        console.error(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }

};

const logIn = async (req, res) => {
    try {
        const { email, password, fcm_token } = req.body;
        const user = await users.findOne({ where: { email }, include:[{model:roles}] });

        if(!fcm_token || fcm_token == ""){
          return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
        }
        
        if (!validator.isEmail(email) ) {
          return errorResponse(res, getErrorCode(errorName.INVALIDEMAIL));
        }


        if(!user || !(await bcrypt.compare(password, user.password))){
            return errorResponse(
                res,
                getErrorCode(errorName.INVALIDCREDENTIALS)
            );
        }

        if (!user.is_active) {
            return errorResponse(res, getErrorCode(errorName.USERINACTIVE));
        }

        user.fcm_token = fcm_token;
        await user.save();

        const payload = { id: user.id, email: user.email };
        const tokens = await createToken(payload);
       
        return successResponse(
            res,
            successName.LOGIN,
            {
                access_token: tokens.accessToken,
                refresh_token: tokens.refreshToken,
                user: formatUserResponse(user)
            },
            200
        );
        
    } catch (error) {
        console.log(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};

const logOut = async (req, res) => {
    try {

      await users.update({ fcm_token: null }, { where: { id: req.user.id } });
      return successResponse(res, successName.LOGOUT, { data: {} }, 200);
        
    } catch (error) {
        console.log(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};

const forgotPassword = async (req, res) => {
    try {
        const { phone } = req.body;

        if (!validator.isMobilePhone(phone.toString(), "any", { strictMode: true })) {
            return errorResponse(res, getErrorCode(errorName.INVALIDPHONE));
        }
        const user = await users.findOne({ where: { phone } });

        if(!user){
            return errorResponse(
                res,
                getErrorCode(errorName.INVALIDPHONE)
            );
        }

        const payload = { id: user.id, email: user.email };
       
        return successResponse(
            res,
            successName.OTPSEND,
            {
                user: formatUserResponse(user)
            },
            200
        );
        
    } catch (error) {
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};

const verifyOtp = async (req, res) => {
  try {
    const { phone, code } = req.body;

    if (!phone || !code) {
      return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
    }

    if (!validator.isMobilePhone(phone.toString(), "any", { strictMode: true })) {
      return errorResponse(res, getErrorCode(errorName.INVALIDPHONE));
    }

    const user = await users.findOne({
      where: {
        phone,
        otp_code: code,
        otp_expires_at: {
          [Op.gt]: new Date() 
        }
      }
    });

    
    if (!user) {
      return errorResponse(res, getErrorCode(errorName.INVALIDOTP));
    }

    user.otp_code = null;
    user.otp_expiry = null;
    user.otp_verified = true;

    await user.save();
    
    return successResponse(
      res,
      successName.OTPVERIFIED,
      {
        user: formatUserResponse(user)
      },
      200
    );
  } catch (error) {
    console.error("OTP verify error:", error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const resendOtp = async (req, res) => {
  try {
    const { phone,email } = req.body;

    if (!phone) {
      return errorResponse(res, getErrorCode(errorName.INVALIDPHONE));
    }
    if (!email) {
    return errorResponse(res, getErrorCode(errorName.EMAILISREQUIRED));
  }
    if (!validator.isMobilePhone(phone.toString(), "any", { strictMode: true })) {
      return errorResponse(res, getErrorCode(errorName.INVALIDPHONE));
    }
    if (!validator.isEmail(email)) {
        return errorResponse(res, getErrorCode(errorName.INVALIDEMAIL));
    }
    const user = await users.findOne({ where:{ phone ,email }});
    if (!user) {
      return errorResponse(res, getErrorCode(errorName.NOTFOUND));
    }

    if (!user.is_active) {
      return errorResponse(res, getErrorCode(errorName.USERINACTIVE));
    }

    if (user.otp_expiry && new Date(user.otp_expiry) > new Date(Date.now() - 60 * 1000)) {
      return errorResponse(res, getErrorCode(errorName.TOOMANYREQUESTS));
    }

    generateAndSetNewOTP(user);

    // TODO: send the OTP via SMS or email
    // sendOtpSMS(user.phone, otpCode);

    return successResponse(
      res,
      successName.OTPSEND,
      {
        message: `OTP has been sent to ${user.phone}`,
        OTP: user.otp_code
      },
      200
    );
  } catch (error) {
    console.error("Resend OTP error:", error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const resetPassword = async (req, res) => {
  try {
    const { phone, password } = req.body;

    if (!phone || !password) {
      return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
    }

    if (!validator.isMobilePhone(phone.toString(), "any", { strictMode: true })) {
      return errorResponse(res, getErrorCode(errorName.INVALIDPHONE));
    }

    const user = await users.findOne({ where: { phone } });

    if (!user) {
      return errorResponse(res, getErrorCode(errorName.NOTFOUND));
    }

    if (!user.is_active) {
      return errorResponse(res, getErrorCode(errorName.USERINACTIVE));
    }

    // Optionally check if OTP was verified before allowing reset
    if (!user.otp_verified) {
      return errorResponse(res, getErrorCode(errorName.OTPNOTVERIFIED));
    }

    if (
        !validator.isStrongPassword(password, {
            minLength: 8,
            minLowercase: 1,
            minUppercase: 1,
            minNumbers: 1,
            minSymbols: 1
        })
    ) {
        return errorResponse(res, getErrorCode(errorName.PASSWORDTOOSHORT));
    }
    
    const isSamePassword = await bcrypt.compare(password, user.password);
    if (isSamePassword) {
      return errorResponse(res, getErrorCode(errorName.PASSWORDNOTSAME));
    }

    // if(!isStrongPassword(password)){
    //     return errorResponse(res, getErrorCode(errorName.PASSWORDTOOSHORT));
    // }
    user.password = password;
    // user.otp_verified = false;
    await user.save();

    return successResponse(
      res,
      successName.PASSWORDCHNAGED,
      { message: "Password has been successfully updated." },
      200
    );

  } catch (error) {
    console.error(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const modifyUser = async (req, res) => {
  try {


    const { id } = req.body;
    if (id == null) {
        return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
    }
    user = await users.findByPk(id);

    if (!user) {
      return errorResponse(res, getErrorCode(errorName.USERNOTFOUND));
    }

    user.is_active = !user.is_active;

    await user.save();

    return successResponse(
      res,
      successName.UPDATEUSER,
      {
         user: formatUserResponse(user)
      },
      200
    );
  } catch (error) {

    console.error(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const deleteAccount = async (req, res) => {
  try {

    const loggedInUser = req.user;
    const  id = loggedInUser.id;
    user = await users.findByPk(id);
    if (!user) {
      return errorResponse(res, getErrorCode(errorName.USERNOTFOUND));
    }
    user.is_active = !user.is_active;
    await user.save();

    return successResponse(
      res,
      successName.UPDATEUSER,
      {
         user: formatUserResponse(user)
      },
      200
    );
  } catch (error) {

    console.error(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const updateProfile = async (req, res) => {
  try {

    const { name, address } = req.body;
    const profile = req.file;
    const id = req.user?.id;

    const user = await users.findByPk(id);
    if (!user) {
      return errorResponse(res, getErrorCode(errorName.NOTFOUND));
    }

    if (!validator.isLength(name.trim(), { min: 3, max: 50 }) || !/^[a-zA-Z\s]+$/.test(name.trim())) {
        return errorResponse(res, getErrorCode(errorName.INVALIDNAME));
    }

    if (profile) {
        const allowedMimeTypes = ["image/jpeg", "image/png", "image/jpg", "image/webp"];
        if (!allowedMimeTypes.includes(profile.mimetype)) {
            return errorResponse(res, getErrorCode(errorName.INVALIDFILETYPE));
        }
        if (profile.size > 2 * 1024 * 1024) { 
            return errorResponse(res, getErrorCode(errorName.FILETOOLARGE));
        }
        const oldPath = path.join(__dirname, `../public/user/${user.profile_pic?.split('/').pop()}`);
        if (user.profile_pic && fs.existsSync(oldPath)) {
          fs.unlinkSync(oldPath);
        }
        user.profile_pic = `/public/user/${profile.filename}`;
    }

    user.name = name ?? user.name;
    user.address = address ?? user.address;

    await user.save();

    return successResponse(res, successName.UPDATED, { user: formatUserResponse(user) }, 200);
  } catch (error) {
    console.error("Profile Update Error:", error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const changePassword = async (req, res) => {
  try {
    const {current_password, new_password } = req.body;

    if (!current_password || !new_password) {
      return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
    }

    const user = await users.findOne({ where: { id: req.user.id } });

    if (!user) {
      return errorResponse(res, getErrorCode(errorName.NOTFOUND));
    }

    const isSamePassword = await bcrypt.compare(current_password, user.password);
    if (!isSamePassword) {
      return errorResponse(res, getErrorCode(errorName.INVALIDCURRENTPASSWORD));
    }

    if(current_password == new_password){
      return errorResponse(res, getErrorCode(errorName.PASSWORDNOTSAME));
    }

    if (
        !validator.isStrongPassword(new_password, {
            minLength: 8,
            minLowercase: 1,
            minUppercase: 1,
            minNumbers: 1,
            minSymbols: 1
        })
    ) {
        return errorResponse(res, getErrorCode(errorName.PASSWORDTOOSHORT));
    }
    
    user.password = new_password;

    await user.save();

    return successResponse(
      res,
      successName.PASSWORDCHNAGED,
      { message: "Password has been successfully updated." },
      200
    );

  } catch (error) {
    console.error(error);
    return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
  }
};

const loginGuest = async (req, res) => {
 try {
       
        const guestUser = await users.create({
            name: `Guest_${uuidv4().slice(0, 5)}`,
            email: `${uuidv4()}@guest.com`,
            phone: `000000${Math.floor(Math.random() * 1000)}`,
            password: 'guest_' + uuidv4(),
            fcm_token:uuidv4(),
            is_guest: true
        });

        const payload = { id: guestUser.id, email: guestUser.email };
        const tokens = await createToken(payload);

        return successResponse(
            res,
            successName.LOGIN,
            {
                access_token: tokens.accessToken,
                refresh_token: tokens.refreshToken,
                user: formatUserResponse(guestUser)
            },
            200
        );

    } catch (err) {
        res.status(500).json({ status: 'error', message: err.message });
    }
};

const lov = async (req,res)=> {
  try {
    const task_types = await taskTypes.findAll();
    const brand_types = await brandTypes.findAll();

    const data = {
      'task_status':[
         { key: "To Do", label: "To Do" },
        { key: "In Progress", label: "In Progress" },
        { key: "Completed", label: "Completed" },
      ],
      task_types:task_types,
      brand_types:brand_types,
      'order_type':['Bulk Order','Sample Order'],
      'cancel_reason':['Change of mind','Price Too High',"Other"]

    };
    return successResponse(res,successName.SUCCESS,data,200);
  } catch (error) {
    console.log(error);
    return errorResponse(res,getErrorCode(errorName.INTERNALSERVER));
  }
};



module.exports = {
    refreshToken,
    signUp,
    logIn,
    forgotPassword,
    verifyOtp,
    resendOtp,
    resetPassword,
    modifyUser,
    updateProfile,
    logOut,
    changePassword,
    deleteAccount,
    loginGuest,
    lov
};