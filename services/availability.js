// import { db } from "../db.js";

// export async function isSlotAvailable(doctorId, date, time) {
//   const [rows] = await db.query(
//     `SELECT * FROM appointments
//      WHERE doctor_id = ?
//      AND date = ?
//      AND time = ?`,
//     [doctorId, date, time]
//   );

//   return rows.length === 0;
// }

// export async function getNextAvailableSlots(doctorId, date) {
//   const workingHours = [];
//   let hour = 10;

//   while (hour < 18) {
//     workingHours.push(`${hour.toString().padStart(2, "0")}:00`);
//     workingHours.push(`${hour.toString().padStart(2, "0")}:30`);
//     hour++;
//   }

//   const [booked] = await db.query(
//     `SELECT time FROM appointments
//      WHERE doctor_id = ? AND date = ?`,
//     [doctorId, date]
//   );

//   const bookedTimes = booked.map(b => b.time.slice(0, 5));

//   return workingHours.filter(t => !bookedTimes.includes(t)).slice(0, 3);
// }






import { db } from "../db.js";

export async function isSlotAvailable(doctorId, date, time) {
  const [rows] = await db.query(
    `SELECT id FROM appointments
     WHERE doctor_id = ?
     AND date = ?
     AND time = ?`,
    [doctorId, date, time]
  );

  return rows.length === 0;
}

export async function getNextAvailableSlots(doctorId, date) {
  const workingHours = [];
  let hour = 10;

  while (hour < 18) {
    workingHours.push(`${hour.toString().padStart(2, "0")}:00`);
    workingHours.push(`${hour.toString().padStart(2, "0")}:30`);
    hour++;
  }

  const [booked] = await db.query(
    `SELECT time FROM appointments
     WHERE doctor_id = ? AND date = ?`,
    [doctorId, date]
  );

  const bookedTimes = booked.map(b => b.time.slice(0, 5));
  return workingHours.filter(t => !bookedTimes.includes(t)).slice(0, 3);
}
