const express = require("express");
const {create,get,update}= require("../controller/task");
const { requireSignIn } = require("../middleware/authMiddleware");

const router = express.Router();
router.get("/",requireSignIn,get);
router.post("/create",requireSignIn,create);
router.patch("/update",requireSignIn,update);
module.exports=router;