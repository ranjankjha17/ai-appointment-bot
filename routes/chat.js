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
//     const ai = await extractIntent(message);

//     const { intent, doctor, date, time } = ai;

//     // 🔍 Find doctor if provided
//     let doctorId = null;
//     let doctorName = "";

//     if (doctor) {
//       const [docs] = await db.query(
//         "SELECT * FROM doctors WHERE name LIKE ?",
//         [`%${doctor}%`]
//       );
//       if (docs.length) {
//         doctorId = docs[0].id;
//         doctorName = docs[0].name;
//       }
//     }

//     // 📌 CANCEL APPOINTMENT
//     if (intent === "cancel") {
//       const [rows] = await db.query(
//         "SELECT * FROM appointments ORDER BY id DESC LIMIT 1"
//       );

//       if (!rows.length) {
//         return res.json({ reply: "No appointment found to cancel." });
//       }

//       await db.query("DELETE FROM appointments WHERE id = ?", [rows[0].id]);

//       return res.json({
//         reply: `❌ Appointment cancelled successfully.`
//       });
//     }

//     // 🔄 RESCHEDULE APPOINTMENT
//     if (intent === "reschedule") {
//       if (!date || !time) {
//         return res.json({
//           reply: "Please specify new date and time for rescheduling."
//         });
//       }

//       const [rows] = await db.query(
//         "SELECT * FROM appointments ORDER BY id DESC LIMIT 1"
//       );

//       if (!rows.length) {
//         return res.json({ reply: "No appointment found to reschedule." });
//       }

//       const appointment = rows[0];

//       const available = await isSlotAvailable(
//         appointment.doctor_id,
//         date,
//         time
//       );

//       if (!available) {
//         const suggestions = await getNextAvailableSlots(
//           appointment.doctor_id,
//           date
//         );

//         return res.json({
//           reply: `❌ ${time} is not available.
// ✅ Available slots: ${suggestions.join(", ")}`
//         });
//       }

//       await db.query(
//         "UPDATE appointments SET date = ?, time = ? WHERE id = ?",
//         [date, time, appointment.id]
//       );

//       return res.json({
//         reply: `🔄 Appointment rescheduled to
// 📅 ${date}
// ⏰ ${time}`
//       });
//     }

//     // 📅 BOOK (Already implemented earlier)
//     if (intent === "book") {
//       if (!doctorId || !date || !time) {
//         return res.json({
//           reply: "Please specify doctor, date and time."
//         });
//       }

//       const available = await isSlotAvailable(doctorId, date, time);

//       if (!available) {
//         const suggestions = await getNextAvailableSlots(doctorId, date);
//         return res.json({
//           reply: `❌ ${time} is not available.
// ✅ Available slots: ${suggestions.join(", ")}`
//         });
//       }

//       await db.query(
//         "INSERT INTO appointments (doctor_id, date, time) VALUES (?, ?, ?)",
//         [doctorId, date, time]
//       );

//       return res.json({
//         reply: `✅ Appointment booked with ${doctorName}
// 📅 ${date}
// ⏰ ${time}`
//       });
//     }

//     return res.json({
//       reply: "I can help you book, reschedule, or cancel appointments."
//     });

//   } catch (err) {
//     console.error(err);
//     res.json({
//       reply: "Sorry, I couldn't understand that."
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
// import {
//   saveMessage,
//   getMemory
// } from "../services/memory.js";

// const router = express.Router();

// router.post("/", async (req, res) => {
//   const { message, sessionId } = req.body;

//   try {
//     // 🧠 Save user message
//     await saveMessage(sessionId, "user", message);

//     // 🧠 Load conversation memory
//     const memory = await getMemory(sessionId);

//     // 🤖 AI with memory
//     const ai = await extractIntent(message, memory);
//     const { intent, doctor, date, time } = ai;

//     let doctorId = null;
//     let doctorName = "";

//     if (doctor) {
//       const [docs] = await db.query(
//         "SELECT * FROM doctors WHERE name LIKE ?",
//         [`%${doctor}%`]
//       );
//       if (docs.length) {
//         doctorId = docs[0].id;
//         doctorName = docs[0].name;
//       }
//     }

//     // ❌ CANCEL
//     if (intent === "cancel") {
//       const [rows] = await db.query(
//         "SELECT * FROM appointments ORDER BY id DESC LIMIT 1"
//       );

//       if (!rows.length) {
//         return res.json({ reply: "No appointment found to cancel." });
//       }

//       await db.query("DELETE FROM appointments WHERE id=?", [rows[0].id]);

//       const reply = "❌ Appointment cancelled successfully.";
//       await saveMessage(sessionId, "assistant", reply);
//       return res.json({ reply });
//     }

