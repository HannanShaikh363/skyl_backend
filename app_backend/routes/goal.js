const express = require("express");
const { create,get } = require("../controller/goal");
const { requireSignIn } = require("../middleware/authMiddleware");

const router = express.Router();
router.get("/",requireSignIn,get);
router.post("/create", requireSignIn, create);
module.exports = router;
