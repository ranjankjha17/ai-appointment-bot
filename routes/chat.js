// import express from "express";
// import { extractIntent } from "../services/ai.js";
// import { db } from "../db.js";
// import { sendWhatsApp } from "../services/whatsapp.js";
// import {
//   isSlotAvailable,
//   getNextAvailableSlots
// } from "../services/availability.js";
// import {
//   saveMessage,
//   getMemory
// } from "../services/memory.js";
// import {
//   getContext,
//   updateContext,
//   clearContext
// } from "../services/context.js";
// import { jwtAuth } from "../middleware/jwtAuth.js";

// const router = express.Router();

// /* ================= CONFIRM / DENY ================= */
// const getConfirmationIntent = (message) => {
//   const msg = message.toLowerCase();
//   if (["yes", "haan", "confirm", "ok", "done"].some(w => msg.includes(w))) return "confirm";
//   if (["no", "nahi", "cancel", "stop"].some(w => msg.includes(w))) return "deny";
//   return null;
// };

// /* ================= CHAT ROUTE ================= */
// router.post("/", jwtAuth, async (req, res) => {
//   const { message } = req.body;
//   const userId = req.user.id;

//   try {
//     await saveMessage(userId, "user", message);

//     const memory = await getMemory(userId);
//     const ai = await extractIntent(message, memory);
//     const confirmationIntent = getConfirmationIntent(message);

//     let { intent, doctor, date, time } = ai;
//     const ctx = await getContext(userId);

//     const context = {
//       doctor: doctor ?? ctx.doctor,
//       date: date ?? ctx.date,
//       time: time ?? ctx.time,
//       intent: intent ?? ctx.intent,
//       awaiting_confirmation: ctx.awaiting_confirmation ?? false,
//       intent_type: ctx.intent_type ?? null
//     };

//     if (context.awaiting_confirmation && confirmationIntent) {
//       context.intent = confirmationIntent;
//     }

//     await updateContext(userId, context);
//     let reply = "";

//     /* ================= BOOK ================= */
//     if (context.intent === "book" && !context.awaiting_confirmation) {
//       if (!context.doctor) reply = "किस doctor के साथ?";
//       else if (!context.date) reply = "किस तारीख?";
//       else if (!context.time) reply = "किस समय?";
//       else {
//         const [docs] = await db.query(
//           "SELECT id, name FROM doctors WHERE name LIKE ?",
//           [`%${context.doctor}%`]
//         );

//         if (!docs.length) {
//           reply = "❌ Doctor नहीं मिला";
//           await updateContext(userId, { doctor: null });
//         } else {
//           const available = await isSlotAvailable(
//             docs[0].id,
//             context.date,
//             context.time
//           );

//           if (!available) {
//             const slots = await getNextAvailableSlots(docs[0].id, context.date);
//             reply = `❌ Slot unavailable\n✅ ${slots.join(", ")}`;
//             await updateContext(userId, { time: null });
//           } else {
//             await updateContext(userId, {
//               awaiting_confirmation: true,
//               intent_type: "book"
//             });

//             reply = `❓ Confirm appointment
// 👨‍⚕️ ${docs[0].name}
// 📅 ${context.date}
// ⏰ ${context.time}

// YES / NO`;
//           }
//         }
//       }
//     }

//     /* ================= CONFIRM ================= */
//     else if (context.awaiting_confirmation && context.intent === "confirm") {
//       const conn = await db.getConnection();
//       try {
//         await conn.beginTransaction();

//         const [[user]] = await conn.query(
//           "SELECT phone FROM users WHERE id = ?",
//           [userId]
//         );

//         if (!user?.phone) throw new Error("User phone missing");

//         if (context.intent_type === "book") {
//           const [[doctor]] = await conn.query(
//             "SELECT id, name FROM doctors WHERE name LIKE ?",
//             [`%${context.doctor}%`]
//           );

//           await conn.query(
//             "INSERT INTO appointments (user_id, doctor_id, date, time) VALUES (?, ?, ?, ?)",
//             [userId, doctor.id, context.date, context.time]
//           );

//           await sendWhatsApp(
//             user.phone,
//             `✅ Appointment Confirmed!
// 👨‍⚕️ ${doctor.name}
// 📅 ${context.date}
// ⏰ ${context.time}`
//           );

//           reply = "✅ Appointment booked successfully!";
//         }

//         if (context.intent_type === "reschedule") {
//           const [[appt]] = await conn.query(
//             "SELECT * FROM appointments WHERE user_id = ? ORDER BY id DESC LIMIT 1",
//             [userId]
//           );

//           await conn.query(
//             "UPDATE appointments SET date=?, time=? WHERE id=?",
//             [context.date, context.time, appt.id]
//           );

//           await sendWhatsApp(
//             user.phone,
//             `🔄 Appointment Rescheduled
// 📅 ${context.date}
// ⏰ ${context.time}`
//           );

//           reply = "🔄 Appointment rescheduled!";
//         }

//         await clearContext(userId);
//         await conn.commit();
//       } catch (err) {
//         await conn.rollback();
//         throw err;
//       } finally {
//         conn.release();
//       }
//     }

//     /* ================= DENY ================= */
//     else if (context.awaiting_confirmation && context.intent === "deny") {
//       await clearContext(userId);
//       reply = "❌ प्रक्रिया रद्द कर दी गई।";
//     }

//     /* ================= CANCEL ================= */
//     else if (context.intent === "cancel") {
//       const [[appt]] = await db.query(
//         "SELECT * FROM appointments WHERE user_id = ? ORDER BY id DESC LIMIT 1",
//         [userId]
//       );

