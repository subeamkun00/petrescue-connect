import { Router } from "express";
import { Prisma, Species, Size, Gender, PetStatus } from "../generated/prisma/client";
import { z } from "zod";
import { prisma } from "../lib/prisma";
import { auth, optionalAuth, requireRole } from "../middleware/auth";
import { imageUpload } from "../lib/uploads";

import { validateIdParams } from "../lib/idParam";

const router = Router();
validateIdParams(router);

// GET /pets?search=&species=&size=&gender=&province=&vaccinated=&minAge=&maxAge=&status=&sort=&page=
router.get("/", async (req, res) => {
  const q = req.query as Record<string, string | undefined>;
  // ตรวจค่า enum ก่อน ไม่เช่นนั้น Prisma จะ error เป็น 500
  const invalid = (q.species && !(q.species in Species)) || (q.size && !(q.size in Size)) ||
    (q.gender && !(q.gender in Gender)) || (q.status && !(q.status in PetStatus));
  if (invalid) return res.status(400).json({ message: "ค่า filter ไม่ถูกต้อง" });
  const page = Math.max(Number(q.page) || 1, 1);
  const take = 12;

  const where: Prisma.PetWhereInput = {
    approval: "APPROVED", // หน้าสาธารณะเห็นเฉพาะสัตว์ที่แอดมินอนุมัติแล้ว
    status: (q.status as PetStatus) || "AVAILABLE",
    ...(q.species && { species: q.species as Species }),
    ...(q.size && { size: q.size as Size }),
    ...(q.gender && { gender: q.gender as Gender }),
    ...(q.province && { province: q.province }),
    ...(q.vaccinated === "true" && { isVaccinated: true }),
    ...((q.minAge || q.maxAge) && {
      ageMonths: { gte: q.minAge ? Number(q.minAge) : undefined, lte: q.maxAge ? Number(q.maxAge) : undefined },
    }),
    ...(q.search && {
      OR: [
        { name: { contains: q.search, mode: "insensitive" } },
        { breed: { contains: q.search, mode: "insensitive" } },
        { description: { contains: q.search, mode: "insensitive" } },
      ],
    }),
  };

  const orderBy: Prisma.PetOrderByWithRelationInput =
    q.sort === "age" ? { ageMonths: "asc" } : { createdAt: "desc" };

  const [items, total] = await prisma.$transaction([
    prisma.pet.findMany({ where, orderBy, skip: (page - 1) * take, take }),
    prisma.pet.count({ where }),
  ]);
  res.json({ items, total, page, totalPages: Math.ceil(total / take) });
});

// ต้องอยู่ก่อน "/:id" ไม่เช่นนั้น "mine" จะถูกมองเป็นค่า id
router.get("/mine", auth, requireRole("SHELTER", "ADMIN"), async (req, res) => {
  const where = req.user!.role === "ADMIN" ? {} : { postedById: req.user!.id };
  res.json(await prisma.pet.findMany({ where, orderBy: { createdAt: "desc" } }));
});

// หน้า Home ใช้ (ต้องอยู่ก่อน "/:id")
router.get("/stats", async (_req, res) => {
  const [available, adopted] = await prisma.$transaction([
    prisma.pet.count({ where: { approval: "APPROVED", status: "AVAILABLE" } }),
    prisma.pet.count({ where: { approval: "APPROVED", status: "ADOPTED" } }),
  ]);
  res.json({ available, adopted });
});

router.get("/:id", optionalAuth, async (req, res) => {
  const pet = await prisma.pet.findUnique({
    where: { id: Number(req.params.id) },
    include: { postedBy: { select: { name: true, phone: true } } },
  });
  if (!pet) return res.status(404).json({ message: "ไม่พบสัตว์ตัวนี้" });
  // สัตว์ที่ยังไม่อนุมัติ ดูได้เฉพาะเจ้าของโพสต์และแอดมิน
  const canSeeDraft = req.user && (req.user.role === "ADMIN" || req.user.id === pet.postedById);
  if (pet.approval !== "APPROVED" && !canSeeDraft) return res.status(404).json({ message: "ไม่พบสัตว์ตัวนี้" });
  res.json(pet);
});

const petSchema = z.object({
  name: z.string().min(1), species: z.nativeEnum(Species), breed: z.string().optional(),
  ageMonths: z.number().int().min(0), gender: z.nativeEnum(Gender), size: z.nativeEnum(Size),
  isVaccinated: z.boolean().default(false), isNeutered: z.boolean().default(false),
  healthNotes: z.string().optional(), description: z.string().min(1),
  province: z.string().min(1), imageUrls: z.array(z.string().url()).default([]),
});

// POST /pets/upload  (multipart, field "images") -> { urls: [...] }
router.post("/upload", auth, requireRole("SHELTER", "ADMIN"), imageUpload.array("images", 5), (req, res) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  const base = process.env.PUBLIC_URL ?? `${req.protocol}://${req.get("host")}`;
  res.json({ urls: files.map((f) => `${base}/uploads/${f.filename}`) });
});

router.post("/", auth, requireRole("SHELTER", "ADMIN"), async (req, res) => {
  // ศูนย์พักเลี้ยงโพสต์แล้วต้องรอแอดมินอนุมัติ ส่วนแอดมินโพสต์เองถือว่าอนุมัติทันที
  const isAdmin = req.user!.role === "ADMIN";
  const pet = await prisma.pet.create({
    data: {
      ...petSchema.parse(req.body), postedById: req.user!.id,
      approval: isAdmin ? "APPROVED" : "PENDING", reviewedAt: isAdmin ? new Date() : null,
    },
  });
  res.status(201).json(pet);
});

router.delete("/:id", auth, requireRole("SHELTER", "ADMIN"), async (req, res) => {
  const pet = await prisma.pet.findUnique({ where: { id: Number(req.params.id) } });
  if (!pet) return res.status(404).json({ message: "ไม่พบสัตว์ตัวนี้" });
  if (req.user!.role !== "ADMIN" && pet.postedById !== req.user!.id)
    return res.status(403).json({ message: "ลบได้เฉพาะโพสต์ของตัวเอง" });
  await prisma.pet.delete({ where: { id: pet.id } });
  res.status(204).end();
});
router.put("/:id", auth, requireRole("SHELTER", "ADMIN"), async (req, res) => {
  const pet = await prisma.pet.findUnique({ where: { id: Number(req.params.id) } });
  if (!pet) return res.status(404).json({ message: "ไม่พบสัตว์ตัวนี้" });
  if (req.user!.role !== "ADMIN" && pet.postedById !== req.user!.id)
    return res.status(403).json({ message: "แก้ไขได้เฉพาะโพสต์ของตัวเอง" });
  // ถ้าถูกปฏิเสธแล้วศูนย์แก้ไขข้อมูล ถือเป็นการส่งขออนุมัติใหม่
  const resubmit = req.user!.role !== "ADMIN" && pet.approval === "REJECTED";
  res.json(await prisma.pet.update({
    where: { id: pet.id },
    data: { ...petSchema.partial().parse(req.body), ...(resubmit && { approval: "PENDING", reviewNote: null, reviewedAt: null }) },
  }));
});

export default router;