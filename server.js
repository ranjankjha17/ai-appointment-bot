import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import chatRoutes from "./routes/chat.js";
import messageRoutes from "./routes/message.js";
import auth from "./routes/auth.js";
import "./cron/reminderCron.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.use("/api/auth", auth);
app.use("/api/chat", chatRoutes);
app.use("/api/whatsapp",messageRoutes)

app.listen(5000, () => {
  console.log("Backend running on http://localhost:5000");
});
