import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { auth } from "../middleware/auth";

const router = Router();
const sign = (u: { id: number; role: string }) =>
  jwt.sign({ id: u.id, role: u.role }, process.env.JWT_SECRET!, { expiresIn: "7d" });
const pub = (u: { id: number; name: string; role: string; avatarUrl: string | null }) =>
  ({ id: u.id, name: u.name, role: u.role, avatarUrl: u.avatarUrl });

router.post("/register", async (req, res) => {
  const d = z.object({
    email: z.string().email(), password: z.string().min(6), name: z.string().min(1),
    phone: z.string().optional(), role: z.enum(["ADOPTER", "SHELTER"]).default("ADOPTER"),
  }).parse(req.body);
  if (await prisma.user.findUnique({ where: { email: d.email } }))
    return res.status(409).json({ message: "อีเมลนี้ถูกใช้แล้ว" });
  const user = await prisma.user.create({ data: { ...d, password: await bcrypt.hash(d.password, 10) } });
  res.status(201).json({ token: sign(user), user: pub(user) });
});

router.post("/login", async (req, res) => {
  const { email, password } = z.object({ email: z.string(), password: z.string() }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.password)))
    return res.status(401).json({ message: "อีเมลหรือรหัสผ่านไม่ถูกต้อง" });
  res.json({ token: sign(user), user: pub(user) });
});

// ใช้ตรวจ token ตอนเปิดเว็บใหม่
router.get("/me", auth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  user ? res.json(pub(user)) : res.status(404).json({ message: "ไม่พบผู้ใช้" });
});



export default router;