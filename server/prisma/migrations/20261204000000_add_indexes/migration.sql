-- CreateIndex
CREATE INDEX "Pet_postedById_idx" ON "Pet"("postedById");

-- CreateIndex
CREATE INDEX "Pet_approval_status_species_idx" ON "Pet"("approval", "status", "species");

-- CreateIndex
CREATE INDEX "Application_applicantId_idx" ON "Application"("applicantId");

-- CreateIndex
CREATE INDEX "Favorite_petId_idx" ON "Favorite"("petId");

-- กันอนุมัติซ้ำ: สัตว์ 1 ตัวมีใบสมัครสถานะ APPROVED ได้ไม่เกิน 1 ใบ
-- (partial unique index เขียนใน schema.prisma ไม่ได้ จึงใส่เป็น SQL ตรงนี้)
-- ถ้า migrate แล้วฟ้องว่า duplicate แปลว่ามีข้อมูลเก่าที่ APPROVED ซ้ำ ต้องแก้ข้อมูลก่อน
CREATE UNIQUE INDEX "Application_one_approved_per_pet"
  ON "Application"("petId") WHERE "status" = 'APPROVED';
