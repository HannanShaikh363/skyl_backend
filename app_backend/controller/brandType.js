const {brandTypes} = require("../db/models");
const { Op, fn, col, where, literal } = require("sequelize");
const { errorResponse, successResponse } = require("../utils/responseHandler.js");
const { errorName, successName } = require("../utils/constants.js");
const getErrorCode = require("../utils/error.js");
const validator = require("validator");


const create = async (req, res) => {

    try {
        console.log(req.body);
        const { name } = req.body;

        if (!name ) {
            return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
        }

        if (!validator.isLength(name.trim(), { min: 3, max: 50 }) || !/^[a-zA-Z'\s]+$/.test(name.trim())) {
            return errorResponse(res, getErrorCode(errorName.INVALIDNAME));
        }

        const existing = await brandTypes.findOne({
            where: where(
                fn('LOWER', col('name')),
                name.toLowerCase()
            )
        });

        if (existing) return errorResponse(res, getErrorCode(errorName.BRANDTYPEALREADYEXIST));
        
        const brandType = await brandTypes.create({ name});
      
        return successResponse(
            res,
            successName.BRANDTYPECREATED,
            {
                brandType: brandType
            },
            200
        );
    } catch (error) {
        console.error(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }

};

const update = async (req, res) => {

    try {

        const { id, name } = req.body;

        if (!id || isNaN(id) || !name ) {
            return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
        }

        if (!validator.isLength(name.trim(), { min: 3, max: 50 }) || !/^[a-zA-Z'\s]+$/.test(name.trim())) {
            return errorResponse(res, getErrorCode(errorName.INVALIDNAME));
        }

        const brandType = await brandTypes.findByPk(id);
        if (!brandType) {
            return errorResponse(res, getErrorCode(errorName.NOTFOUND));
        }

        brandType.name = name ?? brandType.name;
        await brandType.save();
      
        return successResponse(
            res,
            successName.BRANDTYPEUPDATED,
            {
                brandType: brandType
            },
            200
        );
    } catch (error) {
        console.error(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }

};

const modify = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || isNaN(id)) {
        return errorResponse(res, getErrorCode(errorName.INVALIDDETAILS));
    }

    const brandType = await brandTypes.findByPk(id);

    if (!brandType) {
       return errorResponse(res, getErrorCode(errorName.NOTFOUND));
    }

    brandType.is_active = !brandType.is_active;
    await brandType.save();

    return successResponse(
      res,
      successName.BRANDTYPEUPDATED,
      {
         brandType: brandType
      },
      200
    );
  } catch (error) {

    return errorResponse(res, {
      message: "Something went wrong while updating the user.",
    });
  }
};

const get = async (req, res) => {
    try {
        const search = req.query.search ? req.query.search.trim() : '';
        const whereCondition = {};

        if (search) {
            whereCondition.name = where(
                fn('LOWER', col('name')),
                {
                    [Op.like]: `%${search.toLowerCase()}%`
                }
            );
        }

        const { rows: brandType, count } = await brandTypes.findAndCountAll({
            where: whereCondition,
            order: [['id', 'DESC']]
        });

        return successResponse(res,successName.SUCCESS,brandType);
    } catch (error) {
        console.error(error);
        return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    }
};

// const updateProfile = async (req, res) => {
//   try {

//     const { name, address } = req.body;
//     const profile = req.file;
//     const id = req.user?.id;

//     const user = await users.findByPk(id);
//     if (!user) {
//       return errorResponse(res, getErrorCode(errorName.NOTFOUND));
//     }

//     if (profile) {
//       const oldPath = path.join(__dirname, `../public/user/${user.profile_pic?.split('/').pop()}`);
//       if (user.profile_pic && fs.existsSync(oldPath)) {
//         fs.unlinkSync(oldPath);
//       }
//       user.profile_pic = `/public/user/${profile.filename}`;
//     }

//     user.name = name ?? user.name;
//     user.address = address ?? user.address;

//     await user.save();

//     return successResponse(res, successName.UPDATED, { user }, 200);
//   } catch (error) {
//     console.error("Profile Update Error:", error);
//     return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
//   }
// };


module.exports = {
    create,
    update,
    modify,
    get
};