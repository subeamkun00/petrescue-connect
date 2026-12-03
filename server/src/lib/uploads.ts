import multer from "multer";
import path from "path";
import fs from "fs";
import { randomUUID } from "crypto";

// โฟลเดอร์เก็บรูป: server/uploads
export const UPLOAD_DIR = path.resolve(__dirname, "../../uploads");
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// ใช้นามสกุลจาก mimetype เอง ไม่เชื่อชื่อไฟล์ที่ผู้ใช้ส่งมา
const EXT: Record<string, string> = {
  "image/jpeg": ".jpg", "image/png": ".png", "image/webp": ".webp", "image/gif": ".gif",
};

export const imageUpload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (_req, file, cb) => cb(null, randomUUID() + EXT[file.mimetype]),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 5 }, // 5 MB ต่อรูป, สูงสุด 5 รูป
  fileFilter: (_req, file, cb) =>
    Object.hasOwn(EXT, file.mimetype) ? cb(null, true) : cb(new Error("INVALID_IMAGE_TYPE")),
});