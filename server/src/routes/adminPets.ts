import { Router } from "express";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { auth, requireRole } from "../middleware/auth";

// แอดมินดูแลเฉพาะ "การอนุมัติเพิ่มสัตว์" และผู้ใช้ — ไม่ยุ่งกับคำขอรับเลี้ยง
import { validateIdParams } from "../lib/idParam";

const router = Router();
validateIdParams(router);
router.use(auth, requireRole("ADMIN"));

// GET /admin/pets/stats  การ์ดสถิติใน Dashboard
router.get("/stats", async (_req, res) => {
  const [pets, adopted, pendingPets, users] = await prisma.$transaction([
    prisma.pet.count({ where: { approval: "APPROVED" } }),
    prisma.pet.count({ where: { status: "ADOPTED" } }),
    prisma.pet.count({ where: { approval: "PENDING" } }),
    prisma.user.count(),
  ]);
  res.json({ pets, adopted, pendingPets, users });
});

// GET /admin/pets/stats/:type  รายละเอียดหลังการ์ดใน Dashboard (กดการ์ดแล้วเปิด popup)
//   type = pets (สัตว์ที่อนุมัติแล้ว) | adopted (ได้บ้านแล้ว) | pending (รออนุมัติ) | users (ผู้ใช้ทั้งหมด)
router.get("/stats/:type", async (req, res) => {
  const type = z.enum(["pets", "adopted", "pending", "users"]).safeParse(req.params.type);
  if (!type.success) return res.status(400).json({ message: "ประเภทข้อมูลไม่ถูกต้อง" });

  if (type.data === "users") {
    return res.json(await prisma.user.findMany({
      select: {
        id: true, name: true, email: true, phone: true, role: true, avatarUrl: true, province: true, createdAt: true,
        _count: { select: { pets: true, applications: true } },
      },
      orderBy: { createdAt: "desc" },
    }));
  }

  const where =
    type.data === "pets" ? { approval: "APPROVED" as const }
    : type.data === "adopted" ? { status: "ADOPTED" as const }
    : { approval: "PENDING" as const };

  res.json(await prisma.pet.findMany({
    where,
    include: {
      postedBy: { select: { id: true, name: true, phone: true, email: true } },
      // ผู้ที่ได้รับเลี้ยง = คำขอที่ถูกอนุมัติ
      applications: {
        where: { status: "APPROVED" },
        select: { reviewedAt: true, applicant: { select: { id: true, name: true, email: true, phone: true } } },
        take: 1,
      },
    },
    orderBy: { createdAt: "desc" },
  }));
});

// GET /admin/pets?approval=PENDING|APPROVED|REJECTED  (ไม่ใส่ = ทั้งหมด)
router.get("/", async (req, res) => {
  const approval = z.enum(["PENDING", "APPROVED", "REJECTED"]).optional().parse(req.query.approval || undefined);
  res.json(await prisma.pet.findMany({
    where: approval ? { approval } : {},
    include: { postedBy: { select: { name: true, email: true, phone: true } } },
    orderBy: { createdAt: "desc" },
  }));
});

// PATCH /admin/pets/:id  { approval: "APPROVED" | "REJECTED", reviewNote? }
router.patch("/:id", async (req, res) => {
  const { approval, reviewNote } = z.object({
    approval: z.enum(["APPROVED", "REJECTED"]), reviewNote: z.string().optional(),
  }).parse(req.body);
  const r = await prisma.pet.updateMany({
    where: { id: Number(req.params.id), approval: "PENDING" }, // พิจารณาได้เฉพาะที่ยังรอ
    data: { approval, reviewNote: reviewNote || null, reviewedAt: new Date() },
  });
  r.count ? res.json({ ok: true }) : res.status(409).json({ message: "รายการนี้ถูกพิจารณาไปแล้วหรือไม่พบ" });
});

export default router;
