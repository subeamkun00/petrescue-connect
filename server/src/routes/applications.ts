import { Router } from "express";
import { z } from "zod";
import { Prisma } from "../generated/prisma/client";
import { prisma } from "../lib/prisma";
import { auth, requireRole } from "../middleware/auth";

import { validateIdParams } from "../lib/idParam";

const router = Router();
validateIdParams(router);

// ===== Adopter =====
router.post("/", auth, requireRole("ADOPTER"), async (req, res) => {
  const d = z.object({
    petId: z.number().int(), reason: z.string().min(10),
    housingType: z.string().min(1), hasExperience: z.boolean(),
  }).parse(req.body);

  const pet = await prisma.pet.findUnique({ where: { id: d.petId } });
  if (!pet || pet.approval !== "APPROVED" || pet.status !== "AVAILABLE")
    return res.status(400).json({ message: "สัตว์ตัวนี้ไม่พร้อมให้รับเลี้ยงแล้ว" });
  try {
    const app = await prisma.application.create({ data: { ...d, applicantId: req.user!.id } });
    res.status(201).json(app);
  } catch {
    res.status(409).json({ message: "คุณเคยยื่นคำขอสัตว์ตัวนี้แล้ว" }); // ชน @@unique
  }
});

router.get("/me", auth, async (req, res) => {
  res.json(await prisma.application.findMany({
    where: { applicantId: req.user!.id }, include: { pet: true }, orderBy: { createdAt: "desc" },
  }));
});

router.patch("/:id/cancel", auth, requireRole("ADOPTER"), async (req, res) => {
  const r = await prisma.application.updateMany({
    where: { id: Number(req.params.id), applicantId: req.user!.id, status: "PENDING" },
    data: { status: "CANCELLED" },
  });
  r.count ? res.json({ ok: true }) : res.status(400).json({ message: "ยกเลิกไม่ได้" });
});

// Shelter: คำขอที่เข้ามาหาสัตว์ของตัวเอง
router.get("/incoming", auth, requireRole("SHELTER"), async (req, res) => {
  res.json(await prisma.application.findMany({
    where: { pet: { postedById: req.user!.id } },
    include: { pet: true, applicant: { select: { id: true, name: true, email: true, phone: true, avatarUrl: true } } },
    orderBy: { createdAt: "desc" },
  }));
});

// Shelter: ดูโปรไฟล์ผู้ขอรับเลี้ยง — เฉพาะคนที่เคยยื่นคำขอสัตว์ของศูนย์ตัวเองเท่านั้น (กันดูข้อมูลคนอื่นมั่ว)
router.get("/applicants/:userId", auth, requireRole("SHELTER"), async (req, res) => {
  const userId = Number(req.params.userId);
  if (!Number.isInteger(userId)) return res.status(400).json({ message: "รหัสผู้ใช้ไม่ถูกต้อง" });

  // คำขอทั้งหมดของคนนี้ที่ยื่นมาหาสัตว์ของศูนย์นี้
  const applications = await prisma.application.findMany({
    where: { applicantId: userId, pet: { postedById: req.user!.id } },
    include: { pet: { select: { id: true, name: true, species: true, imageUrls: true } } },
    orderBy: { createdAt: "desc" },
  });
  if (!applications.length) return res.status(404).json({ message: "ไม่พบผู้ขอรับเลี้ยงรายนี้" });

  const [applicant, stats] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, phone: true, avatarUrl: true, bio: true, province: true, createdAt: true },
    }),
    // ประวัติรวมทุกศูนย์ (นับอย่างเดียว ไม่เปิดเผยว่าขอสัตว์ตัวไหน)
    prisma.application.groupBy({ by: ["status"], where: { applicantId: userId }, _count: true }),
  ]);
  if (!applicant) return res.status(404).json({ message: "ไม่พบผู้ใช้" });

  const count = (st: string) => stats.find((x) => x.status === st)?._count ?? 0;
  res.json({
    applicant,
    history: {
      total: stats.reduce((n, x) => n + x._count, 0),
      approved: count("APPROVED"), rejected: count("REJECTED"), pending: count("PENDING"),
    },
    applications,
  });
});

// Shelter: เป็นผู้อนุมัติ/ปฏิเสธคำขอรับเลี้ยงของสัตว์ที่ตัวเองโพสต์
router.patch("/:id/review", auth, requireRole("SHELTER"), async (req, res) => {
  const { status, shelterNote } = z.object({
    status: z.enum(["APPROVED", "REJECTED"]), shelterNote: z.string().optional(),
  }).parse(req.body);
  const id = Number(req.params.id);

  try {
    const result = await prisma.$transaction(async (tx) => {
      const app = await tx.application.findUnique({ where: { id }, include: { pet: true } });
      if (!app || app.pet.postedById !== req.user!.id) throw new Error("NOT_FOUND");
      if (app.status !== "PENDING") throw new Error("NOT_PENDING");

      const updated = await tx.application.update({
        where: { id }, data: { status, shelterNote: shelterNote || null, reviewedAt: new Date() },
      });
      if (status === "APPROVED") {
        await tx.pet.update({ where: { id: app.petId }, data: { status: "ADOPTED" } });
        await tx.application.updateMany({
          where: { petId: app.petId, id: { not: id }, status: "PENDING" },
          data: { status: "REJECTED", shelterNote: "สัตว์ตัวนี้ได้บ้านใหม่แล้ว", reviewedAt: new Date() },
        });
      }
      return updated;
    });
    res.json(result);
  } catch (e) {
    if (e instanceof Error && e.message === "NOT_FOUND") return res.status(404).json({ message: "ไม่พบคำขอนี้" });
    if (e instanceof Error && e.message === "NOT_PENDING") return res.status(409).json({ message: "คำขอนี้ถูกพิจารณาไปแล้ว" });
    // อนุมัติพร้อมกัน 2 คำขอของสัตว์ตัวเดียว: unique index ใน DB กันไว้ (ดู migration add_indexes)
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return res.status(409).json({ message: "สัตว์ตัวนี้มีผู้ได้รับอนุมัติแล้ว" });
    }
    throw e;
  }
});

export default router;