//     // 🔄 RESCHEDULE
//     if (intent === "reschedule") {
//       if (!date || !time) {
//         return res.json({
//           reply: "Please tell me the new date and time."
//         });
//       }

//       const [rows] = await db.query(
//         "SELECT * FROM appointments ORDER BY id DESC LIMIT 1"
//       );

//       if (!rows.length) {
//         return res.json({ reply: "No appointment found to reschedule." });
//       }

//       const appointment = rows[0];

//       const available = await isSlotAvailable(
//         appointment.doctor_id,
//         date,
//         time
//       );

//       if (!available) {
//         const suggestions = await getNextAvailableSlots(
//           appointment.doctor_id,
//           date
//         );

//         return res.json({
//           reply: `❌ ${time} is not available. Available: ${suggestions.join(", ")}`
//         });
//       }

//       await db.query(
//         "UPDATE appointments SET date=?, time=? WHERE id=?",
//         [date, time, appointment.id]
//       );

//       const reply = `🔄 Appointment rescheduled to ${date} at ${time}`;
//       await saveMessage(sessionId, "assistant", reply);
//       return res.json({ reply });
//     }

//     // 📅 BOOK
//     if (intent === "book") {
//       if (!doctorId || !date || !time) {
//         return res.json({
//           reply: "Please provide doctor, date and time."
//         });
//       }

//       const available = await isSlotAvailable(doctorId, date, time);

//       if (!available) {
//         const suggestions = await getNextAvailableSlots(doctorId, date);
//         return res.json({
//           reply: `❌ ${time} not available. Available: ${suggestions.join(", ")}`
//         });
//       }

//       await db.query(
//         "INSERT INTO appointments (doctor_id, date, time) VALUES (?, ?, ?)",
//         [doctorId, date, time]
//       );

//       const reply = `✅ Appointment booked with ${doctorName} on ${date} at ${time}`;
//       await saveMessage(sessionId, "assistant", reply);
//       return res.json({ reply });
//     }

//     const reply = "I can help you book, reschedule or cancel appointments.";
//     await saveMessage(sessionId, "assistant", reply);
//     res.json({ reply });

//   } catch (err) {
//     console.error(err);
//     res.json({
//       reply: "Sorry, something went wrong."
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
//   const { message, sessionId } = req.body;

//   try {
//     // 1️⃣ Extract intent from AI
//     const ai = await extractIntent(message);
//     const { intent, doctor, date, time } = ai;

//     // 2️⃣ Load existing appointment context
//     const [rows] = await db.query(
//       "SELECT * FROM appointment_context WHERE session_id = ?",
//       [sessionId]
//     );

//     let context = rows[0] || {
//       doctor: null,
//       date: null,
//       time: null,
//       intent: null
//     };

//     // 3️⃣ Merge new AI data into context
//     context.intent = intent || context.intent;
//     context.doctor = doctor || context.doctor;
//     context.date = date || context.date;
//     context.time = time || context.time;

//     // 4️⃣ Save merged context
//     await db.query(
//       `INSERT INTO appointment_context (session_id, doctor, date, time, intent)
//        VALUES (?, ?, ?, ?, ?)
//        ON DUPLICATE KEY UPDATE
//          doctor = VALUES(doctor),
//          date = VALUES(date),
//          time = VALUES(time),
//          intent = VALUES(intent)`,
//       [sessionId, context.doctor, context.date, context.time, context.intent]
//     );

//     // 🧠 SMART QUESTION FLOW
//     if (context.intent === "book") {
//       if (!context.doctor) {
//         return res.json({ reply: "किस डॉक्टर के साथ appointment चाहिए?" });
//       }

//       if (!context.date) {
//         return res.json({ reply: "किस तारीख के लिए appointment चाहिए?" });
//       }

//       if (!context.time) {
//         return res.json({ reply: "किस समय appointment चाहिए?" });
//       }

//       // 🔍 Find doctor ID
//       const [docs] = await db.query(
//         "SELECT * FROM doctors WHERE name LIKE ?",
//         [`%${context.doctor}%`]
//       );

//       if (!docs.length) {
//         return res.json({ reply: "Doctor नहीं मिला, कृपया फिर से बताएं" });
//       }

//       const doctorId = docs[0].id;
//       const doctorName = docs[0].name;

//       // ⏰ Slot availability
//       const available = await isSlotAvailable(
//         doctorId,
//         context.date,
//         context.time
//       );

//       if (!available) {
//         const suggestions = await getNextAvailableSlots(
//           doctorId,
//           context.date
//         );

//         return res.json({
//           reply: `❌ ${context.time} उपलब्ध नहीं है।
// ✅ Available slots: ${suggestions.join(", ")}`
//         });
//       }