//       if (!appt) reply = "❌ कोई appointment नहीं मिला";
//       else {
//         await db.query("DELETE FROM appointments WHERE id = ?", [appt.id]);

//         const [[user]] = await db.query(
//           "SELECT phone FROM users WHERE id = ?",
//           [userId]
//         );

//         await sendWhatsApp(
//           user.phone,
//           `❌ Appointment Cancelled
// 📅 ${appt.date}
// ⏰ ${appt.time}`
//         );

//         reply = "❌ Appointment cancelled.";
//       }

//       await clearContext(userId);
//     }

//     else {
//       reply = "मैं appointment book / reschedule / cancel कर सकता हूँ 🙂";
//     }

//     await saveMessage(userId, "assistant", reply);
//     res.json({ reply });

//   } catch (err) {
//     console.error(err);
//     res.json({ reply: "❌ कुछ गलत हो गया" });
//   }
// });

// export default router;






// import express from "express";
// import { extractIntent } from "../services/ai.js";
// import { db } from "../db.js";
// import { sendWhatsApp } from "../services/whatsapp.js";
// import {
//   isSlotAvailable,
//   getNextAvailableSlots
// } from "../services/availability.js";
// import {
//   saveMessage,
//   getMemory
// } from "../services/memory.js";
// import {
//   getContext,
//   updateContext,
//   clearContext
// } from "../services/context.js";
// import { jwtAuth } from "../middleware/jwtAuth.js";

// const router = express.Router();

// /* ================= CONFIRM / DENY ================= */
// const getConfirmationIntent = (message) => {
//   const msg = message.toLowerCase();
//   if (["yes", "haan", "ok", "confirm", "done"].some(w => msg.includes(w)))
//     return "confirm";
//   if (["no", "nahi", "cancel", "stop"].some(w => msg.includes(w)))
//     return "deny";
//   return null;
// };

// /* ================= CHAT ROUTE ================= */
// router.post("/", jwtAuth, async (req, res) => {
//   const { message } = req.body;
//   const userId = req.user.id;

//   try {
//     await saveMessage(userId, "user", message);

//     const memory = await getMemory(userId);
//     const ai = await extractIntent(message, memory);
//     const confirmationIntent = getConfirmationIntent(message);

//     let { intent, doctor, date, time } = ai;
//     const ctx = await getContext(userId);

//     const context = {
//       doctor: doctor ?? ctx.doctor,
//       date: date ?? ctx.date,
//       time: time ?? ctx.time,
//       intent: intent ?? ctx.intent,
//       awaiting_confirmation: ctx.awaiting_confirmation ?? false,
//       intent_type: ctx.intent_type ?? null
//     };

//     if (context.awaiting_confirmation && confirmationIntent) {
//       context.intent = confirmationIntent;
//     }

//     await updateContext(userId, context);
//     let reply = "";

//     /* ================= BOOK ================= */
//     if (context.intent === "book" && !context.awaiting_confirmation) {

//       if (!context.doctor) reply = "किस doctor के साथ appointment चाहिए?";
//       else if (!context.date) reply = "किस तारीख के लिए?";
//       else if (!context.time) reply = "किस समय?";

//       else {
//         const [docs] = await db.query(
//           "SELECT id, name FROM doctors WHERE name LIKE ?",
//           [`%${context.doctor}%`]
//         );

//         if (!docs.length) {
//           reply = "❌ Doctor नहीं मिला";
//           await updateContext(userId, { doctor: null });
//         } else {
//           const available = await isSlotAvailable(
//             docs[0].id,
//             context.date,
//             context.time
//           );

//           if (!available) {
//             const slots = await getNextAvailableSlots(docs[0].id, context.date);
//             reply = `❌ Slot unavailable\n✅ Available: ${slots.join(", ")}`;
//             await updateContext(userId, { time: null });
//           } else {
//             await updateContext(userId, {
//               awaiting_confirmation: true,
//               intent_type: "book"
//             });

//             reply = `❓ Confirm appointment
// 👨‍⚕️ ${docs[0].name}
// 📅 ${context.date}
// ⏰ ${context.time}

// YES / NO`;
//           }
//         }
//       }
//     }

//     /* ================= RESCHEDULE ================= */
//     else if (context.intent === "reschedule" && !context.awaiting_confirmation) {

//       if (!context.date) reply = "नई तारीख बताइए 📅";
//       else if (!context.time) reply = "नया समय बताइए ⏰";

//       else {
//         await updateContext(userId, {
//           awaiting_confirmation: true,
//           intent_type: "reschedule"
//         });

//         reply = `❓ Confirm reschedule
// 📅 ${context.date}
// ⏰ ${context.time}

// YES / NO`;
//       }
//     }

//     /* ================= CONFIRM ================= */
//     else if (context.awaiting_confirmation && context.intent === "confirm") {

//       const conn = await db.getConnection();
//       try {
//         await conn.beginTransaction();

//         const [[user]] = await conn.query(
//           "SELECT phone FROM users WHERE id = ?",
//           [userId]
//         );

//         if (!user?.phone) throw new Error("Phone missing");

//         /* ===== BOOK CONFIRM ===== */
//         if (context.intent_type === "book") {
//           const [[doctor]] = await conn.query(
//             "SELECT id, name FROM doctors WHERE name LIKE ?",
//             [`%${context.doctor}%`]
//           );

//           await conn.query(
//             "INSERT INTO appointments (user_id, doctor_id, date, time) VALUES (?, ?, ?, ?)",
//             [userId, doctor.id, context.date, context.time]
//           );

