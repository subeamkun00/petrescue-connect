import "dotenv/config";
import { Pool } from "pg";
import { PrismaPg } from "@prisma/adapter-pg";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";

const prisma = new PrismaClient({
  adapter: new PrismaPg(new Pool({ connectionString: process.env.DATABASE_URL })),
});

async function main() {
  await prisma.application.deleteMany();
  await prisma.pet.deleteMany();
  await prisma.user.deleteMany();

  const password = await bcrypt.hash("password123", 10);
  const mk = (email: string, name: string, role: "ADMIN" | "SHELTER" | "ADOPTER") =>
    prisma.user.create({ data: { email, name, role, password } });

  await mk("admin@petrescue.test", "Admin", "ADMIN");
  const s1 = await mk("shelter1@petrescue.test", "บ้านพักใจ เชียงใหม่", "SHELTER");
  const s2 = await mk("shelter2@petrescue.test", "ศูนย์พักพิงสุนัขกรุงเทพ", "SHELTER");
  const a1 = await mk("somchai@petrescue.test", "สมชาย ใจดี", "ADOPTER");
  const a2 = await mk("somying@petrescue.test", "สมหญิง รักสัตว์", "ADOPTER");
  await mk("adopter3@petrescue.test", "มานะ อดทน", "ADOPTER");

  const img = (n: number) => `https://picsum.photos/seed/pet${n}/600/450`;
  const base = { isVaccinated: true, isNeutered: false, description: "ขี้อ้อน เข้ากับคนและสัตว์อื่นได้ดี", imageUrls: [] as string[] };
  const data = [
    { name: "ถั่วแดง", species: "DOG", ageMonths: 8, gender: "MALE", size: "MEDIUM", province: "เชียงใหม่", postedById: s1.id },
    { name: "มะลิ", species: "CAT", ageMonths: 14, gender: "FEMALE", size: "SMALL", province: "กรุงเทพมหานคร", postedById: s2.id },
    { name: "บิ๊กบอส", species: "DOG", ageMonths: 60, gender: "MALE", size: "LARGE", province: "ขอนแก่น", postedById: s1.id, isNeutered: true },
    { name: "ปุยฝ้าย", species: "RABBIT", ageMonths: 10, gender: "FEMALE", size: "SMALL", province: "ภูเก็ต", postedById: s2.id },
    { name: "ส้มโอ", species: "CAT", ageMonths: 3, gender: "UNKNOWN", size: "SMALL", province: "เชียงใหม่", postedById: s1.id, isVaccinated: false },
    { name: "ลูกนก", species: "BIRD", ageMonths: 24, gender: "UNKNOWN", size: "SMALL", province: "กรุงเทพมหานคร", postedById: s2.id },
  ] as const;

  const pets = [];
  for (const [i, p] of data.entries())
    pets.push(await prisma.pet.create({ data: { ...base, ...p, approval: "APPROVED", imageUrls: [img(i + 1), img(i + 11)] } }));

  const app = (petId: number, applicantId: number, status: "PENDING" | "APPROVED" | "REJECTED") =>
    prisma.application.create({ data: { petId, applicantId, status, reason: "อยากมีเพื่อนในบ้านและพร้อมดูแลตลอดชีวิต", housingType: "บ้านเดี่ยว", hasExperience: true } });

  // สัตว์ที่รอแอดมินอนุมัติ (ไว้ลองหน้าอนุมัติสัตว์)
  await prisma.pet.create({ data: { ...base, name: "น้ำตาล", species: "DOG", ageMonths: 5, gender: "FEMALE", size: "SMALL", province: "เชียงใหม่", postedById: s1.id, approval: "PENDING", imageUrls: [img(21)] } });

  await app(pets[0].id, a1.id, "PENDING");
  await app(pets[0].id, a2.id, "PENDING");
  await app(pets[1].id, a1.id, "REJECTED");
  await app(pets[2].id, a2.id, "APPROVED");
  await prisma.pet.update({ where: { id: pets[2].id }, data: { status: "ADOPTED" } });
  console.log("Seed complete");
}

main().finally(() => prisma.$disconnect());