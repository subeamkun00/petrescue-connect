import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import FavoriteButton from "../components/FavoriteButton";

type Pet = { id: number; name: string; province: string; ageMonths: number; imageUrls: string[] };

export default function HomePage() {
  const { data: stats } = useQuery({
    queryKey: ["pets-stats"],
    queryFn: () => api.get("/pets/stats").then((r) => r.data),
  });
  // queryKey ขึ้นต้นด้วย "pets" จึงถูก invalidate พร้อมรายการสัตว์
  const { data: featured = [] } = useQuery<Pet[]>({
    queryKey: ["pets", "featured"],
    queryFn: () => api.get("/pets").then((r) => r.data.items.slice(0, 4)),
  });

  return (
    <div>
      <section className="bg-gradient-to-br from-emerald-50 to-amber-50 px-4 py-20 text-center">
        <div className="text-6xl">🐶🐱🐰</div>
        <h1 className="mt-4 text-4xl font-bold md:text-5xl">ให้น้องได้มีบ้าน ให้เรามีเพื่อน</h1>
        <p className="mx-auto mt-3 max-w-xl text-gray-600">
          รวมสัตว์จรจัดที่รอครอบครัวใหม่จากศูนย์พักพิงทั่วประเทศ ค้นหา ยื่นคำขอ และติดตามสถานะได้ในที่เดียว
        </p>
        <Link to="/pets" className="mt-6 inline-block rounded-full bg-emerald-600 px-8 py-3 text-lg text-white shadow hover:bg-emerald-700">
          ดูน้อง ๆ ทั้งหมด
        </Link>
        <div className="mt-10 flex justify-center gap-10">
          <div><div className="text-3xl font-bold">{stats?.available ?? "–"}</div><div className="text-sm text-gray-500">รอบ้านอยู่</div></div>
          <div><div className="text-3xl font-bold">{stats?.adopted ?? "–"}</div><div className="text-sm text-gray-500">ได้บ้านแล้ว</div></div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl p-4 py-10">
        <h2 className="mb-4 text-2xl font-bold">น้อง ๆ ที่เพิ่งเข้ามา</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {featured.map((p) => (
            <Link key={p.id} to={`/pets/${p.id}`} className="overflow-hidden rounded-xl border shadow-sm transition hover:shadow-lg">
              <div className="relative">
                <img src={p.imageUrls[0]} alt={p.name} className="h-40 w-full object-cover" />
                <span className="absolute right-2 top-2"><FavoriteButton petId={p.id} /></span>
              </div>
              <div className="p-3"><b>{p.name}</b>
                <div className="text-sm text-gray-500">{p.province} • {p.ageMonths} เดือน</div></div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}