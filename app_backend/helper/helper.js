const moment = require('moment');
const {users,orderTrackings,walletTransactions,transactions } = require("../db/models");
const { successResponse, errorResponse, getErrorCode } = require("../utils/responseHandler");
const { successName, errorName } = require("../utils/constants");

const { generateToken,  decodeAccessToken, decodeRefreshToken} = require('./jwt/jwtHelper')

const createToken = async (payload) => {
  if (payload) {
    const data = await generateToken(payload);
    return data
  }
}

const verifyAccessToken = async (accesToken) => {
  if (accesToken) {
    const data = await decodeAccessToken(accesToken);
    return data;
  }
}

const createAccessToken = async (refreshToken) => {
  if (refreshToken) {
    const decoded = await decodeRefreshToken(refreshToken);

    if (!decoded.id) {
      return { error: "Invalid token" };
    }
    const checkUser = await users.findByPk(decoded.id, {
      attributes: ['id', 'email', 'phone'],
      raw: true
    });
    if (!checkUser) {
      return { error: "User not found" };
    }
    const data = await generateToken({
      id: checkUser.id,
      email: checkUser.email,
      phone_number: checkUser.phone_number
    });
    return data
  }
}

const generateAndSetNewOTP = async (user) => {
  const otp = Math.floor(100000 + Math.random() * 900000).toString(); // 6-digit OTP
  const otpExpiry = moment().add(10, 'minutes').toDate();

  await user.update({
    otp_code: otp,
    otp_expires_at: otpExpiry
  });

  console.log(`New OTP for ${user.email}: ${otp}`);

  return {
    otp,
    otp_expires_at: otpExpiry,
    user
  };
}

const formatUserResponse = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  address: user.address,
  profile_pic: user.profile_pic,
  fcm_token: user.fcm_token,
  role: user.role?.name,
  email_verified: !!user.email_verified_at,
  is_notification_enabled: user.is_notification,
  created_at: user.createdAt,
  otp_code:user.otp_code,
  is_guest:user.is_guest,
  otp_verified:user.otp_verified
});

function stripCamelCase(obj) {
  if (Array.isArray(obj)) {
    return obj.map(stripCamelCase);
  } else if (obj !== null && typeof obj === 'object') {
    const result = {};
    for (const key in obj) {
      if (!/[A-Z]/.test(key)) {
        result[key] = stripCamelCase(obj[key]);
      }
    }
    return result;
  }
  return obj;
}

const ORDER_STATUSES = [
 "order created",
      "under review",
      "in production",
      "pending",
      "shipped",
      "completed",
];
/**
 * Generic function to get full tracking list for an order (completed + pending)
 * @param {Object} res - Express response object
 * @param {Number} orderId - order ID
 * @param {Boolean} includeCancelled - show "cancelled" only if it exists
 * @returns {Object} success response with all statuses
 */
const getOrderTrackingData = async (res, orderId, includeCancelled = true) => {
  try {
    const trackings = await orderTrackings.findAll({
      where: { order_id: orderId },
      order: [["created_at", "ASC"]],
    });

    // 🟢 Protect against nulls
    const validTrackings = (trackings || []).filter(t => t && t.status);

    const completedStatuses = validTrackings.map(t => t.status.toLowerCase());
    const includeCancel = includeCancelled && completedStatuses.includes("cancelled");

    const statusesToShow = ORDER_STATUSES.filter(
      status => status !== "cancelled" ? true : includeCancel
    );

    const result = statusesToShow.map(status => {
      const matched = validTrackings.find(
        t => t.status.toLowerCase() === status
      );
      return {
        status,
        checked: !!matched,
        created_at: matched ? matched.createdAt : null,
      };
    });

    // 🟢 Support both direct and data-return usage
    if (res) return successResponse(res, successName.SUCCESS, result, 200);
    else return { success: true, data: result };
  } catch (error) {
    console.error("getOrderTrackingData Error:", error);
    if (res) return errorResponse(res, getErrorCode(errorName.INTERNALSERVER));
    else return { success: false, error: getErrorCode(errorName.INTERNALSERVER) };
  }
};
/**
 * Store a wallet transaction (for wallet payments, refunds, etc.)
 * @param {Object} params
 * @param {number} params.user_id - ID of the user
 * @param {number} [params.debit=0] - Amount deducted
 * @param {number} [params.credit=0] - Amount added
 * @param {number} params.balance - Remaining wallet balance
 * @param {string} params.transaction_type - e.g. 'order_payment', 'refund'
 * @param {string|null} [params.reference=null] - Reference text (e.g. ORDER-123)
 */
