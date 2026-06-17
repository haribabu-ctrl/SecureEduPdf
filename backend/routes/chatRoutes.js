const express = require("express");
const protect = require("../middleware/authMiddleware");
const {
  sendMessage,
  getChatHistory,
  clearChatHistory,
} = require("../controllers/chatController");

const router = express.Router();

// User: Send message to chatbot
router.post("/chat/send", protect, sendMessage);

// User: Get chat history
router.get("/chat/history", protect, getChatHistory);

// User: Clear chat history
router.delete("/chat/history", protect, clearChatHistory);

module.exports = router;
