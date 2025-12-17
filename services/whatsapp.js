import axios from "axios";

const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;

// export async function sendWhatsApp(to, message) {
//   console.log("phone no",to)
//   try {
//     await axios.post(
//       `https://graph.facebook.com/v18.0/${PHONE_NUMBER_ID}/messages`,
//       {
//         messaging_product: "whatsapp",
//         to,
//         type: "text",
//         text: { body: message }
//       },
//       {
//         headers: {
//           Authorization: `Bearer ${WHATSAPP_TOKEN}`,
//           "Content-Type": "application/json"
//         }
//       }
//     );
//   } catch (err) {
//     console.error("WhatsApp error:", err.response?.data || err.message);
//   }
// }


export async function sendWhatsApp(to, message) {
  // normalize phone number
  let phone = String(to).trim();

  // remove +, spaces, dashes
  phone = phone.replace(/[^\d]/g, "");

  // add India country code if missing
  if (!phone.startsWith("91")) {
    phone = `91${phone}`;
  }

  console.log("WhatsApp phone:", phone);

  try {
    await axios.post(
      `https://graph.facebook.com/v22.0/${PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: phone,
        type: "text",
        text: { body: message }
      },
      {
        headers: {
          Authorization: `Bearer ${WHATSAPP_TOKEN}`,
          "Content-Type": "application/json"
        }
      }
    );
  } catch (error) {
    console.error(
      "WhatsApp error:",
      error.response?.data || error.message
    );
    throw error;
  }
}
