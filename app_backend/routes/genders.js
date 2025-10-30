const express = require("express");
const {get} = require("../controller/genders");
const {requireSignIn} = require("../middleware/authMiddleware");


const router = express.Router();                        
router.get("/",requireSignIn,get);
module.exports= router;