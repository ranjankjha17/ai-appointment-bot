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
    const aiData = await extractIntent(message);

    if (aiData.intent !== "book") {
      return res.json({
        reply: "I can help you book appointments."
      });
    }

    const { doctor, date, time } = aiData;

    if (!doctor || !date || !time) {
      return res.json({
        reply: "Please specify doctor, date and time."
      });
    }

    const [doctors] = await db.query(
      "SELECT * FROM doctors WHERE name LIKE ?",
      [`%${doctor}%`]
    );

    if (!doctors.length) {
      return res.json({ reply: "Doctor not found." });
    }

    const doctorId = doctors[0].id;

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
      reply: `✅ Appointment booked with ${doctors[0].name}
📅 ${date}
⏰ ${time}`
    });

  } catch (error) {
    console.error(error);
    res.json({
      reply: "Sorry, I couldn't process that request."
    });
  }
});

export default router;
