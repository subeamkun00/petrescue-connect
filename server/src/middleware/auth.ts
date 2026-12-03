import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

type Role = "ADMIN" | "SHELTER" | "ADOPTER";
declare global { namespace Express { interface Request { user?: { id: number; role: Role } } } }

export function auth(req: Request, res: Response, next: NextFunction) {
  const h = req.headers.authorization;
  if (!h?.startsWith("Bearer ")) return res.status(401).json({ message: "กรุณาเข้าสู่ระบบ" });
  try {
    req.user = jwt.verify(h.slice(7), process.env.JWT_SECRET!) as { id: number; role: Role };
    next();
  } catch {
    res.status(401).json({ message: "Token ไม่ถูกต้องหรือหมดอายุ" });
  }
}

export const requireRole = (...roles: Role[]) => (req: Request, res: Response, next: NextFunction) =>
  roles.includes(req.user!.role) ? next() : res.status(403).json({ message: "ไม่มีสิทธิ์ใช้งาน" });

// ใช้กับ route สาธารณะที่อยากรู้ว่าใครเป็นคนเรียก (ถ้ามี token) โดยไม่บังคับ login
export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const h = req.headers.authorization;
  if (h?.startsWith("Bearer ")) {
    try { req.user = jwt.verify(h.slice(7), process.env.JWT_SECRET!) as { id: number; role: Role }; } catch { /* ถือว่าไม่ได้ login */ }
  }
  next();
}
