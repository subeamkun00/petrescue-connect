import { Router } from "express";
import bcrypt from "bcryptjs";
import fs from "fs";
import path from "path";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { auth } from "../middleware/auth";
import { imageUpload, UPLOAD_DIR } from "../lib/uploads";

// โปรไฟล์ของ user ทุก role (ADMIN / SHELTER / ADOPTER) — ทุก route ต้อง login
const router = Router();
router.use(auth);

const select = {
  id: true, email: true, name: true, phone: true, role: true,
  avatarUrl: true, bio: true, province: true, createdAt: true,
  _count: { select: { pets: true, applications: true, favorites: true } },
} as const;

// ลบไฟล์รูปเก่าเฉพาะที่เก็บอยู่ใน server/uploads (กัน path traversal ด้วย basename)
function removeLocalFile(url?: string | null) {
  if (!url || !url.includes("/uploads/")) return;
  const file = path.join(UPLOAD_DIR, path.basename(url));
  fs.promises.unlink(file).catch(() => {});
}

// GET /profile/me
router.get("/me", async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.user!.id }, select });
  user ? res.json(user) : res.status(404).json({ message: "ไม่พบผู้ใช้" });
});

// PUT /profile/me  { name, phone, province, bio }
router.put("/me", async (req, res) => {
  const d = z.object({
    name: z.string().trim().min(1, "กรุณากรอกชื่อ").max(100),
    phone: z.string().trim().max(30).nullish(),
    province: z.string().trim().max(100).nullish(),
    bio: z.string().trim().max(500).nullish(),
  }).parse(req.body);
  res.json(await prisma.user.update({
    where: { id: req.user!.id },
    data: { name: d.name, phone: d.phone || null, province: d.province || null, bio: d.bio || null },
    select,
  }));
});

// POST /profile/avatar  (multipart, field "avatar")
router.post("/avatar", imageUpload.single("avatar"), async (req, res) => {
  if (!req.file) return res.status(400).json({ message: "กรุณาเลือกรูป" });
  const base = process.env.PUBLIC_URL ?? `${req.protocol}://${req.get("host")}`;
  const old = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { avatarUrl: true } });
  const user = await prisma.user.update({
    where: { id: req.user!.id }, data: { avatarUrl: `${base}/uploads/${req.file.filename}` }, select,
  });
  removeLocalFile(old?.avatarUrl);
  res.json(user);
});

// DELETE /profile/avatar
router.delete("/avatar", async (req, res) => {
  const old = await prisma.user.findUnique({ where: { id: req.user!.id }, select: { avatarUrl: true } });
  const user = await prisma.user.update({ where: { id: req.user!.id }, data: { avatarUrl: null }, select });
  removeLocalFile(old?.avatarUrl);
  res.json(user);
});

// PATCH /profile/password  { currentPassword, newPassword }
router.patch("/password", async (req, res) => {
  const d = z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(6, "รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร"),
  }).parse(req.body);
  const user = await prisma.user.findUnique({ where: { id: req.user!.id } });
  if (!user || !(await bcrypt.compare(d.currentPassword, user.password)))
    return res.status(400).json({ message: "รหัสผ่านปัจจุบันไม่ถูกต้อง" });
  await prisma.user.update({ where: { id: user.id }, data: { password: await bcrypt.hash(d.newPassword, 10) } });
  res.json({ ok: true });
});

export default router;
