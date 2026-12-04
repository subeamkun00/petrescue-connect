import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { useAuth } from "../store/auth";
import { getErrorMessage } from "../lib/error";
import type { Pet } from "../types";

export default function FavoriteButton({ petId }: { petId: number }) {
  const user = useAuth((s) => s.user);
  const qc = useQueryClient();
  const isAdopter = user?.role === "ADOPTER";

  // หลายการ์ดใช้ queryKey เดียวกัน TanStack Query จึงยิง API ครั้งเดียว
  const { data: favs = [] } = useQuery<Pet[]>({
    queryKey: ["favorites"], enabled: isAdopter,
    queryFn: () => api.get<Pet[]>("/favorites").then((r) => r.data),
  });
  const likedOnServer = favs.some((p) => p.id === petId);

  // Optimistic update: ใส่ค่าที่ต้องการ (true = ถูกใจ) เป็น variable ของ mutation
  const toggle = useMutation({
    mutationFn: (like: boolean) => (like ? api.post(`/favorites/${petId}`) : api.delete(`/favorites/${petId}`)),
    onMutate: async (like) => {
      // เลิกถูกใจ: เอาออกจาก cache ทันที (หน้า "ที่ถูกใจ" ตัดการ์ดออกเลย) เก็บของเดิมไว้เผื่อย้อนกลับ
      if (like) return { prev: undefined };
      await qc.cancelQueries({ queryKey: ["favorites"] });
      const prev = qc.getQueryData<Pet[]>(["favorites"]);
      qc.setQueryData<Pet[]>(["favorites"], (old = []) => old.filter((p) => p.id !== petId));
      return { prev };
    },
    onError: (e: unknown, _like, ctx) => {
      if (ctx?.prev) qc.setQueryData(["favorites"], ctx.prev); // ล้มเหลว: คืนค่าเดิม
      alert(getErrorMessage(e, "กดถูกใจไม่สำเร็จ"));
    },
    // คืน promise เพื่อให้ isPending ค้างจน refetch เสร็จ หัวใจจึงไม่กะพริบ
    onSettled: () => qc.invalidateQueries({ queryKey: ["favorites"] }),
  });
  // ระหว่างรอ server ให้แสดงผลตามที่ผู้ใช้เพิ่งกด
  const liked = toggle.isPending ? toggle.variables : likedOnServer;

  if (!isAdopter) return null;
  return (
    <button aria-label="ถูกใจ" aria-pressed={liked} disabled={toggle.isPending}
      className="btn btn-circle btn-sm border-0 bg-base-100/90 text-xl shadow"
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle.mutate(!liked); }}>
      {liked ? "❤️" : "🤍"}
    </button>
  );
}