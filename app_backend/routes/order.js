const express = require("express");
const {create,list,update,view,cancel,payment_status,request_video,update_status,schedule_call,schedule_calls,order_track,upload_video,feedback} = require("../controller/Order");
const {requireSignIn} = require("../middleware/authMiddleware");
const { singleUpload,orderUpload,videoUpload } = require("../helper/upload");
const { setUploadFolder } = require("../middleware/middleware");

const router = express.Router();
router.post("/create",requireSignIn,setUploadFolder('order'),orderUpload,create);
router.post("/:id/update",requireSignIn,setUploadFolder('order'),orderUpload,update)
router.get("/:id/view",requireSignIn,view);
router.post("/:id/cancel",requireSignIn,cancel);
router.post("/:id/payment",requireSignIn,payment_status);
router.get("/",requireSignIn,list);
router.patch("/:id/request_video", requireSignIn, request_video);
router.post("/:id/upload_video", requireSignIn,setUploadFolder('order'),videoUpload,upload_video);
router.post("/:id/feedback",requireSignIn,feedback);
router.post("/:id/status",requireSignIn,update_status);
router.post("/schedule_call",requireSignIn,schedule_call);
router.get("/schedule_calls",requireSignIn,schedule_calls);
router.get("/:id/track",requireSignIn,order_track);

module.exports= router;