//           await sendWhatsApp(
//             user.phone,
//             `✅ Appointment Confirmed
// 👨‍⚕️ ${doctor.name}
// 📅 ${context.date}
// ⏰ ${context.time}`
//           );

//           reply = "✅ Appointment booked successfully!";
//         }

//         /* ===== RESCHEDULE CONFIRM ===== */
//         if (context.intent_type === "reschedule") {

//           const [[appt]] = await conn.query(
//             "SELECT * FROM appointments WHERE user_id = ? ORDER BY id DESC LIMIT 1",
//             [userId]
//           );

//           if (!appt) {
//             reply = "❌ कोई appointment नहीं मिला";
//           } else {
//             await conn.query(
//               "UPDATE appointments SET date = ?, time = ? WHERE id = ?",
//               [context.date, context.time, appt.id]
//             );

//             await sendWhatsApp(
//               user.phone,
//               `🔄 Appointment Rescheduled
// 📅 ${context.date}
// ⏰ ${context.time}`
//             );

//             reply = "🔄 Appointment rescheduled successfully!";
//           }
//         }

//         await clearContext(userId);
//         await conn.commit();

//       } catch (err) {
//         await conn.rollback();
//         throw err;
//       } finally {
//         conn.release();
//       }
//     }

//     /* ================= DENY ================= */
//     else if (context.awaiting_confirmation && context.intent === "deny") {
//       await clearContext(userId);
//       reply = "❌ प्रक्रिया रद्द कर दी गई।";
//     }

//     /* ================= CANCEL ================= */
//     else if (context.intent === "cancel") {

//       const [[appt]] = await db.query(
//         "SELECT * FROM appointments WHERE user_id = ? ORDER BY id DESC LIMIT 1",
//         [userId]
//       );

//       if (!appt) reply = "❌ कोई appointment नहीं मिला";
//       else {
//         await db.query("DELETE FROM appointments WHERE id = ?", [appt.id]);

//         const [[user]] = await db.query(
//           "SELECT phone FROM users WHERE id = ?",
//           [userId]
//         );

//         await sendWhatsApp(
//           user.phone,
//           `❌ Appointment Cancelled
// 📅 ${appt.date}
// ⏰ ${appt.time}`
//         );

//         reply = "❌ Appointment cancelled.";
//       }

//       await clearContext(userId);
//     }

//     /* ================= FALLBACK ================= */
//     else {
//       reply = "मैं appointment book / reschedule / cancel कर सकता हूँ 🙂";
//     }

//     await saveMessage(userId, "assistant", reply);
//     res.json({ reply });

//   } catch (err) {
//     console.error(err);
//     res.json({ reply: "❌ कुछ गलत हो गया" });
//   }
// });

// export default router;





// import express from "express";
// import { extractIntent } from "../services/ai.js";
// import { db } from "../db.js";
// import { sendWhatsApp } from "../services/whatsapp.js";
// import {
//   isSlotAvailable,
//   getNextAvailableSlots
// } from "../services/availability.js";
// import {
//   saveMessage,
//   getMemory
// } from "../services/memory.js";
// import {
//   getContext,
//   updateContext,
//   clearContext
// } from "../services/context.js";
// import { jwtAuth } from "../middleware/jwtAuth.js";

// const router = express.Router();

// /* ================= CONFIRM / DENY ================= */
// const getConfirmationIntent = (message) => {
//   const msg = message.toLowerCase().trim();
//   const confirmWords = ["yes", "haan", "ok", "confirm", "done", "✓", "✅"];
//   const denyWords = ["no", "nahi", "cancel", "stop", "✗", "❌"];
  
//   if (confirmWords.some(w => msg.includes(w))) return "confirm";
//   if (denyWords.some(w => msg.includes(w))) return "deny";
//   return null;
// };

// /* ================= CHAT ROUTE ================= */
// router.post("/", jwtAuth, async (req, res) => {
//   const { message } = req.body;
//   const userId = req.user.id;

//   // Input validation
//   if (!message || typeof message !== 'string' || message.trim().length === 0) {
//     return res.status(400).json({ error: "Invalid message" });
//   }

//   try {
//     await saveMessage(userId, "user", message);

//     const memory = await getMemory(userId);
//     const ai = await extractIntent(message, memory);
//     const confirmationIntent = getConfirmationIntent(message);

//     let { intent, doctor, date, time } = ai;
//     const ctx = await getContext(userId);

//     // Build context with proper null/undefined handling
//     const context = {
//       doctor: doctor ?? ctx?.doctor ?? null,
//       date: date ?? ctx?.date ?? null,
//       time: time ?? ctx?.time ?? null,
//       intent: intent ?? ctx?.intent ?? null,
//       awaiting_confirmation: ctx?.awaiting_confirmation ?? false,
//       intent_type: ctx?.intent_type ?? null
//     };

//     // Handle confirmation if we're awaiting it
//     if (context.awaiting_confirmation && confirmationIntent) {
//       context.intent = confirmationIntent;
//     }

//     await updateContext(userId, context);
//     let reply = "";

//     /* ================= BOOK ================= */
//     if (context.intent === "book" && !context.awaiting_confirmation) {
//       if (!context.doctor) {
//         reply = "किस doctor के साथ appointment चाहिए?";
//       } else if (!context.date) {
//         reply = "किस तारीख के लिए? (YYYY-MM-DD format में)";
//       } else if (!context.time) {
//         reply = "किस समय? (HH:MM format में)";
//       } else {
//         // Validate date format
//         const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
//         if (!dateRegex.test(context.date)) {
//           reply = "कृपया तारीख YYYY-MM-DD format में दें, जैसे 2024-12-25";
//           await updateContext(userId, { date: null });
//         } 
//         // Validate time format
//         else if (!/^\d{2}:\d{2}$/.test(context.time)) {
//           reply = "कृपया समय HH:MM format में दें, जैसे 14:30";
//           await updateContext(userId, { time: null });
//         } 
//         else {
//           const [docs] = await db.query(
//             "SELECT id, name FROM doctors WHERE name LIKE ?",
//             [`%${context.doctor}%`]
//           );

