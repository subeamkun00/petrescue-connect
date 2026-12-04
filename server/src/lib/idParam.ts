import type { NextFunction, Request, Response, Router } from "express";

/** ตรวจ path param ที่เป็น id: ต้องเป็นจำนวนเต็มบวก ไม่งั้นตอบ 400 แทนที่จะให้ Prisma error เป็น 500 */
function checkId(_req: Request, res: Response, next: NextFunction, value: string) {
  if (!/^[1-9]\d{0,9}$/.test(value) || Number(value) > 2_147_483_647) {
    return res.status(400).json({ message: "id ไม่ถูกต้อง" });
  }
  next();
}

/** เรียกครั้งเดียวต่อ router: ครอบทั้ง :id, :petId และ :userId */
export function validateIdParams(router: Router) {
  for (const name of ["id", "petId", "userId"]) router.param(name, checkId);
}
