const express = require("express");
const {
  getAllChats,
  sendMessage,
  getAllMessages,
  getOrCreateChat
} = require("../controller/chatWithAdminController");
const { requireSignIn } = require("../middleware/authMiddleware");


const router = express.Router();

//create chat
router.post("/send-message-admin",requireSignIn,sendMessage);

//get all chats
router.get("/get-all-chats-admin", requireSignIn, getAllChats);

//post or create chat
router.post("/create-chat-admin", requireSignIn, getOrCreateChat)

//get all message
router.get("/get-all-message-admin/:id", requireSignIn, getAllMessages);

module.exports = router;
