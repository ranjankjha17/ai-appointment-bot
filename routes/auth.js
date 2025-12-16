import express from "express";
import { db } from "../db.js";
import { generateToken } from "../utils/jwt.js";

const router = express.Router();

router.post("/login", async (req, res) => {
  const { phone } = req.body;

  let [rows] = await db.query(
    "SELECT * FROM users WHERE phone = ?",
    [phone]
  );

  let user = rows[0];

  if (!user) {
    const [r] = await db.query(
      "INSERT INTO users (phone) VALUES (?)",
      [phone]
    );
    user = { id: r.insertId, phone };
  }

  const token = generateToken({ id: user.id, phone });
  res.json({ token });
});

export default router;
