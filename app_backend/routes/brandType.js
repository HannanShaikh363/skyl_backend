const express = require("express");
const { create, update, modify, get } = require("../controller/brandType");
const {requireSignIn } = require("../middleware/authMiddleware");

const router = express.Router();
router.get("/", requireSignIn ,get);
router.post("/create", requireSignIn ,create);
router.patch("/update", requireSignIn ,update);
router.patch("/:id/modify", requireSignIn ,modify);
module.exports = router;