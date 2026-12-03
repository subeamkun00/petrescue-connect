# 🐾 PetRescue Connect

เว็บแพลตฟอร์มเชื่อมต่อศูนย์พักพิงสัตว์กับผู้ที่ต้องการรับเลี้ยงสัตว์ ศูนย์พักพิงลงประกาศสัตว์ ผู้รับเลี้ยงค้นหา กดถูกใจ และยื่นใบสมัครรับเลี้ยงได้ โดยมีแอดมินคอยตรวจสอบประกาศและดูแลระบบ

## ✨ ฟีเจอร์หลัก

**ทุกคน (ไม่ต้องล็อกอิน)**
- ดูรายการสัตว์ ค้นหา/กรอง และดูรายละเอียดสัตว์แต่ละตัว

**ผู้รับเลี้ยง (ADOPTER)**
- ยื่นใบสมัครรับเลี้ยง และยกเลิกใบสมัครได้
- บันทึกสัตว์ที่ถูกใจ (Favorites)
- ดูสถานะใบสมัครของตัวเอง

**ศูนย์พักพิง (SHELTER)**
- ลงประกาศ แก้ไข ลบ และอัปโหลดรูปสัตว์ (สูงสุด 5 รูป, ไม่เกิน 5 MB ต่อรูป)
- ดูใบสมัครที่เข้ามา ดูโปรไฟล์ผู้สมัคร และอนุมัติ/ปฏิเสธพร้อมหมายเหตุ

**แอดมิน (ADMIN)**
- แดชบอร์ดสถิติ
- อนุมัติ/ปฏิเสธประกาศสัตว์ก่อนแสดงบนเว็บ
- จัดการผู้ใช้ (เปลี่ยนบทบาท / ลบผู้ใช้)

**ทั่วไป**
- สมัครสมาชิก / เข้าสู่ระบบด้วย JWT
- แก้ไขโปรไฟล์ อัปโหลดรูปโปรไฟล์ และเปลี่ยนรหัสผ่าน

## 🛠 เทคโนโลยีที่ใช้

| ส่วน | เทคโนโลยี |
|------|-----------|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router, TanStack Query, Zustand, Axios |
| Backend | Node.js, Express 5, TypeScript (รันด้วย tsx), Zod, JWT, bcryptjs, Multer |
| Database | PostgreSQL + Prisma ORM 7 (driver adapter `pg`) |

## 📁 โครงสร้างโปรเจกต์

```
petrescue-connect/
├── client/                # Frontend (React + Vite)
│   └── src/
│       ├── api/           # axios instance (แนบ JWT อัตโนมัติ)
│       ├── components/    # Navbar, ProtectedRoute, FavoriteButton, Avatar
│       ├── pages/         # หน้าต่าง ๆ แยกตามบทบาท
│       └── store/         # Zustand (auth)
└── server/                # Backend (Express + Prisma)
    ├── prisma/
    │   ├── schema.prisma  # โมเดล: User, Pet, Application, Favorite
    │   ├── migrations/
    │   └── seed.ts        # ข้อมูลตัวอย่าง
    └── src/
        ├── routes/        # auth, pets, applications, favorites, profile, adminPets, users
        ├── middleware/    # auth + role guard
        └── lib/           # prisma client, ตัวอัปโหลดรูป
```

## ✅ สิ่งที่ต้องมี

