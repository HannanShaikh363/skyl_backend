const express = require("express");
const {create,get,update,modify,collection,findManufacturer,portfolio,get_factory_data} = require("../controller/factory");
const {requireSignIn} = require("../middleware/authMiddleware");


const router = express.Router();
router.post("/create", requireSignIn, create);
router.get("/",requireSignIn,get);
router.patch("/update",requireSignIn,update);
router.get("/:id/collections",requireSignIn,collection);
router.patch("/:id/modify",requireSignIn,modify);
router.post("/find-manufacturer",requireSignIn,findManufacturer);
router.get("/portfolio/:id",requireSignIn,portfolio);
router.get("/data/:id",requireSignIn,get_factory_data);
module.exports =router;