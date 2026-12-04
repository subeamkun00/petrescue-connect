import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { auth, requireRole } from "../middleware/auth";

import { validateIdParams } from "../lib/idParam";

const router = Router();
validateIdParams(router);
router.use(auth, requireRole("ADMIN"));

router.get("/", async (_req, res) => {
  res.json(await prisma.user.findMany({
    select: {
      id: true, email: true, name: true, phone: true, role: true, createdAt: true,
      _count: { select: { pets: true, applications: true } },
    },
    orderBy: { createdAt: "desc" },
  }));
});

router.patch("/:id/role", async (req, res) => {
  const { role } = z.object({ role: z.enum(["ADMIN", "SHELTER", "ADOPTER"]) }).parse(req.body);
  const id = Number(req.params.id);
  if (id === req.user!.id) return res.status(400).json({ message: "เปลี่ยน role ของตัวเองไม่ได้" });
  if (!(await prisma.user.findUnique({ where: { id } })))
    return res.status(404).json({ message: "ไม่พบผู้ใช้" });
  res.json(await prisma.user.update({ where: { id }, data: { role }, select: { id: true, role: true } }));
});

router.delete("/:id", async (req, res) => {
  const id = Number(req.params.id);
  if (id === req.user!.id) return res.status(400).json({ message: "ลบบัญชีของตัวเองไม่ได้" });
  const user = await prisma.user.findUnique({ where: { id }, include: { _count: { select: { pets: true } } } });
  if (!user) return res.status(404).json({ message: "ไม่พบผู้ใช้" });
  if (user._count.pets > 0)
    return res.status(409).json({ message: "ผู้ใช้นี้ยังมีสัตว์ที่โพสต์อยู่ กรุณาลบสัตว์ก่อน" });
  await prisma.user.delete({ where: { id } });
  res.status(204).end();
});

export default router;