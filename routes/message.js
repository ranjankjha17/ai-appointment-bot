import express from "express";
import axios from "axios";

const router = express.Router();


const sendTextMessage = async (req, res) => {
    try {
        const { to, message } = req.body;

        if (!to || !message) {
            return res.status(400).json({
                error: "to and message are required"
            });
        }

        const response = await axios.post(
            `https://graph.facebook.com/v19.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
            {
                messaging_product: "whatsapp",
                to,
                type: "text",
                text: {
                    body: message
                }
            },
            {
                headers: {
                    Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
                    "Content-Type": "application/json"
                }
            }
        );

        return res.status(200).json({
            success: true,
            data: response.data
        });
    } catch (error) {
        console.error("WhatsApp error:", error.response?.data || error.message);

        return res.status(500).json({
            success: false,
            error: error.response?.data || error.message
        });
    }
};


export const sendAppointmentConfirmation = async (req, res) => {
    try {
        const { phone, name, date, time, location } = req.body;

        if (!phone || !name || !date || !time) {
            return res.status(400).json({
                error: "phone, name, date, and time are required"
            });
        }

        const message = `✅ Appointment Confirmed!

👤 Name: ${name}
📅 Date: ${date}
⏰ Time: ${time}
📍 Location: ${location || "N/A"}

If you need to reschedule, reply *RESCHEDULE*
Thank you 🙏`;

        const response = await axios.post(
            `https://graph.facebook.com/v19.0/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`,
            {
                messaging_product: "whatsapp",
                to: phone,
                type: "text",
                text: { body: message }
            },
            {
                headers: {
                    Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`,
                    "Content-Type": "application/json"
                }
            }
        );

        res.json({
            success: true,
            whatsappResponse: response.data
        });

    } catch (error) {
        console.error("WhatsApp error:", error.response?.data || error.message);

        res.status(500).json({
            success: false,
            error: error.response?.data || error.message
        });
    }
};


router.post("/send-text", sendAppointmentConfirmation);

export default router;