//           if (!docs.length) {
//             reply = "❌ Doctor नहीं मिला, कृपया doctor का नाम दोबारा बताएं";
//             await updateContext(userId, { doctor: null });
//           } else {
//             const available = await isSlotAvailable(
//               docs[0].id,
//               context.date,
//               context.time
//             );

//             if (!available) {
//               const slots = await getNextAvailableSlots(docs[0].id, context.date);
//               if (slots.length > 0) {
//                 reply = `❌ ${context.time} पर slot उपलब्ध नहीं है\n✅ Available slots: ${slots.join(", ")}`;
//               } else {
//                 reply = `❌ ${context.date} को कोई slot उपलब्ध नहीं है`;
//               }
//               await updateContext(userId, { time: null });
//             } else {
//               await updateContext(userId, {
//                 doctor: context.doctor,
//                 date: context.date,
//                 time: context.time,
//                 awaiting_confirmation: true,
//                 intent_type: "book"
//               });

//               reply = `❓ क्या आप appointment confirm करना चाहते हैं?\n\n👨‍⚕️ Doctor: ${docs[0].name}\n📅 Date: ${context.date}\n⏰ Time: ${context.time}\n\nYES / NO दर्ज करें`;
//             }
//           }
//         }
//       }
//     }

//     /* ================= RESCHEDULE ================= */
//     else if (context.intent === "reschedule" && !context.awaiting_confirmation) {
//       // First, check if user has an appointment
//       const [[appointment]] = await db.query(
//         "SELECT * FROM appointments WHERE user_id = ? ORDER BY id DESC LIMIT 1",
//         [userId]
//       );

//       if (!appointment) {
//         reply = "❌ आपकी कोई appointment नहीं मिली जिसे reschedule किया जा सके";
//         await clearContext(userId);
//       } else if (!context.date) {
//         reply = "नई तारीख बताइए 📅 (YYYY-MM-DD format में)";
//       } else if (!context.time) {
//         reply = "नया समय बताइए ⏰ (HH:MM format में)";
//       } else {
//         // Validate date format
//         const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
//         if (!dateRegex.test(context.date)) {
//           reply = "कृपया तारीख YYYY-MM-DD format में दें";
//           await updateContext(userId, { date: null });
//         } 
//         else if (!/^\d{2}:\d{2}$/.test(context.time)) {
//           reply = "कृपया समय HH:MM format में दें";
//           await updateContext(userId, { time: null });
//         }
//         else {
//           await updateContext(userId, {
//             date: context.date,
//             time: context.time,
//             awaiting_confirmation: true,
//             intent_type: "reschedule"
//           });

//           reply = `❓ क्या आप appointment reschedule confirm करना चाहते हैं?\n\n📅 New Date: ${context.date}\n⏰ New Time: ${context.time}\n\nYES / NO दर्ज करें`;
//         }
//       }
//     }

//     /* ================= CONFIRM ================= */
//     else if (context.awaiting_confirmation && context.intent === "confirm") {
//       const conn = await db.getConnection();
//       try {
//         await conn.beginTransaction();

//         const [[user]] = await conn.query(
//           "SELECT phone FROM users WHERE id = ?",
//           [userId]
//         );

//         if (!user?.phone) {
//           await conn.rollback();
//           throw new Error("User phone number not found");
//         }

//         /* ===== BOOK CONFIRM ===== */
//         if (context.intent_type === "book") {
//           if (!context.doctor || !context.date || !context.time) {
//             await conn.rollback();
//             reply = "❌ Appointment details incomplete";
//             await clearContext(userId);
//           } else {
//             const [[doctor]] = await conn.query(
//               "SELECT id, name FROM doctors WHERE name LIKE ?",
//               [`%${context.doctor}%`]
//             );

//             if (!doctor) {
//               await conn.rollback();
//               reply = "❌ Doctor not found";
//               await clearContext(userId);
//             } else {
//               // Double-check slot availability before booking
//               const available = await isSlotAvailable(
//                 doctor.id,
//                 context.date,
//                 context.time
//               );

//               if (!available) {
//                 await conn.rollback();
//                 const slots = await getNextAvailableSlots(doctor.id, context.date);
//                 reply = `❌ Slot no longer available\n✅ Available: ${slots.join(", ") || "No slots available"}`;
//                 await updateContext(userId, { 
//                   awaiting_confirmation: false,
//                   time: null 
//                 });
//               } else {
//                 await conn.query(
//                   "INSERT INTO appointments (user_id, doctor_id, date, time) VALUES (?, ?, ?, ?)",
//                   [userId, doctor.id, context.date, context.time]
//                 );

//                 await sendWhatsApp(
//                   user.phone,
//                   `✅ Appointment Confirmed\n\n👨‍⚕️ Doctor: ${doctor.name}\n📅 Date: ${context.date}\n⏰ Time: ${context.time}\n\nThank you for booking with us!`
//                 );

//                 reply = "✅ Appointment successfully booked! A confirmation has been sent to your WhatsApp.";
//                 await clearContext(userId);
//                 await conn.commit();
//               }
//             }
//           }
//         }

