import { isAxiosError } from "axios";

export function getErrorMessage(e: unknown, fallback = "เกิดข้อผิดพลาด"): string {
  if (isAxiosError<{ message?: string }>(e)) {
    if (!e.response) return "เชื่อมต่อ server ไม่ได้";
    return e.response.data?.message ?? `${fallback} (${e.response.status})`;
  }
  return fallback;
}