import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import FavoriteButton from "../components/FavoriteButton";

type Pet = { id: number; name: string; province: string; ageMonths: number; imageUrls: string[]; status: string };

export default function FavoritesPage() {
  const { data = [], isLoading } = useQuery<Pet[]>({
    queryKey: ["favorites"],
    queryFn: () => api.get("/favorites").then((r) => r.data),
  });

  return (
    <div className="mx-auto max-w-6xl p-4">
      <h1 className="mb-4 text-2xl font-bold">❤️ สัตว์ที่ถูกใจ</h1>
      {!isLoading && data.length === 0 && <p className="py-20 text-center text-gray-500">ยังไม่มีสัตว์ที่ถูกใจ กดหัวใจที่การ์ดสัตว์ได้เลย</p>}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {data.map((p) => (
          <Link key={p.id} to={`/pets/${p.id}`} className="relative overflow-hidden rounded-xl border shadow-sm transition hover:shadow-lg">
            <span className="absolute right-2 top-2"><FavoriteButton petId={p.id} /></span>
            <img src={p.imageUrls[0]} alt={p.name} className="h-40 w-full object-cover" />
            <div className="p-3"><b>{p.name}</b>
              <div className="text-sm text-gray-500">{p.province} • {p.ageMonths} เดือน • {p.status}</div></div>
          </Link>
        ))}
      </div>
    </div>
  );
}