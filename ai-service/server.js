const express = require("express");
const cors = require("cors");
const fs = require("fs");
const path = require("path");
const { v4: uuidv4 } = require("uuid");

const app = express();
app.use(cors());
app.use(express.json({ limit: "50mb" }));

// Store material content in memory
const materialStore = new Map();

/**
 * Health check
 */
app.get("/", (req, res) => {
  res.json({ status: "AI Service Running", version: "1.0.0" });
});

/**
 * Ingest material content
 */
app.post("/ingest", (req, res) => {
  try {
    const { materialId, content, title } = req.body;

    if (!materialId || !content) {
      return res.status(400).json({
        message: "materialId and content are required",
      });
    }

    materialStore.set(materialId, {
      title: title || "Untitled",
      content: content,
      chunks: chunkText(content, 1000),
      ingestedAt: new Date(),
    });

    console.log(
      `Material ingested: ${materialId} (${content.length} chars, ${
        materialStore.get(materialId).chunks.length
      } chunks)`
    );

    res.json({
      message: "Material ingested successfully",
      chunks: materialStore.get(materialId).chunks.length,
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * Chat with AI
 */
app.post("/chat", async (req, res) => {
  try {
    const { message, materialId } = req.body;

    if (!message) {
      return res.status(400).json({ message: "Message is required" });
    }

    // Get material content if available
    const material = materialStore.get(materialId);
    let context = "";

    if (material) {
      // Find relevant chunks based on keywords
      const relevantChunks = findRelevantChunks(message, material.chunks);
      context = relevantChunks.join("\n\n");
    }

    // Generate response based on context
    const response = generateResponse(message, context, material);

    res.json({ response, context: context.length > 0 });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

/**
 * Get material info
 */
app.get("/material/:id", (req, res) => {
  const material = materialStore.get(req.params.id);
  if (!material) {
    return res.status(404).json({ message: "Material not found in AI service" });
  }

  res.json({
    title: material.title,
    chunks: material.chunks.length,
    ingestedAt: material.ingestedAt,
  });
});

/**
 * Chunk text into smaller pieces
 */
function chunkText(text, chunkSize) {
  const chunks = [];
  const words = text.split(/\s+/);
  let currentChunk = "";

  for (const word of words) {
    if ((currentChunk + " " + word).length > chunkSize && currentChunk) {
      chunks.push(currentChunk.trim());
      currentChunk = word;
    } else {
      currentChunk = currentChunk ? currentChunk + " " + word : word;
    }
  }

  if (currentChunk.trim()) {
    chunks.push(currentChunk.trim());
  }

  return chunks;
}

/**
 * Find relevant chunks based on message keywords
 */
function findRelevantChunks(message, chunks) {
  const keywords = message
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 2);

  const scored = chunks.map((chunk, index) => {
    const lowerChunk = chunk.toLowerCase();
    let score = 0;

    for (const keyword of keywords) {
      if (lowerChunk.includes(keyword)) {
        score += 1;
      }
    }

    return { chunk, score, index };
  });

  // Return top 3 most relevant chunks
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((s) => s.chunk);
}

/**
 * Generate response based on message and context
 */
function generateResponse(message, context, material) {
  const lowerMsg = message.toLowerCase();

  // Greeting responses
  if (lowerMsg.match(/^(hi|hello|hey|greetings)/)) {
    const materialTitle = material ? material.title : "the material";
    return `Hello! I'm your AI study assistant. I can help you understand ${materialTitle}. Feel free to ask me questions about any concept, topic, or section from the material.`;
  }

  // Help response
  if (lowerMsg.includes("help")) {
    return `I can help you with:\n\n• **Explaining concepts** from the educational material\n• **Summarizing sections** for quick review\n• **Answering specific questions** about topics\n• **Providing examples** to illustrate ideas\n\nJust ask me anything about the content!`;
  }

  // Summary request
  if (lowerMsg.includes("summary") || lowerMsg.includes("summarize")) {
    if (context) {
      return `Based on the material, here's a summary of the relevant sections:\n\n${context.substring(0, 1500)}...\n\nWould you like me to explain any specific part in more detail?`;
    }
    return "I don't have the material content loaded yet. Please ask the admin to ingest the material first, or try asking a specific question about a topic.";
  }

  // Context-based responses
  if (context) {
    return `Based on the educational material, here's what I found:\n\n${context.substring(0, 2000)}\n\nWould you like me to explain this further or answer any specific questions about it?`;
  }

  // Default response
  return `Thank you for your question. I'm here to help you understand the educational material. ${material ? `The material "${material.title}" covers various topics.` : ""} Could you try rephrasing your question or ask about a specific concept? I work best when asked about particular topics or sections.`;
}

// Start server
const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`AI Service running on port ${PORT}`);
});
