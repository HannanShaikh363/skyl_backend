const express = require("express");
const { create, get, modify, update, getForm, submit,survey_response} = require("../controller/survey");
const {requireSignIn, isAdmin } = require("../middleware/authMiddleware");
const {setUploadFolder } = require("../middleware/middleware");
const {logoUpload} = require("../helper/upload");

const router = express.Router();
router.post("/question/create", requireSignIn, isAdmin ,create);
router.post("/form/submit", requireSignIn ,submit);
router.get("/question/get", requireSignIn,isAdmin ,get);
router.get("/question/form/get", requireSignIn ,getForm);
router.patch("/question/:id/modify", requireSignIn ,modify);
router.patch("/question/update", requireSignIn, isAdmin ,update);
router.get("/response",requireSignIn,isAdmin,survey_response);
// router.post("/create", setUploadFolder('brand') ,logoUpload,requireSignIn ,create);
// router.patch("/update", requireSignIn, setUploadFolder('brand') ,logoUpload,requireSignIn ,update);

module.exports = router;