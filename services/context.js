// import { db } from "../db.js";

// export async function getContext(sessionId) {
//   const [rows] = await db.query(
//     "SELECT * FROM appointment_context WHERE session_id=?",
//     [sessionId]
//   );
//   return rows[0] || {};
// }

// export async function updateContext(sessionId, data) {
//   await db.query(
//     `
//     INSERT INTO appointment_context (session_id, doctor_id, doctor_name, date, time)
//     VALUES (?, ?, ?, ?, ?)
//     ON DUPLICATE KEY UPDATE
//       doctor_id = COALESCE(VALUES(doctor_id), doctor_id),
//       doctor_name = COALESCE(VALUES(doctor_name), doctor_name),
//       date = COALESCE(VALUES(date), date),
//       time = COALESCE(VALUES(time), time)
//     `,
//     [
//       sessionId,
//       data.doctor_id || null,
//       data.doctor_name || null,
//       data.date || null,
//       data.time || null
//     ]
//   );
// }

// export async function clearContext(sessionId) {
//   await db.query(
//     "DELETE FROM appointment_context WHERE session_id=?",
//     [sessionId]
//   );
// }




import { db } from "../db.js";

export async function getContext(userId) {
  const [rows] = await db.query(
    "SELECT * FROM appointment_context WHERE user_id = ?",
    [userId]
  );
  return rows[0] || {};
}

export async function updateContext(userId, data) {
  await db.query(
    `
    INSERT INTO appointment_context
    (user_id, doctor, date, time, intent, awaiting_confirmation, intent_type)
    VALUES (?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      doctor = COALESCE(VALUES(doctor), doctor),
      date = COALESCE(VALUES(date), date),
      time = COALESCE(VALUES(time), time),
      intent = COALESCE(VALUES(intent), intent),
      awaiting_confirmation = COALESCE(VALUES(awaiting_confirmation), awaiting_confirmation),
      intent_type = COALESCE(VALUES(intent_type), intent_type)
    `,
    [
      userId,
      data.doctor ?? null,
      data.date ?? null,
      data.time ?? null,
      data.intent ?? null,
      data.awaiting_confirmation ?? false,
      data.intent_type ?? null
    ]
  );
}

export async function clearContext(userId) {
  await db.query(
    "DELETE FROM appointment_context WHERE user_id = ?",
    [userId]
  );
}

