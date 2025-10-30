const { users} = require("../db/models");

const checkUserIsActive = async (req, res, next) => {
  const { email, phone } = req.body;

  if (!email && !phone) {
    return res.status(400).json({
      success: false,
      message: "Email or phone is required.",
    });
  }

  const where = email ? { email } : { phone };
  const user = await users.findOne({ where });

  if (!user) {
    return res.status(404).json({
      success: false,
      message: "User not found.",
    });
  }

  if (!user.is_active) {
    return res.status(403).json({
      success: false,
      message: "Account is inactive. Please contact support.",
    });
  }

  // Attach user to request object for use in next handler
  req.user = user;

  next();
};

module.exports = checkUserIsActive;