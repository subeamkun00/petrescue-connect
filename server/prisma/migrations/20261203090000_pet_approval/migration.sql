-- CreateEnum
CREATE TYPE "PetApproval" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- AlterTable: สัตว์ที่มีอยู่แล้วถือว่าอนุมัติแล้ว ส่วนสัตว์ที่เพิ่มใหม่จะเริ่มที่ PENDING
ALTER TABLE "Pet" ADD COLUMN "approval" "PetApproval" NOT NULL DEFAULT 'APPROVED',
ADD COLUMN "reviewNote" TEXT,
ADD COLUMN "reviewedAt" TIMESTAMP(3);
ALTER TABLE "Pet" ALTER COLUMN "approval" SET DEFAULT 'PENDING';

-- AlterTable: ศูนย์พักเลี้ยงเป็นผู้พิจารณาคำขอแทนแอดมิน
ALTER TABLE "Application" RENAME COLUMN "adminNote" TO "shelterNote";
