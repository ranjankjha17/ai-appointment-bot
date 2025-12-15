// import dotenv from "dotenv";
// import { GoogleGenAI } from "@google/genai";

// dotenv.config();

// const ai = new GoogleGenAI({
//   apiKey: process.env.GEMINI_API_KEY,
// });

// export async function extractIntent(message) {
//   const response = await ai.models.generateContent({
//     model: "gemini-2.5-flash",
//     contents: [
//       {
//         role: "user",
//         parts: [{ text: `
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
//         ` }],
//       },
//     ],
//   });

//   const text = response.text.trim();

//   const cleaned = text.replace(/```json|```/g, "").trim();

//   try {
//     return JSON.parse(cleaned);
//   } catch {
//     return { intent: "unknown" };
//   }
// }






// import dotenv from "dotenv";
// import { GoogleGenAI } from "@google/genai";

// dotenv.config();

// const ai = new GoogleGenAI({
//   apiKey: process.env.GEMINI_API_KEY,
// });

// export async function extractIntent(message) {
//   const response = await ai.models.generateContent({
//     model: "gemini-2.5-flash",
//     contents: [
//       {
//         role: "user",
//         parts: [
//           {
//             text: `
// You are an AI appointment booking assistant.

// Extract structured data from the user message.
// Return ONLY valid JSON (no explanation).

// Allowed intents:
// - book
// - reschedule
// - cancel
// - check

// Fields:
// - intent (string)
// - doctor (string or null)
// - date (YYYY-MM-DD or null)
// - time (HH:mm or null)

// Rules:
// - If rescheduling, extract NEW date and time
// - If cancel, date/time may be null
// - If information is missing, return null values
// - Support Hindi and English

// User message:
// "${message}"
// `
//           }
//         ],
//       },
//     ],
//   });

//   const text = response.text?.trim() || "";

//   const cleaned = text.replace(/```json|```/g, "").trim();

//   try {
//     return JSON.parse(cleaned);
//   } catch (error) {
//     console.error("Gemini JSON parse error:", cleaned);
//     return { intent: "unknown", doctor: null, date: null, time: null };
//   }
// }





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