//       // ✅ BOOK APPOINTMENT
//       await db.query(
//         "INSERT INTO appointments (doctor_id, date, time) VALUES (?, ?, ?)",
//         [doctorId, context.date, context.time]
//       );

//       // 🧹 Clear appointment context after success
//       await db.query(
//         "DELETE FROM appointment_context WHERE session_id = ?",
//         [sessionId]
//       );

//       return res.json({
//         reply: `✅ Appointment booked with ${doctorName}
// 📅 ${context.date}
// ⏰ ${context.time}`
//       });
//     }

//     return res.json({
//       reply: "मैं appointment book, reschedule या cancel कर सकता हूँ 🙂"
//     });

//   } catch (err) {
//     console.error(err);
//     res.json({ reply: "मुझे समझ नहीं आया, फिर से बताइए" });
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
// import {
//   saveMessage,
//   getMemory
// } from "../services/memory.js";

// const router = express.Router();

// router.post("/", async (req, res) => {
//   const { message, sessionId } = req.body;

//   try {
//     // 🔹 Save user message
//     await saveMessage(sessionId, "user", message);

//     // 🔹 Load conversation memory
//     const memory = await getMemory(sessionId);

//     // 1️⃣ Extract intent with memory
//     const ai = await extractIntent(message, memory);
//     const { intent, doctor, date, time } = ai;

//     // 2️⃣ Load appointment context
//     const [rows] = await db.query(
//       "SELECT * FROM appointment_context WHERE session_id = ?",
//       [sessionId]
//     );

//     let context = rows[0] || {
//       doctor: null,
//       date: null,
//       time: null,
//       intent: null
//     };

//     // 3️⃣ Merge context
//     context.intent = intent || context.intent;
//     context.doctor = doctor || context.doctor;
//     context.date = date || context.date;
//     context.time = time || context.time;

//     // 4️⃣ Save appointment context
//     await db.query(
//       `INSERT INTO appointment_context (session_id, doctor, date, time, intent)
//        VALUES (?, ?, ?, ?, ?)
//        ON DUPLICATE KEY UPDATE
//          doctor = VALUES(doctor),
//          date = VALUES(date),
//          time = VALUES(time),
//          intent = VALUES(intent)`,
//       [sessionId, context.doctor, context.date, context.time, context.intent]
//     );

//     let reply = "";

//     // 🧠 SMART FLOW
//     if (context.intent === "book") {
//       if (!context.doctor) reply = "किस डॉक्टर के साथ appointment चाहिए?";
//       else if (!context.date) reply = "किस तारीख के लिए appointment चाहिए?";
//       else if (!context.time) reply = "किस समय appointment चाहिए?";
//       else {
//         const [docs] = await db.query(
//           "SELECT * FROM doctors WHERE name LIKE ?",
//           [`%${context.doctor}%`]
//         );

//         if (!docs.length) {
//           reply = "Doctor नहीं मिला, कृपया फिर से बताएं";
//         } else {
//           const doctorId = docs[0].id;
//           const doctorName = docs[0].name;

//           const available = await isSlotAvailable(
//             doctorId,
//             context.date,
//             context.time
//           );

//           if (!available) {
//             const suggestions = await getNextAvailableSlots(
//               doctorId,
//               context.date
//             );

//             reply = `❌ ${context.time} उपलब्ध नहीं है।
// ✅ Available slots: ${suggestions.join(", ")}`;
//           } else {
//             await db.query(
//               "INSERT INTO appointments (doctor_id, date, time) VALUES (?, ?, ?)",
//               [doctorId, context.date, context.time]
//             );

//             await db.query(
//               "DELETE FROM appointment_context WHERE session_id = ?",
//               [sessionId]
//             );

//             reply = `✅ Appointment booked with ${doctorName}
// 📅 ${context.date}
// ⏰ ${context.time}`;
//           }
//         }
//       }
//     } else {
//       reply = "मैं appointment book, reschedule या cancel कर सकता हूँ 🙂";
//     }

//     // 🔹 Save bot reply
//     await saveMessage(sessionId, "assistant", reply);

//     return res.json({ reply });

//   } catch (err) {
//     console.error(err);
//     res.json({ reply: "मुझे समझ नहीं आया, फिर से बताइए" });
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
import {
  saveMessage,
  getMemory
} from "../services/memory.js";

const router = express.Router();