const storeWalletTransaction = async ({
  user_id,
  debit = 0,
  credit = 0,
  balance,
  payment_type,
  transaction_type,
  reference = null,
}) => {
  try {
    await walletTransactions.create({
      user_id,
      debit,
      credit,
      balance,
      payment_type,
      transaction_type,
      reference,
    });
  } catch (err) {
    console.error("Error storing wallet transaction:", err);
  }
};

/**
 * Store a generic transaction (for all payment platforms like card, wallet, etc.)
 * @param {Object} params
 * @param {number} params.order_id - ID of the order
 * @param {string} params.transaction_type - e.g. 'order_payment', 'refund'
 * @param {string|null} [params.transaction_ref=null] - Reference number (from Tamara or wallet)
 * @param {number} params.amount - Transaction amount
 * @param {string} params.platform - 'wallet' or 'card'
 */
const storeTransaction = async ({
  order_id,
  transaction_type,
  transaction_ref = null,
  amount,
  platform,
}) => {
  try {
    await transactions.create({
      order_id,
      transaction_type,
      transaction_ref,
      amount,
      platform,
    });
  } catch (err) {
    console.error("Error storing transaction:", err);
  }
};
const deleteFile = (relativePath) => {
  // Prevent duplicate 'public' if absolute path is passed
  const cleanedPath = relativePath.replace(/^[/\\]?public[/\\]?/, "");
  const actualPath = cleanedPath.replace(/\\/g, "/");
  const fullPath = path.join(__dirname, "..", "..", "public", actualPath);
  try {
    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
      console.log(`Deleted file: ${fullPath}`);
    } else {
      console.warn(`File not found: ${fullPath}`);
    }
  } catch (error) {
    console.error("Error deleting file:", error);
  }
};
const deleteUploadedImageIfExists = (req, folderName) => {
  const deleteIfExists = (filename) => {
    if (filename) {
      const imagePath = path.join(folderName, filename);
      deleteFile(imagePath);
    }
  };
  // Handle single image upload
  if (req.file && req.file.filename) {
    deleteIfExists(req.file.filename);
  }
  // Handle multiple image uploads
  if (req.files) {
    Object.keys(req.files).forEach((field) => {
      if (field === "media") {
        req.files[field].forEach((file) => {
          const imagePath = path.join(folderName, file.filename);
          deleteFile(imagePath);
        });
      } else {
        req.files[field].forEach((file) => {
          const subFolder =
            field === "featured_image" ? "featuredImage" : "galleryImage";
          const imagePath = path.join(folderName, subFolder, file.filename); // example: "products/featuredImage/img.jpg"
          deleteFile(imagePath);
        });
      }
    });
  }
};
const createFilter = async (payload) => {
  try {
    var where = {};
    for (const [key, value] of Object.entries(payload)) {
      if (value !== null && value !== undefined) {
        where[key] = value;
      }
    }
    // Handle Sequelize operators separately
    for (const key of Object.getOwnPropertySymbols(payload)) {
      if (payload[key] != null) {
        where[key] = payload[key]; // Preserve Symbols like Op.or
      }
    }
    return where;
    // return Object.keys(where).length ? where : null;
  } catch (error) {
    console.log("Error in create filter", error);
    throw "Error in create filter";
  }
};

module.exports = {
    createToken,
    verifyAccessToken,
    createAccessToken,
    generateAndSetNewOTP,
    formatUserResponse,
    stripCamelCase,
    getOrderTrackingData,
    storeWalletTransaction,
    storeTransaction,
    deleteUploadedImageIfExists,
    deleteFile,
    createFilter

};

