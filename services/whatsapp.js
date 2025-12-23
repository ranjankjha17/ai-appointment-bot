import axios from "axios";

const WHATSAPP_TOKEN = process.env.WHATSAPP_TOKEN;
const PHONE_NUMBER_ID = process.env.WHATSAPP_PHONE_NUMBER_ID;


export async function sendWhatsApp(to, message) {
  let phone = String(to).trim();
  phone = phone.replace(/[^\d]/g, "");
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
