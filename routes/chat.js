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

//     // 1️⃣ Extract intent using AI + memory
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

//     // 3️⃣ Merge AI output into context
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

//     let reply = "";

//     /* ======================================================
//        📅 BOOK APPOINTMENT
//     ====================================================== */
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
//     }

//     /* ======================================================
//        🔄 RESCHEDULE APPOINTMENT
//     ====================================================== */
//     else if (context.intent === "reschedule") {
//       if (!context.date) reply = "नई तारीख बताइए।";
//       else if (!context.time) reply = "नया समय बताइए।";
//       else {
//         const [rows] = await db.query(
//           "SELECT * FROM appointments ORDER BY id DESC LIMIT 1"
//         );

//         if (!rows.length) {
//           reply = "कोई appointment नहीं मिला reschedule करने के लिए।";
//         } else {
//           const appt = rows[0];

//           const available = await isSlotAvailable(
//             appt.doctor_id,
//             context.date,
//             context.time
//           );

//           if (!available) {
//             const suggestions = await getNextAvailableSlots(
//               appt.doctor_id,
//               context.date
//             );
//             reply = `❌ यह slot उपलब्ध नहीं है।
// ✅ Available slots: ${suggestions.join(", ")}`;
//           } else {
//             await db.query(
//               "UPDATE appointments SET date=?, time=? WHERE id=?",
//               [context.date, context.time, appt.id]
//             );

//             await db.query(
//               "DELETE FROM appointment_context WHERE session_id=?",
//               [sessionId]
//             );

//             reply = `🔄 Appointment rescheduled
// 📅 ${context.date}
// ⏰ ${context.time}`;
//           }
//         }
//       }
//     }

//     /* ======================================================
//        ❌ CANCEL APPOINTMENT
//     ====================================================== */
//     else if (context.intent === "cancel") {
//       const [rows] = await db.query(
//         "SELECT * FROM appointments ORDER BY id DESC LIMIT 1"
//       );

//       if (!rows.length) {
//         reply = "कोई appointment नहीं मिला cancel करने के लिए।";
//       } else {
//         await db.query(
//           "DELETE FROM appointments WHERE id=?",
//           [rows[0].id]
//         );

//         await db.query(
//           "DELETE FROM appointment_context WHERE session_id=?",
//           [sessionId]
//         );

//         reply = "❌ Appointment successfully cancelled.";
//       }
//     }

//     /* ======================================================
//        🤖 DEFAULT
//     ====================================================== */
//     else {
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

// Enhanced helper function to detect confirmation/denial
const getConfirmationIntent = (message) => {
  const msg = message.toLowerCase().trim();
  
  // Confirmation words with stronger matching
  const confirmWords = [
    'yes', 'haan', 'ha', 'ok', 'okay', 'confirm', 'sahi hai', 'thik hai', 
    'done', 'agree', 'karo', 'book karo', 'reschedule karo', 'cancel karo',
    'sure', 'absolutely', 'definitely', 'ja', 'ha ji'
  ];
  
  // Denial words
  const denyWords = [
    'no', 'nahi', 'na', 'cancel', 'reject', 'mat karo', 'band karo', 
    'stop', 'ruk jao', 'nahi chahiye', 'not', 'dont', 'never', 'na ji'
  ];
  
  // Check for exact matches first
  if (confirmWords.some(word => msg === word)) {
    return 'confirm';
  }
  
  if (denyWords.some(word => msg === word)) {
    return 'deny';
  }
  
  // Check for partial matches
  for (const word of confirmWords) {
    if (msg.includes(word)) {
      return 'confirm';
    }
  }
  
  for (const word of denyWords) {
    if (msg.includes(word)) {
      return 'deny';
    }
  }
  
  return null;
};

