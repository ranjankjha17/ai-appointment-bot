import { db } from "../db.js";

export async function saveMessage(userId, role, message) {
  await db.query(
    `INSERT INTO conversation_memory (user_id, role, message)
     VALUES (?, ?, ?)`,
    [userId, role, message]
  );
}

export async function getMemory(userId, limit = 8) {
  const [rows] = await db.query(
    `SELECT role, message
     FROM conversation_memory
     WHERE user_id = ?
     ORDER BY id DESC
     LIMIT ?`,
    [userId, limit]
  );

  return rows.reverse();
}
