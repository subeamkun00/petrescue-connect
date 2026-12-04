import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import FavoriteButton from "../components/FavoriteButton";
import { SkeletonList, ErrorBox } from "../components/QueryState";

type Pet = { id: number; name: string; province: string; ageMonths: number; imageUrls: string[]; status: string };

export default function FavoritesPage() {
  const { data = [], isLoading, isError, error, refetch } = useQuery<Pet[]>({
    queryKey: ["favorites"],
    queryFn: () => api.get("/favorites").then((r) => r.data),
  });

  return (
    <div className="mx-auto max-w-6xl p-4">
      <h1 className="mb-4 text-2xl font-bold">❤️ สัตว์ที่ถูกใจ</h1>
      {isLoading && <SkeletonList count={3} />}
      {isError && <ErrorBox error={error} onRetry={refetch} />}
      {!isLoading && !isError && data.length === 0 && <p className="py-20 text-center text-base-content/60">ยังไม่มีสัตว์ที่ถูกใจ กดหัวใจที่การ์ดสัตว์ได้เลย</p>}
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {data.map((p) => (
          <Link key={p.id} to={`/pets/${p.id}`} className="card relative overflow-hidden border bg-base-100 shadow-sm transition hover:shadow-lg">
            <span className="absolute right-2 top-2 z-10"><FavoriteButton petId={p.id} /></span>
            <figure><img src={p.imageUrls[0]} alt={p.name} className="h-40 w-full object-cover" /></figure>
            <div className="card-body gap-1 p-3"><b>{p.name}</b>
              <div className="text-sm text-base-content/60">{p.province} • {p.ageMonths} เดือน</div>
              <div><span className={`badge badge-sm ${p.status === "AVAILABLE" ? "badge-success badge-soft" : "badge-info badge-soft"}`}>{p.status === "AVAILABLE" ? "พร้อมให้รับเลี้ยง" : p.status === "ADOPTED" ? "ได้บ้านแล้ว" : p.status}</span></div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}