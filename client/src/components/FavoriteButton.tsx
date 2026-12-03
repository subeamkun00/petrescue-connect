import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { useAuth } from "../store/auth";

export default function FavoriteButton({ petId }: { petId: number }) {
  const user = useAuth((s) => s.user);
  const qc = useQueryClient();
  const isAdopter = user?.role === "ADOPTER";

  // หลายการ์ดใช้ queryKey เดียวกัน TanStack Query จึงยิง API ครั้งเดียว
  const { data: favs = [] } = useQuery<{ id: number }[]>({
    queryKey: ["favorites"], enabled: isAdopter,
    queryFn: () => api.get("/favorites").then((r) => r.data),
  });
  const liked = favs.some((p) => p.id === petId);

  const toggle = useMutation({
    mutationFn: () => (liked ? api.delete(`/favorites/${petId}`) : api.post(`/favorites/${petId}`)),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["favorites"] }),
    onError: (e: any) => alert(e.response?.data?.message ?? `กดถูกใจไม่สำเร็จ (${e.response?.status ?? "เชื่อมต่อ server ไม่ได้"})`),
  });

  if (!isAdopter) return null;
  return (
    <button aria-label="ถูกใจ" className="rounded-full bg-white/90 px-2 py-1 text-xl shadow"
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle.mutate(); }}>
      {liked ? "❤️" : "🤍"}
    </button>
  );
}