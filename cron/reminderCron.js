import cron from "node-cron";
import { db } from "../db.js";
import { sendWhatsApp } from "../services/whatsapp.js";

cron.schedule("0 * * * *", async () => {
  console.log("⏰ Running appointment reminder cron");

  const [rows] = await db.query(`
    SELECT a.id, a.date, a.time, u.phone, d.name AS doctor
    FROM appointments a
    JOIN users u ON u.id = a.user_id
    JOIN doctors d ON d.id = a.doctor_id
    WHERE a.reminder_sent = 0
    AND TIMESTAMP(a.date, a.time)
        BETWEEN NOW() + INTERVAL 23 HOUR
        AND NOW() + INTERVAL 25 HOUR
  `);

  for (const appt of rows) {
    await sendWhatsApp(
      appt.phone,
      `⏰ Reminder: Appointment Tomorrow

👨‍⚕️ Doctor: ${appt.doctor}
📅 ${appt.date}
⏰ ${appt.time}

Please be on time 🙂`
    );

    await db.query(
      "UPDATE appointments SET reminder_sent = 1 WHERE id = ?",
      [appt.id]
    );
  }
});
