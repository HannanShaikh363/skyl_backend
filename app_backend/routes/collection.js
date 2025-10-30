const express = require("express");
const { create,get,update, modify } = require("../controller/collection");
const { requireSignIn } = require("../middleware/authMiddleware");
const { singleUpload } = require("../helper/upload");
const { setUploadFolder } = require("../middleware/middleware");

const router = express.Router();
router.post("/create", requireSignIn, setUploadFolder('collection'), singleUpload, create);
router.get('/',requireSignIn,get);
router.patch("/update",requireSignIn,setUploadFolder('collection'),singleUpload,update);
router.patch("/:id/modify",requireSignIn,modify);
module.exports = router;