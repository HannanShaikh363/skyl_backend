const express = require("express");
const { create, get, modify, update, view } = require("../controller/Products");
const { requireSignIn } = require("../middleware/authMiddleware");
const { productUpload } = require("../helper/upload");
const { setUploadFolder } = require("../middleware/middleware");

const router = express.Router();
router.post("/create", requireSignIn, setUploadFolder('product'), productUpload, create);
router.post("/update/:id", requireSignIn, setUploadFolder('product'), productUpload, update);
router.get("/", requireSignIn, get);
router.get("/:id", requireSignIn, view);
router.patch("/:id/modify", requireSignIn, modify);
module.exports = router;               