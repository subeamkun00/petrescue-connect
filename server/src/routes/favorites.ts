import { Router } from "express";
import { prisma } from "../lib/prisma";
import { auth, requireRole } from "../middleware/auth";

import { validateIdParams } from "../lib/idParam";

const router = Router();
validateIdParams(router);
router.use(auth, requireRole("ADOPTER"));

// รายการสัตว์ที่ถูกใจ (ส่งกลับเป็น Pet[])
router.get("/", async (req, res) => {
  const favs = await prisma.favorite.findMany({
    where: { userId: req.user!.id }, include: { pet: true }, orderBy: { createdAt: "desc" },
  });
  res.json(favs.map((f) => f.pet));
});

router.post("/:petId", async (req, res) => {
  const petId = Number(req.params.petId);
  const userId = req.user!.id;
  if (!(await prisma.pet.findUnique({ where: { id: petId } })))
    return res.status(404).json({ message: "ไม่พบสัตว์ตัวนี้" });
  await prisma.favorite.upsert({
    where: { userId_petId: { userId, petId } }, update: {}, create: { userId, petId },
  });
  res.status(201).json({ ok: true });
});

router.delete("/:petId", async (req, res) => {
  await prisma.favorite.deleteMany({ where: { userId: req.user!.id, petId: Number(req.params.petId) } });
  res.status(204).end();
});

export default router;