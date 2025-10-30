const express = require("express");
const {
  getAllChats,
  sendMessage,
  getAllMessages,
  getOrCreateChat,
  listSupports,
  assignUser
} = require("../controller/chatWithFactoryController");
const { requireSignIn } = require("../middleware/authMiddleware");


const router = express.Router();

//create chat
router.post("/send-message", requireSignIn, sendMessage);

//get all chats
router.get("/get-all-chats", requireSignIn, getAllChats);

//post or create chat
router.post("/create-chat", requireSignIn, getOrCreateChat)

//get all message
router.get("/get-all-message/:id", requireSignIn, getAllMessages);

router.post("/get-support-users",requireSignIn,listSupports);
router.patch("/assignuser",requireSignIn,assignUser);


module.exports = router;
