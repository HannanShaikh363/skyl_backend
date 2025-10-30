const express = require("express");
const {create,update,modify,get_all} = require("../controller/fabricTypes");
const {requireSignIn} = require("../middleware/authMiddleware");

const router = express.Router();                        
router.post("/create",requireSignIn,create);
router.patch("/update",requireSignIn,update);
router.patch("/:id/modify",requireSignIn,modify);
router.get("/",requireSignIn,get_all);
module.exports= router;