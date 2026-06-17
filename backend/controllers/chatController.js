const ChatSession = require("../models/ChatSession");
const User = require("../models/User");
const Material = require("../models/Material");
const Admin = require("../models/Admin");
const fs = require("fs");
const path = require("path");

/**
 * User: Send message to AI chatbot
 */
exports.sendMessage = async (req, res) => {
  try {
    const userId = req.user.id;
    const { message, sessionId } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ message: "Message is required" });
    }

    // Verify user has verified payment
    const user = await User.findById(userId);
    if (!user || user.paymentStatus !== "verified") {
      return res.status(403).json({
        message: "Access denied. Please complete payment to use the chatbot.",
      });
    }

    // Get the material for context
    const material = await Material.findById(user.purchasedMaterial);
    if (!material) {
      return res.status(404).json({ message: "Material not found" });
    }

    // Try to get AI response from AI service
    let answer;
    try {
      const aiServiceUrl =
        process.env.AI_SERVICE_URL || "http://localhost:3001";
      const aiResponse = await fetch(`${aiServiceUrl}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: message.trim(),
          materialId: material._id,
          pdfUrl: material.pdfUrl,
        }),
      });

      if (aiResponse.ok) {
        const aiData = await aiResponse.json();
        answer = aiData.response;
      } else {
        // Fallback response if AI service is unavailable
        answer = generateFallbackResponse(message, material);
      }
    } catch (aiError) {
      // AI service not available, use fallback
      answer = generateFallbackResponse(message, material);
    }

    // Save or update chat session
    let session;
    if (sessionId) {
      session = await ChatSession.findById(sessionId);
    }

    if (!session) {
      session = await ChatSession.create({
        user: userId,
        messages: [{ question: message.trim(), answer }],
      });
    } else {
      session.messages.push({ question: message.trim(), answer });
      await session.save();
    }

    res.json({
      response: answer,
      sessionId: session._id,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * User: Get chat history
 */
exports.getChatHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    const sessions = await ChatSession.find({ user: userId }).sort({
      createdAt: -1,
    });

    res.json({ sessions });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * User: Clear chat history
 */
exports.clearChatHistory = async (req, res) => {
  try {
    const userId = req.user.id;
    await ChatSession.deleteMany({ user: userId });
    res.json({ message: "Chat history cleared" });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
};

/**
 * Fallback response generator when AI service is unavailable
 */
function generateFallbackResponse(message, material) {
  const lowerMsg = message.toLowerCase();

  if (lowerMsg.includes("price") || lowerMsg.includes("cost")) {
    return `The material "${material.title}" is priced at ₹${material.price}. You have already completed the payment and have full access.`;
  }

  if (lowerMsg.includes("summary") || lowerMsg.includes("about")) {
    return `"${material.title}" - ${material.description || "This is a comprehensive educational material covering important topics. Please refer to the PDF for detailed content."}`;
  }

  if (lowerMsg.includes("hello") || lowerMsg.includes("hi") || lowerMsg.includes("hey")) {
    return `Hello! I'm your AI study assistant. I can help you understand the content in "${material.title}". Feel free to ask me questions about any topic, concept, or section from the material.`;
  }

  if (lowerMsg.includes("help")) {
    return "I can help you with:\n• Explaining concepts from the material\n• Summarizing sections\n• Answering specific questions\n• Providing examples\n\nJust ask me anything about the educational content!";
  }

  return `Thank you for your question about "${material.title}". The AI assistant is currently running in offline mode. Please try again later when the AI service is fully initialized, or refer to the PDF content directly for detailed information.`;
}