router.post("/", async (req, res) => {
  const { message, sessionId } = req.body;

  try {
    // 🔹 Save user message
    await saveMessage(sessionId, "user", message);

    // 🔹 Load conversation memory
    const memory = await getMemory(sessionId);

    // Check for confirmation/denial first
    const confirmationIntent = getConfirmationIntent(message);
    
    // 1️⃣ Extract intent using AI + memory
    const ai = await extractIntent(message, memory);
    let { intent, doctor, date, time } = ai;
    
    // DEBUG: Log what we're getting
    console.log(`DEBUG: AI intent=${intent}, confirmationIntent=${confirmationIntent}, message="${message}"`);
    
    // Load current context to understand state
    const [contextRows] = await db.query(
      "SELECT * FROM appointment_context WHERE session_id = ?",
      [sessionId]
    );

    const currentContext = contextRows[0] || {
      doctor: null,
      date: null,
      time: null,
      intent: null,
      awaiting_confirmation: false,
      intent_type: null
    };

    // If we're awaiting confirmation and user says YES/NO, override AI intent
    if (currentContext.awaiting_confirmation && confirmationIntent) {
      console.log(`DEBUG: Overriding AI intent (${intent}) with confirmation intent: ${confirmationIntent}`);
      intent = confirmationIntent;
    }

    // 2️⃣ Merge AI output into context
    const context = {
      ...currentContext,
      intent: intent || currentContext.intent,
      doctor: doctor || currentContext.doctor,
      date: date || currentContext.date,
      time: time || currentContext.time
    };

    // 3️⃣ Save context
    await db.query(
      `INSERT INTO appointment_context
       (session_id, doctor, date, time, intent, awaiting_confirmation, intent_type)
       VALUES (?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         doctor = VALUES(doctor),
         date = VALUES(date),
         time = VALUES(time),
         intent = VALUES(intent),
         awaiting_confirmation = VALUES(awaiting_confirmation),
         intent_type = VALUES(intent_type)`,
      [
        sessionId,
        context.doctor,
        context.date,
        context.time,
        context.intent,
        context.awaiting_confirmation,
        context.intent_type
      ]
    );

    let reply = "";

    /* ======================================================
       ✅ CONFIRMATION HANDLING (FIRST AND FOREMOST)
    ====================================================== */
    if (context.awaiting_confirmation) {
      console.log(`DEBUG: Awaiting confirmation for intent_type=${context.intent_type}, user_intent=${context.intent}`);
      
      // Handle confirm/deny responses
      if (context.intent === "confirm") {
        console.log("DEBUG: Processing confirmation...");
        
        // BOOK CONFIRMATION
        if (context.intent_type === "book") {
          const [docs] = await db.query(
            "SELECT * FROM doctors WHERE name LIKE ?",
            [`%${context.doctor}%`]
          );

          if (!docs.length) {
            reply = "Doctor नहीं मिला, कृपया फिर से बताएं";
            await db.query(
              "UPDATE appointment_context SET awaiting_confirmation = false, intent = NULL WHERE session_id = ?",
              [sessionId]
            );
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
              await db.query(
                "UPDATE appointment_context SET awaiting_confirmation = false, intent = NULL WHERE session_id = ?",
                [sessionId]
              );
            } else {
              await db.query(
                "INSERT INTO appointments (doctor_id, date, time) VALUES (?, ?, ?)",
                [doctorId, context.date, context.time]
              );

              // COMPLETELY CLEAR CONTEXT
              await db.query(
                "DELETE FROM appointment_context WHERE session_id = ?",
                [sessionId]
              );

              reply = `✅ Appointment booked with ${doctorName}
📅 ${context.date}
⏰ ${context.time}`;
              
              console.log("DEBUG: Appointment booked, context cleared");
            }
          }
        }
        // RESCHEDULE CONFIRMATION
        else if (context.intent_type === "reschedule") {
          const [rows] = await db.query(
            "SELECT * FROM appointments ORDER BY id DESC LIMIT 1"
          );

          if (!rows.length) {
            reply = "कोई appointment नहीं मिला reschedule करने के लिए।";
            await db.query(
              "UPDATE appointment_context SET awaiting_confirmation = false, intent = NULL WHERE session_id = ?",
              [sessionId]
            );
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
              await db.query(
                "UPDATE appointment_context SET awaiting_confirmation = false, intent = NULL WHERE session_id = ?",
                [sessionId]
              );
            } else {
              await db.query(
                "UPDATE appointments SET date = ?, time = ? WHERE id = ?",
                [context.date, context.time, appt.id]
              );

              // COMPLETELY CLEAR CONTEXT
              await db.query(
                "DELETE FROM appointment_context WHERE session_id = ?",
                [sessionId]
              );

              reply = `🔄 Appointment rescheduled
📅 ${context.date}
⏰ ${context.time}`;
            }
          }
        }
        // CANCEL CONFIRMATION
        else if (context.intent_type === "cancel") {
          const [rows] = await db.query(
            "SELECT * FROM appointments ORDER BY id DESC LIMIT 1"
          );

          if (!rows.length) {
            reply = "कोई appointment नहीं मिला cancel करने के लिए।";
            await db.query(
              "UPDATE appointment_context SET awaiting_confirmation = false, intent = NULL WHERE session_id = ?",
              [sessionId]
            );
          } else {
            await db.query(
              "DELETE FROM appointments WHERE id = ?",
              [rows[0].id]
            );

            // COMPLETELY CLEAR CONTEXT
            await db.query(
              "DELETE FROM appointment_context WHERE session_id = ?",
              [sessionId]
            );

            reply = "❌ Appointment successfully cancelled.";
          }
        }
        
        await saveMessage(sessionId, "assistant", reply);
        return res.json({ reply });
      }
      // ❌ User denied
      else if (context.intent === "deny") {
        console.log("DEBUG: Processing denial...");
        
        // COMPLETELY CLEAR CONTEXT
        await db.query(
          "DELETE FROM appointment_context WHERE session_id = ?",
          [sessionId]
        );
        
        reply = "❌ प्रक्रिया रद्द कर दी गई है।";
        
        await saveMessage(sessionId, "assistant", reply);
        return res.json({ reply });
      }
    }

    /* ======================================================
       📅 BOOK APPOINTMENT FLOW
    ====================================================== */
    if (context.intent === "book" && !context.awaiting_confirmation) {
      console.log("DEBUG: Starting book flow");
      
      if (!context.doctor) {
        reply = "किस डॉक्टर के साथ appointment चाहिए?";
      } else if (!context.date) {
        reply = "किस तारीख के लिए appointment चाहिए?";
      } else if (!context.time) {
        reply = "किस समय appointment चाहिए?";
      } else {
        const [docs] = await db.query(
          "SELECT * FROM doctors WHERE name LIKE ?",
          [`%${context.doctor}%`]
        );

        if (!docs.length) {
          reply = "Doctor नहीं मिला, कृपया फिर से बताएं";
          // Reset doctor field
          await db.query(
            "UPDATE appointment_context SET doctor = NULL WHERE session_id = ?",
            [sessionId]
          );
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
            // Reset time field but keep other context
            await db.query(
              "UPDATE appointment_context SET time = NULL WHERE session_id = ?",
              [sessionId]
            );
          } else {
            // Ask for confirmation
            await db.query(
              "UPDATE appointment_context SET awaiting_confirmation = true, intent_type = 'book' WHERE session_id = ?",
              [sessionId]
            );

            reply = `❓ Confirm appointment:
Doctor: ${doctorName}
📅 Date: ${context.date}
⏰ Time: ${context.time}

YES / HAAN → Confirm
NO / NAHI → Cancel`;
          }
        }
      }
    }

    /* ======================================================
       🔄 RESCHEDULE APPOINTMENT FLOW
    ====================================================== */
    else if (context.intent === "reschedule" && !context.awaiting_confirmation) {
      if (!context.date) {
        reply = "नई तारीख बताइए।";
      } else if (!context.time) {
        reply = "नया समय बताइए।";
      } else {
        const [rows] = await db.query(
          "SELECT * FROM appointments ORDER BY id DESC LIMIT 1"
        );

        if (!rows.length) {
          reply = "कोई appointment नहीं मिला reschedule करने के लिए।";
        } else {
          const appt = rows[0];
          
          // Get doctor name for confirmation
          let doctorName = "डॉक्टर";
          if (appt.doctor_id) {
            const [doctorRows] = await db.query(
              "SELECT name FROM doctors WHERE id = ?",
              [appt.doctor_id]
            );
            if (doctorRows.length) {
              doctorName = doctorRows[0].name;
            }
          }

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
            // Reset time field
            await db.query(
              "UPDATE appointment_context SET time = NULL WHERE session_id = ?",
              [sessionId]
            );
          } else {
            // Ask for confirmation
            await db.query(
              "UPDATE appointment_context SET awaiting_confirmation = true, intent_type = 'reschedule' WHERE session_id = ?",
              [sessionId]
            );

            reply = `❓ Confirm reschedule with ${doctorName}:
📅 New Date: ${context.date}
⏰ New Time: ${context.time}

YES / HAAN → Confirm
NO / NAHI → Cancel`;
          }
        }
      }
    }

    /* ======================================================
       ❌ CANCEL APPOINTMENT FLOW
    ====================================================== */
    else if (context.intent === "cancel" && !context.awaiting_confirmation) {
      const [rows] = await db.query(
        "SELECT * FROM appointments ORDER BY id DESC LIMIT 1"
      );

      if (!rows.length) {
        reply = "कोई appointment नहीं मिला cancel करने के लिए।";
      } else {
        // Get appointment details for context
        const appt = rows[0];
        let doctorName = "डॉक्टर";
        if (appt.doctor_id) {
          const [doctorRows] = await db.query(
            "SELECT name FROM doctors WHERE id = ?",
            [appt.doctor_id]
          );
          if (doctorRows.length) {
            doctorName = doctorRows[0].name;
          }
        }
        
        // Ask for confirmation
        await db.query(
          "UPDATE appointment_context SET awaiting_confirmation = true, intent_type = 'cancel' WHERE session_id = ?",
          [sessionId]
        );

        reply = `❓ Are you sure you want to cancel your appointment with ${doctorName} on ${appt.date} at ${appt.time}?
YES / HAAN → Confirm cancellation
NO / NAHI → Keep appointment`;
      }
    }

    /* ======================================================
       🤖 DEFAULT RESPONSE
       Also handles case where user says YES/NO but no confirmation is pending
    ====================================================== */
    else {
      // If user says YES/NO but we're not awaiting confirmation
      if (confirmationIntent) {
        reply = "मैं समझ नहीं पाया। क्या आप appointment book, reschedule या cancel करना चाहते हैं?";
      } else {
        reply = "मैं appointment book, reschedule या cancel कर सकता हूँ 🙂";
      }
    }

    // 🔹 Save bot reply
    await saveMessage(sessionId, "assistant", reply);

    console.log(`DEBUG: Sending reply: ${reply.substring(0, 50)}...`);
    return res.json({ reply });

  } catch (err) {
    console.error("Chat error:", err);
    res.json({ reply: "मुझे समझ नहीं आया, फिर से बताइए" });
  }
});

export default router;