//         /* ===== RESCHEDULE CONFIRM ===== */
//         else if (context.intent_type === "reschedule") {
//           if (!context.date || !context.time) {
//             await conn.rollback();
//             reply = "❌ Reschedule details incomplete";
//             await clearContext(userId);
//           } else {
//             const [[appt]] = await conn.query(
//               `SELECT a.*, d.name as doctor_name 
//                FROM appointments a
//                JOIN doctors d ON a.doctor_id = d.id
//                WHERE a.user_id = ? 
//                ORDER BY a.id DESC LIMIT 1`,
//               [userId]
//             );

//             if (!appt) {
//               await conn.rollback();
//               reply = "❌ कोई appointment नहीं मिला";
//               await clearContext(userId);
//             } else {
//               // Check if new slot is available
//               const available = await isSlotAvailable(
//                 appt.doctor_id,
//                 context.date,
//                 context.time
//               );

//               if (!available) {
//                 await conn.rollback();
//                 const slots = await getNextAvailableSlots(appt.doctor_id, context.date);
//                 reply = `❌ New slot not available\n✅ Available slots: ${slots.join(", ") || "No slots available"}`;
//                 await updateContext(userId, { 
//                   awaiting_confirmation: false,
//                   time: null 
//                 });
//               } else {
//                 await conn.query(
//                   "UPDATE appointments SET date = ?, time = ? WHERE id = ?",
//                   [context.date, context.time, appt.id]
//                 );

//                 await sendWhatsApp(
//                   user.phone,
//                   `🔄 Appointment Rescheduled\n\n👨‍⚕️ Doctor: ${appt.doctor_name}\n📅 New Date: ${context.date}\n⏰ New Time: ${context.time}\n\nYour appointment has been updated.`
//                 );

//                 reply = "🔄 Appointment successfully rescheduled! A confirmation has been sent to your WhatsApp.";
//                 await clearContext(userId);
//                 await conn.commit();
//               }
//             }
//           }
//         } else {
//           await conn.rollback();
//           reply = "❌ Invalid confirmation type";
//           await clearContext(userId);
//         }

//       } catch (err) {
//         await conn.rollback();
//         console.error("Transaction error:", err);
//         throw err;
//       } finally {
//         if (conn) conn.release();
//       }
//     }

//     /* ================= DENY ================= */
//     else if (context.awaiting_confirmation && context.intent === "deny") {
//       await clearContext(userId);
//       reply = "❌ प्रक्रिया रद्द कर दी गई। क्या आप कुछ और करना चाहेंगे?";
//     }

//     /* ================= CANCEL ================= */
//     else if (context.intent === "cancel") {
//       const [[appt]] = await db.query(
//         `SELECT a.*, d.name as doctor_name 
//          FROM appointments a
//          JOIN doctors d ON a.doctor_id = d.id
//          WHERE a.user_id = ? 
//          ORDER BY a.id DESC LIMIT 1`,
//         [userId]
//       );

//       if (!appt) {
//         reply = "❌ कोई appointment नहीं मिला";
//       } else {
//         // Ask for confirmation before canceling
//         if (!context.awaiting_confirmation) {
//           await updateContext(userId, {
//             awaiting_confirmation: true,
//             intent_type: "cancel",
//             appointment_id: appt.id
//           });
          
//           reply = `❓ क्या आप यह appointment cancel करना चाहते हैं?\n\n👨‍⚕️ Doctor: ${appt.doctor_name}\n📅 Date: ${appt.date}\n⏰ Time: ${appt.time}\n\nYES / NO दर्ज करें`;
//         } else if (context.intent_type === "cancel" && confirmationIntent === "confirm") {
//           await db.query("DELETE FROM appointments WHERE id = ?", [context.appointment_id]);

//           const [[user]] = await db.query(
//             "SELECT phone FROM users WHERE id = ?",
//             [userId]
//           );

//           if (user?.phone) {
//             await sendWhatsApp(
//               user.phone,
//               `❌ Appointment Cancelled\n\n👨‍⚕️ Doctor: ${appt.doctor_name}\n📅 Date: ${appt.date}\n⏰ Time: ${appt.time}\n\nYour appointment has been cancelled.`
//             );
//           }

//           reply = "❌ Appointment cancelled successfully.";
//           await clearContext(userId);
//         } else if (context.intent_type === "cancel" && confirmationIntent === "deny") {
//           reply = "Appointment cancellation cancelled.";
//           await clearContext(userId);
//         } else {
//           reply = "कृपया YES या NO में जवाब दें";
//         }
//       }
//     }

//     /* ================= CHECK / VIEW APPOINTMENTS ================= */
//     else if (context.intent === "check" || context.intent === "view") {
//       const [appointments] = await db.query(
//         `SELECT a.*, d.name as doctor_name 
//          FROM appointments a
//          JOIN doctors d ON a.doctor_id = d.id
//          WHERE a.user_id = ? 
//          ORDER BY a.date, a.time`,
//         [userId]
//       );

//       if (appointments.length === 0) {
//         reply = "📭 आपकी कोई appointments नहीं हैं";
//       } else {
//         reply = "📋 आपकी appointments:\n\n";
//         appointments.forEach((apt, index) => {
//           reply += `${index + 1}. 👨‍⚕️ ${apt.doctor_name}\n   📅 ${apt.date} ⏰ ${apt.time}\n\n`;
//         });
//         reply += "क्या आप book, reschedule, या cancel करना चाहेंगे?";
//       }
//       await clearContext(userId);
//     }

//     /* ================= FALLBACK ================= */
//     else {
//       reply = "मैं आपकी कैसे मदद कर सकता हूँ? आप:\n✅ Book appointment\n🔄 Reschedule appointment\n❌ Cancel appointment\n📋 View appointments\n\nकर सकते हैं।";
//     }

