import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

export async function extractIntent(message, memory = []) {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
      {
        role: "user",
        parts: [{
          text: `
You are an AI appointment booking assistant.
Use conversation history to fill missing info.
Reply in SAME language as user.

Conversation:
${memory.map(m => `${m.role}: ${m.message}`).join("\n")}

Return ONLY JSON:
{
  "intent": "book | reschedule | cancel | check | unknown",
  "doctor": string | null,
  "date": "YYYY-MM-DD" | null,
  "time": "HH:mm" | null
}

User message:
"${message}"
`
        }]
      }
    ]
  });

  const text = response.text.replace(/```json|```/g, "").trim();

  try {
    return JSON.parse(text);
  } catch {
    return { intent: "unknown" };
  }
}