- [Node.js](https://nodejs.org/) (แนะนำเวอร์ชัน LTS ล่าสุด) และ npm
- ฐานข้อมูล PostgreSQL (ติดตั้งในเครื่อง หรือใช้บริการคลาวด์ เช่น Supabase / Neon)
- Git

## 🚀 วิธีติดตั้งและรันในเครื่อง

### 1) โคลนโปรเจกต์

```bash
git clone https://github.com/<your-username>/petrescue-connect.git
cd petrescue-connect
```

### 2) ตั้งค่า Backend

```bash
cd server
npm install
cp .env.example .env      # แล้วแก้ค่าในไฟล์ .env (ดูตารางด้านล่าง)
```

| ตัวแปร | คำอธิบาย |
|--------|----------|
| `PORT` | พอร์ตของ API (ค่าเริ่มต้น 3000) |
| `CLIENT_URL` | URL ของ frontend สำหรับ CORS เช่น `http://localhost:5173` |
| `JWT_SECRET` | คีย์ลับสำหรับเซ็น JWT (ตั้งเป็นสตริงสุ่มยาว ๆ) |
| `DATABASE_URL` | connection string ของ PostgreSQL |
| `DIRECT_URL` | connection string ตรง (ใช้กับ migrate; ถ้าไม่ใช้ connection pooler ใส่ค่าเดียวกับ `DATABASE_URL`) |

สร้าง Prisma Client, สร้างตาราง และใส่ข้อมูลตัวอย่าง:

```bash
npx prisma generate --config prisma7.config.ts
npx prisma migrate deploy --config prisma7.config.ts
npm run seed
```

> ⚠️ `npm run seed` จะ **ลบข้อมูลผู้ใช้ สัตว์ และใบสมัครทั้งหมด** ก่อนใส่ข้อมูลตัวอย่าง ใช้เฉพาะตอนพัฒนา ห้ามรันกับฐานข้อมูลจริง

รันเซิร์ฟเวอร์:

```bash
npm run dev
```

API จะรันที่ `http://localhost:3000`

### 3) ตั้งค่า Frontend

เปิดเทอร์มินัลอีกหน้าต่าง:

```bash
cd client
npm install
cp .env.example .env      # ตั้ง VITE_API_URL ให้ชี้ไปที่ API
npm run dev
```

เปิดเบราว์เซอร์ที่ URL ที่ Vite แสดง (ปกติคือ `http://localhost:5173`)

## 🔑 บัญชีทดลอง (จาก seed)

รหัสผ่านทุกบัญชี: `password123`

| บทบาท | อีเมล |
|-------|-------|
| ADMIN | admin@petrescue.test |
| SHELTER | shelter1@petrescue.test, shelter2@petrescue.test |
| ADOPTER | somchai@petrescue.test, somying@petrescue.test, adopter3@petrescue.test |

## 🔌 API Endpoints (สรุป)

| กลุ่ม | Path | หมายเหตุ |
|-------|------|----------|
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me` | สมัครได้เฉพาะบทบาท ADOPTER / SHELTER |
| Pets | `GET /pets`, `GET /pets/:id`, `GET /pets/stats`, `GET /pets/mine` | |
| Pets (จัดการ) | `POST /pets`, `PUT /pets/:id`, `DELETE /pets/:id`, `POST /pets/upload` | SHELTER, ADMIN |
| Applications | `POST /applications`, `GET /applications/me`, `PATCH /applications/:id/cancel` | ADOPTER |
| Applications (ศูนย์) | `GET /applications/incoming`, `GET /applications/applicants/:userId`, `PATCH /applications/:id/review` | SHELTER |
| Favorites | `GET /favorites`, `POST /favorites/:petId`, `DELETE /favorites/:petId` | |
| Profile | `GET/PUT /profile/me`, `POST/DELETE /profile/avatar`, `PATCH /profile/password` | |
| Admin | `/admin/pets/*`, `/admin/users/*` | ADMIN |

## 🗂 ข้อมูลและสถานะ

- **บทบาท:** `ADMIN`, `SHELTER`, `ADOPTER`
- **สถานะสัตว์:** `AVAILABLE`, `PENDING`, `ADOPTED`
- **การอนุมัติประกาศ:** `PENDING`, `APPROVED`, `REJECTED`
- **สถานะใบสมัคร:** `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED`

## 📝 หมายเหตุ

- รูปที่อัปโหลดถูกเก็บในโฟลเดอร์ `server/uploads` (ไม่ถูกอัปโหลดขึ้น Git)
- อย่า commit ไฟล์ `.env` เด็ดขาด — ใช้ `.env.example` เป็นแม่แบบแทน

## 📄 License

กำหนด license ตามที่ต้องการ (เช่น MIT) แล้วเพิ่มไฟล์ `LICENSE` ในโปรเจกต์
