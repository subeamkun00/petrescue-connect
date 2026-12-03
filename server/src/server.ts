import "dotenv/config";
import express, { Request, Response, NextFunction } from "express";
import cors from "cors";
import { ZodError } from "zod";
import multer from "multer";
import { UPLOAD_DIR } from "./lib/uploads";
import authRoutes from "./routes/auth";
import petRoutes from "./routes/pets";
import appRoutes from "./routes/applications";
import adminPetRoutes from "./routes/adminPets";
import userRoutes from "./routes/users";
import favoriteRoutes from "./routes/favorites";
import profileRoutes from "./routes/profile";  

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());
app.use("/uploads", express.static(UPLOAD_DIR)); // เสิร์ฟรูปที่อัปโหลด

app.use("/auth", authRoutes);
app.use("/pets", petRoutes);
app.use("/applications", appRoutes);
app.use("/admin/pets", adminPetRoutes);
app.use("/admin/users", userRoutes);
app.use("/favorites", favoriteRoutes);
app.use("/profile", profileRoutes); 

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (err instanceof ZodError) return res.status(400).json({ message: "ข้อมูลไม่ถูกต้อง", issues: err.issues });
  if (err instanceof multer.MulterError)
    return res.status(400).json({ message: err.code === "LIMIT_FILE_SIZE" ? "รูปต้องมีขนาดไม่เกิน 5 MB" : "อัปโหลดรูปไม่สำเร็จ (สูงสุด 5 รูป)" });
  if (err instanceof Error && err.message === "INVALID_IMAGE_TYPE")
    return res.status(400).json({ message: "รองรับเฉพาะไฟล์ JPG, PNG, WEBP, GIF" });
  console.error(err);
  res.status(500).json({ message: "Server error" });
});

app.listen(process.env.PORT || 3000, () => console.log("API ready on port " + (process.env.PORT || 3000)));