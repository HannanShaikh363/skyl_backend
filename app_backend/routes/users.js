const express = require("express");
const { getUsers, createUser, getFactoryUsers,updateuser,wallet_transactions,wallet_amount } = require("../controller/users");
const { requireSignIn } = require("../middleware/authMiddleware");
const { setUploadFolder } = require("../middleware/middleware");
const { profilePicUpload } = require("../helper/upload");

const router = express.Router();
router.get("/", requireSignIn, getUsers);
router.get("/wallet-transactions", requireSignIn, wallet_transactions);
router.get("/wallet_amount",requireSignIn,wallet_amount);
router.get("/factory-users/:factory_id", requireSignIn, getFactoryUsers);
router.post("/create", requireSignIn, setUploadFolder('user'), profilePicUpload, createUser);
router.post("/update/:id",requireSignIn,setUploadFolder('user') ,profilePicUpload,updateuser);
// router.delete("/delete", requireSignIn,deleteUser);

module.exports = router;