router.post("/", async (req, res) => {
  const { message, sessionId } = req.body;

  try {
    // 🔹 Save user message
    await saveMessage(sessionId, "user", message);

    // 🔹 Load conversation memory
    const memory = await getMemory(sessionId);

    // 1️⃣ Extract intent using AI + memory
    const ai = await extractIntent(message, memory);
    const { intent, doctor, date, time } = ai;

    // 2️⃣ Load appointment context
    const [rows] = await db.query(
      "SELECT * FROM appointment_context WHERE session_id = ?",
      [sessionId]
    );

    let context = rows[0] || {
      doctor: null,
      date: null,
      time: null,
      intent: null
    };

    // 3️⃣ Merge AI output into context
    context.intent = intent || context.intent;
    context.doctor = doctor || context.doctor;
    context.date = date || context.date;
    context.time = time || context.time;

    // 4️⃣ Save merged context
    await db.query(
      `INSERT INTO appointment_context (session_id, doctor, date, time, intent)
       VALUES (?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         doctor = VALUES(doctor),
         date = VALUES(date),
         time = VALUES(time),
         intent = VALUES(intent)`,
      [sessionId, context.doctor, context.date, context.time, context.intent]
    );

    let reply = "";

    /* ======================================================
       📅 BOOK APPOINTMENT
    ====================================================== */
    if (context.intent === "book") {
      if (!context.doctor) reply = "किस डॉक्टर के साथ appointment चाहिए?";
      else if (!context.date) reply = "किस तारीख के लिए appointment चाहिए?";
      else if (!context.time) reply = "किस समय appointment चाहिए?";
      else {
        const [docs] = await db.query(
          "SELECT * FROM doctors WHERE name LIKE ?",
          [`%${context.doctor}%`]
        );

        if (!docs.length) {
          reply = "Doctor नहीं मिला, कृपया फिर से बताएं";
        } else {
          const doctorId = docs[0].id;
          const doctorName = docs[0].name;

          const available = await isSlotAvailable(
            doctorId,
            context.date,
            context.time
          );

          if (!available) {
            const suggestions = await getNextAvailableSlots(
              doctorId,
              context.date
            );
            reply = `❌ ${context.time} उपलब्ध नहीं है।
✅ Available slots: ${suggestions.join(", ")}`;
          } else {
            await db.query(
              "INSERT INTO appointments (doctor_id, date, time) VALUES (?, ?, ?)",
              [doctorId, context.date, context.time]
            );

            await db.query(
              "DELETE FROM appointment_context WHERE session_id = ?",
              [sessionId]
            );

            reply = `✅ Appointment booked with ${doctorName}
📅 ${context.date}
⏰ ${context.time}`;
          }
        }
      }
    }

    /* ======================================================
       🔄 RESCHEDULE APPOINTMENT
    ====================================================== */
    else if (context.intent === "reschedule") {
      if (!context.date) reply = "नई तारीख बताइए।";
      else if (!context.time) reply = "नया समय बताइए।";
      else {
        const [rows] = await db.query(
          "SELECT * FROM appointments ORDER BY id DESC LIMIT 1"
        );

        if (!rows.length) {
          reply = "कोई appointment नहीं मिला reschedule करने के लिए।";
        } else {
          const appt = rows[0];

          const available = await isSlotAvailable(
            appt.doctor_id,
            context.date,
            context.time
          );

          if (!available) {
            const suggestions = await getNextAvailableSlots(
              appt.doctor_id,
              context.date
            );
            reply = `❌ यह slot उपलब्ध नहीं है।
✅ Available slots: ${suggestions.join(", ")}`;
          } else {
            await db.query(
              "UPDATE appointments SET date=?, time=? WHERE id=?",
              [context.date, context.time, appt.id]
            );

            await db.query(
              "DELETE FROM appointment_context WHERE session_id=?",
              [sessionId]
            );

            reply = `🔄 Appointment rescheduled
📅 ${context.date}
⏰ ${context.time}`;
          }
        }
      }
    }

    /* ======================================================
       ❌ CANCEL APPOINTMENT
    ====================================================== */
    else if (context.intent === "cancel") {
      const [rows] = await db.query(
        "SELECT * FROM appointments ORDER BY id DESC LIMIT 1"
      );

      if (!rows.length) {
        reply = "कोई appointment नहीं मिला cancel करने के लिए।";
      } else {
        await db.query(
          "DELETE FROM appointments WHERE id=?",
          [rows[0].id]
        );

        await db.query(
          "DELETE FROM appointment_context WHERE session_id=?",
          [sessionId]
        );

        reply = "❌ Appointment successfully cancelled.";
      }
    }

    /* ======================================================
       🤖 DEFAULT
    ====================================================== */
    else {
      reply = "मैं appointment book, reschedule या cancel कर सकता हूँ 🙂";
    }

    // 🔹 Save bot reply
    await saveMessage(sessionId, "assistant", reply);

    return res.json({ reply });

  } catch (err) {
    console.error(err);
    res.json({ reply: "मुझे समझ नहीं आया, फिर से बताइए" });
  }
});

export default router;
