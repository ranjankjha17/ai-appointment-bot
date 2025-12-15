import { db } from "../db.js";

export async function getContext(sessionId) {
  const [rows] = await db.query(
    "SELECT * FROM appointment_context WHERE session_id=?",
    [sessionId]
  );
  return rows[0] || {};
}

export async function updateContext(sessionId, data) {
  await db.query(
    `
    INSERT INTO appointment_context (session_id, doctor_id, doctor_name, date, time)
    VALUES (?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      doctor_id = COALESCE(VALUES(doctor_id), doctor_id),
      doctor_name = COALESCE(VALUES(doctor_name), doctor_name),
      date = COALESCE(VALUES(date), date),
      time = COALESCE(VALUES(time), time)
    `,
    [
      sessionId,
      data.doctor_id || null,
      data.doctor_name || null,
      data.date || null,
      data.time || null
    ]
  );
}

export async function clearContext(sessionId) {
  await db.query(
    "DELETE FROM appointment_context WHERE session_id=?",
    [sessionId]
  );
}
