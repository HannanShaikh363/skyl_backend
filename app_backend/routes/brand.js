const express = require("express");
const { create, update, modify, get,get_all } = require("../controller/brand");
const {requireSignIn } = require("../middleware/authMiddleware");
const {setUploadFolder } = require("../middleware/middleware");
const {logoUpload} = require("../helper/upload");

const router = express.Router();
router.get("/", requireSignIn ,get);
router.get("/all",requireSignIn,get_all);
router.post("/create", setUploadFolder('brand') ,logoUpload,requireSignIn ,create);
router.patch("/update", requireSignIn, setUploadFolder('brand') ,logoUpload,requireSignIn ,update);
router.patch("/:id/modify", requireSignIn ,modify);
module.exports = router;