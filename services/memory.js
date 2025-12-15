import { db } from "../db.js";

export async function saveMessage(sessionId, role, message) {
  await db.query(
    "INSERT INTO conversation_memory (session_id, role, message) VALUES (?, ?, ?)",
    [sessionId, role, message]
  );
}

export async function getMemory(sessionId, limit = 8) {
  const [rows] = await db.query(
    "SELECT role, message FROM conversation_memory WHERE session_id=? ORDER BY id DESC LIMIT ?",
    [sessionId, limit]
  );
  return rows.reverse();
}
