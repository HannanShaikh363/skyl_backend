const express = require("express");
const {create,list,update_status,view} = require("../controller/quotation");
const {requireSignIn} = require("../middleware/authMiddleware");
const { singleUpload,orderUpload } = require("../helper/upload");
const { setUploadFolder } = require("../middleware/middleware");

const router = express.Router();
router.post("/create",requireSignIn,create);
router.get("/",requireSignIn,list);
router.post("/update/:id",requireSignIn,update_status);
router.get("/:id",requireSignIn,view);
module.exports= router;