//     await saveMessage(userId, "assistant", reply);
//     res.json({ reply });

//   } catch (err) {
//     console.error("Chat error:", err);
    
//     // Don't clear context on error - let user continue
//     const errorReply = "❌ कुछ गलत हो गया। कृपया फिर से कोशिश करें या अपनी request दोहराएं।";
    
//     try {
//       await saveMessage(userId, "assistant", errorReply);
//     } catch (saveErr) {
//       console.error("Failed to save error message:", saveErr);
//     }
    
//     res.status(500).json({ reply: errorReply });
//   }
// });

// export default router;







import express from "express";
import { extractIntent } from "../services/ai.js";
import { db } from "../db.js";
import { sendWhatsApp } from "../services/whatsapp.js";
import {
  isSlotAvailable,
  getNextAvailableSlots
} from "../services/availability.js";
import {
  saveMessage,
  getMemory
} from "../services/memory.js";
import {
  getContext,
  updateContext,
  clearContext
} from "../services/context.js";
import { jwtAuth } from "../middleware/jwtAuth.js";

const router = express.Router();

/* ================= CONFIRM / DENY ================= */
const getConfirmationIntent = (message) => {
  const msg = message.toLowerCase().trim();
  const confirmWords = ["yes", "haan", "ok", "confirm", "done", "✓", "✅", "y"];
  const denyWords = ["no", "nahi", "cancel", "stop", "✗", "❌", "n"];
  
  if (confirmWords.some(w => msg === w || msg.includes(w))) return "confirm";
  if (denyWords.some(w => msg === w || msg.includes(w))) return "deny";
  return null;
};

