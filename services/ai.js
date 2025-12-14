// import { GoogleGenerativeAI } from "@google/generative-ai";

// const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// export async function extractIntent(message) {
//   const model = genAI.getGenerativeModel({
//     model: "gemini-1.5-flash"
//   });

//   const prompt = `
// You are an AI appointment booking assistant.

// Extract the following fields from the user message.
// Return ONLY valid JSON (no explanation).

// Fields:
// - intent: book | cancel | check
// - doctor
// - date (YYYY-MM-DD)
// - time (HH:mm)

// User message:
// "${message}"
// `;

//   const result = await model.generateContent(prompt);
//   const text = result.response.text();

//   // Gemini sometimes returns ```json ... ```
//   const cleaned = text.replace(/```json|```/g, "").trim();

//   return JSON.parse(cleaned);
// }



import dotenv from "dotenv";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export async function extractIntent(message) {
  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash",
    contents: [
      {
        role: "user",
        parts: [{ text: `
You are an AI appointment booking assistant.

Extract the following fields from the user message.
Return ONLY valid JSON (no explanation).

Fields:
- intent: book | cancel | check
- doctor
- date (YYYY-MM-DD)
- time (HH:mm)

User message:
"${message}"
        ` }],
      },
    ],
  });

  const text = response.text.trim();

  const cleaned = text.replace(/```json|```/g, "").trim();

  try {
    return JSON.parse(cleaned);
  } catch {
    return { intent: "unknown" };
  }
}
