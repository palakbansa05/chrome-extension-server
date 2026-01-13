const express = require("express");
const cors = require("cors");
const axios = require("axios");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 3000;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

if (!GEMINI_API_KEY) {
  console.error("❌ GEMINI_API_KEY not set in .env file");
  process.exit(1);
}
function formatContext(context) {
  const {
    problemTitle,
    problemDescription,
    constraints,
    inputFormat,
    outputFormat,
    difficulty,
    tags,
    samples,
    timeLimit,
    memoryLimit,
    attempts,
    hintsGiven,
    hasTriedSolving,
    shouldGiveDirectAnswer,
    shouldEncourageTrying,
  } = context;

  const formattedSamples = (samples || [])
    .map(
      (s, idx) =>
        `**Sample ${idx + 1}:**\n\`\`\`\nInput:\n${s.input}\n\nOutput:\n${
          s.output
        }\n\`\`\``
    )
    .join("\n\n");

  return `
### 🧠 Problem Title:
**${problemTitle}**

### 📄 Description:
${problemDescription}

### 🔒 Constraints:
\`\`\`
${constraints}
\`\`\`

### 🔤 Input Format:
\`\`\`
${inputFormat}
\`\`\`

### 🖨️ Output Format:
\`\`\`
${outputFormat}
\`\`\`

### 🧩 Difficulty:
**${difficulty}**

### 🏷️ Tags:
\`${(tags || []).join("`, `")}\`

### ⏱️ Time Limit:
**${timeLimit} sec**

### 💾 Memory Limit:
**${memoryLimit} MB**

---

### 🧪 Samples:
${formattedSamples}

---

### 📊 User Interaction Stats:
- 🌀 Attempts: **${attempts}**
- 💡 Hints Given: **${hintsGiven}**
- 🙋 Has Tried Solving: **${hasTriedSolving}**
- ✅ Should Give Direct Answer: **${shouldGiveDirectAnswer}**
- 💬 Should Encourage Trying: **${shouldEncourageTrying}**
`.trim();
}

app.use(cors());
app.use(express.json());

// ✅ Test route
app.get("/", (req, res) => {
  res.send("✅ Gemini API Server is running!");
});

app.post("/chat", async (req, res) => {
  const { message: userMessage, mentorPrompt = "", context = {} } = req.body;

  if (!userMessage) {
    return res.status(400).json({ error: "User message is required." });
  }

  // Convert structured context JSON into readable text
  const formattedContext = formatContext(context);

  try {
    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        contents: [
          {
            role: "user",
            parts: [
              { text: `📘 Mentor Prompt:\n${mentorPrompt}` },
              { text: `📚 Problem Context:\n${formattedContext}` },
              { text: `🗨️ User Message:\n${userMessage}` },
            ],
          },
        ],
      }
    );

    const reply =
      response.data.candidates?.[0]?.content?.parts?.[0]?.text ||
      "🤖 No reply received.";

    res.json({ reply });
  } catch (err) {
    console.error("❌ Gemini API Error:", err.response?.data || err.message);
    res.status(500).json({
      reply: "Something went wrong while processing your request.",
      error: err.response?.data || err.message,
    });
  }
});

app.listen(PORT, () => {
  console.log(`✅ Gemini API server running at http://localhost:${PORT}`);
});