/* ================= CHAT ROUTE ================= */
router.post("/", jwtAuth, async (req, res) => {
  const { message } = req.body;
  const userId = req.user.id;

  // Input validation
  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    return res.status(400).json({ error: "Invalid message" });
  }

  try {
    await saveMessage(userId, "user", message);

    const memory = await getMemory(userId);
    const ai = await extractIntent(message, memory);
    const confirmationIntent = getConfirmationIntent(message);

    let { intent, doctor, date, time } = ai;
    const ctx = await getContext(userId);

    console.log("AI extracted:", { intent, doctor, date, time });
    console.log("Current context:", ctx);
    console.log("Confirmation intent:", confirmationIntent);

    // Handle confirmation first if we're awaiting it
    if (ctx?.awaiting_confirmation && confirmationIntent) {
      intent = confirmationIntent;
      console.log("Setting intent to confirmation:", intent);
    }

    // Build context with proper null/undefined handling
    const context = {
      doctor: doctor ?? ctx?.doctor ?? null,
      date: date ?? ctx?.date ?? null,
      time: time ?? ctx?.time ?? null,
      intent: intent ?? ctx?.intent ?? null,
      awaiting_confirmation: ctx?.awaiting_confirmation ?? false,
      intent_type: ctx?.intent_type ?? null,
      appointment_id: ctx?.appointment_id ?? null
    };

    await updateContext(userId, context);
    let reply = "";

    console.log("Processing intent:", context.intent);
    console.log("Intent type:", context.intent_type);
    console.log("Awaiting confirmation:", context.awaiting_confirmation);

    /* ================= CONFIRMATION HANDLING (FIRST) ================= */
    if (context.awaiting_confirmation && confirmationIntent) {
      console.log("Processing confirmation for intent_type:", context.intent_type);
      
      if (confirmationIntent === "confirm") {
        /* ===== BOOK CONFIRM ===== */
        if (context.intent_type === "book") {
          const conn = await db.getConnection();
          try {
            await conn.beginTransaction();

            const [[user]] = await conn.query(
              "SELECT phone FROM users WHERE id = ?",
              [userId]
            );

            if (!user?.phone) {
              await conn.rollback();
              throw new Error("User phone number not found");
            }

            if (!context.doctor || !context.date || !context.time) {
              await conn.rollback();
              reply = "❌ Appointment details incomplete";
              await clearContext(userId);
            } else {
              const [[doctor]] = await conn.query(
                "SELECT id, name FROM doctors WHERE name LIKE ?",
                [`%${context.doctor}%`]
              );

              if (!doctor) {
                await conn.rollback();
                reply = "❌ Doctor not found";
                await clearContext(userId);
              } else {
                // Double-check slot availability before booking
                const available = await isSlotAvailable(
                  doctor.id,
                  context.date,
                  context.time
                );

                if (!available) {
                  await conn.rollback();
                  const slots = await getNextAvailableSlots(doctor.id, context.date);
                  reply = `❌ Slot no longer available\n✅ Available: ${slots.join(", ") || "No slots available"}`;
                  await updateContext(userId, { 
                    awaiting_confirmation: false,
                    time: null 
                  });
                } else {
                  await conn.query(
                    "INSERT INTO appointments (user_id, doctor_id, date, time) VALUES (?, ?, ?, ?)",
                    [userId, doctor.id, context.date, context.time]
                  );

                  await sendWhatsApp(
                    user.phone,
                    `✅ Appointment Confirmed\n\n👨‍⚕️ Doctor: ${doctor.name}\n📅 Date: ${context.date}\n⏰ Time: ${context.time}\n\nThank you for booking with us!`
                  );

                  reply = "✅ Appointment successfully booked! A confirmation has been sent to your WhatsApp.";
                  await clearContext(userId);
                  await conn.commit();
                }
              }
            }
          } catch (err) {
            await conn.rollback();
            console.error("Book confirmation error:", err);
            throw err;
          } finally {
            if (conn) conn.release();
          }
        }

        /* ===== RESCHEDULE CONFIRM ===== */
        else if (context.intent_type === "reschedule") {
          const conn = await db.getConnection();
          try {
            await conn.beginTransaction();

            const [[user]] = await conn.query(
              "SELECT phone FROM users WHERE id = ?",
              [userId]
            );

            if (!context.date || !context.time) {
              await conn.rollback();
              reply = "❌ Reschedule details incomplete";
              await clearContext(userId);
            } else if (!user?.phone) {
              await conn.rollback();
              reply = "❌ User phone not found";
              await clearContext(userId);
            } else {
              const [[appt]] = await conn.query(
                `SELECT a.*, d.name as doctor_name 
                 FROM appointments a
                 JOIN doctors d ON a.doctor_id = d.id
                 WHERE a.user_id = ? 
                 ORDER BY a.id DESC LIMIT 1`,
                [userId]
              );

              if (!appt) {
                await conn.rollback();
                reply = "❌ कोई appointment नहीं मिला";
                await clearContext(userId);
              } else {
                // Check if new slot is available
                const available = await isSlotAvailable(
                  appt.doctor_id,
                  context.date,
                  context.time
                );

                if (!available) {
                  await conn.rollback();
                  const slots = await getNextAvailableSlots(appt.doctor_id, context.date);
                  reply = `❌ New slot not available\n✅ Available slots: ${slots.join(", ") || "No slots available"}`;
                  await updateContext(userId, { 
                    awaiting_confirmation: false,
                    time: null 
                  });
                } else {
                  await conn.query(
                    "UPDATE appointments SET date = ?, time = ? WHERE id = ?",
                    [context.date, context.time, appt.id]
                  );

                  await sendWhatsApp(
                    user.phone,
                    `🔄 Appointment Rescheduled\n\n👨‍⚕️ Doctor: ${appt.doctor_name}\n📅 New Date: ${context.date}\n⏰ New Time: ${context.time}\n\nYour appointment has been updated.`
                  );

                  reply = "🔄 Appointment successfully rescheduled! A confirmation has been sent to your WhatsApp.";
                  await clearContext(userId);
                  await conn.commit();
                }
              }
            }
          } catch (err) {
            await conn.rollback();
            console.error("Reschedule confirmation error:", err);
            throw err;
          } finally {
            if (conn) conn.release();
          }
        }

        /* ===== CANCEL CONFIRM ===== */
        else if (context.intent_type === "cancel") {
          console.log("Processing cancel confirmation, appointment_id:", context.appointment_id);
          
          const conn = await db.getConnection();
          try {
            await conn.beginTransaction();

            // Get appointment details including doctor name
            const [[appt]] = await conn.query(
              `SELECT a.*, d.name as doctor_name 
               FROM appointments a
               JOIN doctors d ON a.doctor_id = d.id
               WHERE a.id = ? AND a.user_id = ?`,
              [context.appointment_id, userId]
            );

            if (!appt) {
              await conn.rollback();
              reply = "❌ Appointment not found or already cancelled";
              await clearContext(userId);
            } else {
              // Get user phone
              const [[user]] = await conn.query(
                "SELECT phone FROM users WHERE id = ?",
                [userId]
              );

              // Format date properly for display
              const displayDate = new Date(appt.date).toLocaleDateString('en-IN', {
                weekday: 'short',
                year: 'numeric',
                month: 'short',
                day: 'numeric'
              });

              // Delete the appointment
              await conn.query("DELETE FROM appointments WHERE id = ?", [appt.id]);

              if (user?.phone) {
                await sendWhatsApp(
                  user.phone,
                  `❌ Appointment Cancelled\n\n👨‍⚕️ Doctor: ${appt.doctor_name}\n📅 Date: ${displayDate}\n⏰ Time: ${appt.time}\n\nYour appointment has been cancelled.`
                );
              }

              reply = "✅ Appointment cancelled successfully. A confirmation has been sent to your WhatsApp.";
              await clearContext(userId);
              await conn.commit();
            }
          } catch (err) {
            await conn.rollback();
            console.error("Cancel confirmation error:", err);
            throw err;
          } finally {
            if (conn) conn.release();
          }
        }

        else {
          reply = "❌ Invalid confirmation type. Please start over.";
          await clearContext(userId);
        }
      }

      /* ================= DENY ================= */
      else if (confirmationIntent === "deny") {
        reply = "❌ Action cancelled. What would you like to do instead?";
        await clearContext(userId);
      }
    }

    /* ================= BOOK ================= */
    else if (context.intent === "book" && !context.awaiting_confirmation) {
      if (!context.doctor) {
        reply = "किस doctor के साथ appointment चाहिए?";
      } else if (!context.date) {
        reply = "किस तारीख के लिए? (YYYY-MM-DD format में)";
      } else if (!context.time) {
        reply = "किस समय? (HH:MM format में)";
      } else {
        // Validate date format
        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
        if (!dateRegex.test(context.date)) {
          reply = "कृपया तारीख YYYY-MM-DD format में दें, जैसे 2024-12-25";
          await updateContext(userId, { date: null });
        } 
        // Validate time format
        else if (!/^\d{2}:\d{2}$/.test(context.time)) {
          reply = "कृपया समय HH:MM format में दें, जैसे 14:30";
          await updateContext(userId, { time: null });
        } 
        else {
          const [docs] = await db.query(
            "SELECT id, name FROM doctors WHERE name LIKE ?",
            [`%${context.doctor}%`]
          );

          if (!docs.length) {
            reply = "❌ Doctor नहीं मिला, कृपया doctor का नाम दोबारा बताएं";
            await updateContext(userId, { doctor: null });
          } else {
            const available = await isSlotAvailable(
              docs[0].id,
              context.date,
              context.time
            );

            if (!available) {
              const slots = await getNextAvailableSlots(docs[0].id, context.date);
              if (slots.length > 0) {
                reply = `❌ ${context.time} पर slot उपलब्ध नहीं है\n✅ Available slots: ${slots.join(", ")}`;
              } else {
                reply = `❌ ${context.date} को कोई slot उपलब्ध नहीं है`;
              }
              await updateContext(userId, { time: null });
            } else {
              await updateContext(userId, {
                doctor: context.doctor,
                date: context.date,
                time: context.time,
                awaiting_confirmation: true,
                intent_type: "book"
              });

              reply = `❓ क्या आप appointment confirm करना चाहते हैं?\n\n👨‍⚕️ Doctor: ${docs[0].name}\n📅 Date: ${context.date}\n⏰ Time: ${context.time}\n\nYES / NO दर्ज करें`;
            }
          }
        }
      }
    }

    /* ================= RESCHEDULE ================= */
    else if (context.intent === "reschedule" && !context.awaiting_confirmation) {
      // First, check if user has an appointment
      const [[appointment]] = await db.query(
        "SELECT * FROM appointments WHERE user_id = ? ORDER BY id DESC LIMIT 1",
        [userId]
      );

      if (!appointment) {
        reply = "❌ आपकी कोई appointment नहीं मिली जिसे reschedule किया जा सके";
        await clearContext(userId);
      } else if (!context.date) {
        reply = "नई तारीख बताइए 📅 (YYYY-MM-DD format में)";
      } else if (!context.time) {
        reply = "नया समय बताइए ⏰ (HH:MM format में)";
      } else {
        // Validate date format
        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
        if (!dateRegex.test(context.date)) {
          reply = "कृपया तारीख YYYY-MM-DD format में दें";
          await updateContext(userId, { date: null });
        } 
        else if (!/^\d{2}:\d{2}$/.test(context.time)) {
          reply = "कृपया समय HH:MM format में दें";
          await updateContext(userId, { time: null });
        }
        else {
          await updateContext(userId, {
            date: context.date,
            time: context.time,
            awaiting_confirmation: true,
            intent_type: "reschedule"
          });

          reply = `❓ क्या आप appointment reschedule confirm करना चाहते हैं?\n\n📅 New Date: ${context.date}\n⏰ New Time: ${context.time}\n\nYES / NO दर्ज करें`;
        }
      }
    }

    /* ================= CANCEL ================= */
    else if (context.intent === "cancel" && !context.awaiting_confirmation) {
      const [[appt]] = await db.query(
        `SELECT a.*, d.name as doctor_name 
         FROM appointments a
         JOIN doctors d ON a.doctor_id = d.id
         WHERE a.user_id = ? 
         ORDER BY a.id DESC LIMIT 1`,
        [userId]
      );

      if (!appt) {
        reply = "❌ कोई appointment नहीं मिली";
        await clearContext(userId);
      } else {
        // Format date properly for display
        const displayDate = new Date(appt.date).toLocaleDateString('en-IN', {
          weekday: 'short',
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });

        await updateContext(userId, {
          awaiting_confirmation: true,
          intent_type: "cancel",
          appointment_id: appt.id
        });
        
        reply = `❓ क्या आप यह appointment cancel करना चाहते हैं?\n\n👨‍⚕️ Doctor: ${appt.doctor_name}\n📅 Date: ${displayDate}\n⏰ Time: ${appt.time}\n\nYES / NO दर्ज करें`;
      }
    }

    /* ================= CHECK / VIEW APPOINTMENTS ================= */
    else if (context.intent === "check" || context.intent === "view") {
      const [appointments] = await db.query(
        `SELECT a.*, d.name as doctor_name 
         FROM appointments a
         JOIN doctors d ON a.doctor_id = d.id
         WHERE a.user_id = ? 
         ORDER BY a.date, a.time`,
        [userId]
      );

      if (appointments.length === 0) {
        reply = "📭 आपकी कोई appointments नहीं हैं";
      } else {
        reply = "📋 आपकी appointments:\n\n";
        appointments.forEach((apt, index) => {
          const displayDate = new Date(apt.date).toLocaleDateString('en-IN', {
            weekday: 'short',
            year: 'numeric',
            month: 'short',
            day: 'numeric'
          });
          reply += `${index + 1}. 👨‍⚕️ ${apt.doctor_name}\n   📅 ${displayDate} ⏰ ${apt.time}\n\n`;
        });
        reply += "क्या आप book, reschedule, या cancel करना चाहेंगे?";
      }
      await clearContext(userId);
    }

    /* ================= FALLBACK ================= */
    else {
      reply = "मैं आपकी कैसे मदद कर सकता हूँ? आप:\n✅ Book appointment\n🔄 Reschedule appointment\n❌ Cancel appointment\n📋 View appointments\n\nकर सकते हैं।";
    }

    await saveMessage(userId, "assistant", reply);
    res.json({ reply });

  } catch (err) {
    console.error("Chat error:", err);
    
    // Don't clear context on error - let user continue
    const errorReply = "❌ कुछ गलत हो गया। कृपया फिर से कोशिश करें या अपनी request दोहराएं।";
    
    try {
      await saveMessage(userId, "assistant", errorReply);
    } catch (saveErr) {
      console.error("Failed to save error message:", saveErr);
    }
    
    res.status(500).json({ reply: errorReply });
  }
});

export default router;