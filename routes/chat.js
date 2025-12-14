// import express from "express";
// import { extractIntent } from "../services/ai.js";
// import { db } from "../db.js";

// const router = express.Router();

// router.post("/", async (req, res) => {
//   const { message } = req.body;

//   try {
//     const aiData = await extractIntent(message);

//     if (aiData.intent === "book") {
//       if (!aiData.doctor || !aiData.date || !aiData.time) {
//         return res.json({
//           reply: "Please specify doctor, date, and time."
//         });
//       }

//       const [doctors] = await db.query(
//         "SELECT * FROM doctors WHERE name LIKE ?",
//         [`%${aiData.doctor}%`]
//       );

//       if (!doctors.length) {
//         return res.json({ reply: "Doctor not found." });
//       }

//       await db.query(
//         "INSERT INTO appointments (doctor_id, date, time) VALUES (?, ?, ?)",
//         [doctors[0].id, aiData.date, aiData.time]
//       );

//       return res.json({
//         reply: `✅ Appointment booked with ${doctors[0].name} on ${aiData.date} at ${aiData.time}`
//       });
//     }

//     return res.json({
//       reply: "I can help you book appointments. Try again."
//     });

//   } catch (error) {
//     console.error(error);
//     res.json({
//       reply: "Sorry, I couldn't understand that. Please try again."
//     });
//   }
// });

// export default router;





// import express from "express";
// import { extractIntent } from "../services/ai.js";
// import { db } from "../db.js";
// import {
//   isSlotAvailable,
//   getNextAvailableSlots
// } from "../services/availability.js";

// const router = express.Router();

// router.post("/", async (req, res) => {
//   const { message } = req.body;

//   try {
//     const aiData = await extractIntent(message);

//     if (aiData.intent !== "book") {
//       return res.json({
//         reply: "I can help you book appointments."
//       });
//     }

//     const { doctor, date, time } = aiData;

//     if (!doctor || !date || !time) {
//       return res.json({
//         reply: "Please specify doctor, date and time."
//       });
//     }

//     const [doctors] = await db.query(
//       "SELECT * FROM doctors WHERE name LIKE ?",
//       [`%${doctor}%`]
//     );

//     if (!doctors.length) {
//       return res.json({ reply: "Doctor not found." });
//     }

//     const doctorId = doctors[0].id;

//     const available = await isSlotAvailable(doctorId, date, time);

//     if (!available) {
//       const suggestions = await getNextAvailableSlots(doctorId, date);

//       return res.json({
//         reply: `❌ ${time} is not available.
// ✅ Available slots: ${suggestions.join(", ")}`
//       });
//     }

//     await db.query(
//       "INSERT INTO appointments (doctor_id, date, time) VALUES (?, ?, ?)",
//       [doctorId, date, time]
//     );

//     return res.json({
//       reply: `✅ Appointment booked with ${doctors[0].name}
// 📅 ${date}
// ⏰ ${time}`
//     });

//   } catch (error) {
//     console.error(error);
//     res.json({
//       reply: "Sorry, I couldn't process that request."
//     });
//   }
// });

// export default router;




import express from "express";
import { extractIntent } from "../services/ai.js";
import { db } from "../db.js";
import {
  isSlotAvailable,
  getNextAvailableSlots
} from "../services/availability.js";

const router = express.Router();

router.post("/", async (req, res) => {
  const { message } = req.body;

  try {
    const ai = await extractIntent(message);

    const { intent, doctor, date, time } = ai;

    // 🔍 Find doctor if provided
    let doctorId = null;
    let doctorName = "";

    if (doctor) {
      const [docs] = await db.query(
        "SELECT * FROM doctors WHERE name LIKE ?",
        [`%${doctor}%`]
      );
      if (docs.length) {
        doctorId = docs[0].id;
        doctorName = docs[0].name;
      }
    }

    // 📌 CANCEL APPOINTMENT
    if (intent === "cancel") {
      const [rows] = await db.query(
        "SELECT * FROM appointments ORDER BY id DESC LIMIT 1"
      );

      if (!rows.length) {
        return res.json({ reply: "No appointment found to cancel." });
      }

      await db.query("DELETE FROM appointments WHERE id = ?", [rows[0].id]);

      return res.json({
        reply: `❌ Appointment cancelled successfully.`
      });
    }

    // 🔄 RESCHEDULE APPOINTMENT
    if (intent === "reschedule") {
      if (!date || !time) {
        return res.json({
          reply: "Please specify new date and time for rescheduling."
        });
      }

      const [rows] = await db.query(
        "SELECT * FROM appointments ORDER BY id DESC LIMIT 1"
      );

      if (!rows.length) {
        return res.json({ reply: "No appointment found to reschedule." });
      }

      const appointment = rows[0];

      const available = await isSlotAvailable(
        appointment.doctor_id,
        date,
        time
      );

      if (!available) {
        const suggestions = await getNextAvailableSlots(
          appointment.doctor_id,
          date
        );

        return res.json({
          reply: `❌ ${time} is not available.
✅ Available slots: ${suggestions.join(", ")}`
        });
      }

      await db.query(
        "UPDATE appointments SET date = ?, time = ? WHERE id = ?",
        [date, time, appointment.id]
      );

      return res.json({
        reply: `🔄 Appointment rescheduled to
📅 ${date}
⏰ ${time}`
      });
    }

    // 📅 BOOK (Already implemented earlier)
    if (intent === "book") {
      if (!doctorId || !date || !time) {
        return res.json({
          reply: "Please specify doctor, date and time."
        });
      }

      const available = await isSlotAvailable(doctorId, date, time);

      if (!available) {
        const suggestions = await getNextAvailableSlots(doctorId, date);
        return res.json({
          reply: `❌ ${time} is not available.
✅ Available slots: ${suggestions.join(", ")}`
        });
      }

      await db.query(
        "INSERT INTO appointments (doctor_id, date, time) VALUES (?, ?, ?)",
        [doctorId, date, time]
      );

      return res.json({
        reply: `✅ Appointment booked with ${doctorName}
📅 ${date}
⏰ ${time}`
      });
    }

    return res.json({
      reply: "I can help you book, reschedule, or cancel appointments."
    });

  } catch (err) {
    console.error(err);
    res.json({
      reply: "Sorry, I couldn't understand that."
    });
  }
});

export default router;
