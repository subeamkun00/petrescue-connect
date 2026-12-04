import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import FavoriteButton from "../components/FavoriteButton";
import type { PetStats } from "../types";

type Pet = { id: number; name: string; province: string; ageMonths: number; imageUrls: string[] };

export default function HomePage() {
  const { data: stats } = useQuery<PetStats>({
    queryKey: ["pets-stats"],
    queryFn: () => api.get<PetStats>("/pets/stats").then((r) => r.data),
  });
  // queryKey ขึ้นต้นด้วย "pets" จึงถูก invalidate พร้อมรายการสัตว์
  const { data: featured = [] } = useQuery<Pet[]>({
    queryKey: ["pets", "featured"],
    queryFn: () => api.get("/pets").then((r) => r.data.items.slice(0, 4)),
  });

  return (
    <div>
      <section className="hero bg-gradient-to-br from-primary/10 to-accent/10 px-4 py-20 text-center">
        <div className="hero-content flex-col">
        <div className="text-6xl">🐶🐱🐰</div>
        <h1 className="text-4xl font-bold md:text-5xl">ให้น้องได้มีบ้าน ให้เรามีเพื่อน</h1>
        <p className="mx-auto max-w-xl text-base-content/70">
          รวมสัตว์จรจัดที่รอครอบครัวใหม่จากศูนย์พักพิงทั่วประเทศ ค้นหา ยื่นคำขอ และติดตามสถานะได้ในที่เดียว
        </p>
        <Link to="/pets" className="btn btn-primary btn-lg mt-6 rounded-full shadow">
          ดูน้อง ๆ ทั้งหมด
        </Link>
        <div className="mt-10">
          <div className="stats bg-base-100 shadow">
            <div className="stat place-items-center">
              <div className="stat-value">{stats?.available ?? "–"}</div>
              <div className="stat-desc">รอบ้านอยู่</div>
            </div>
            <div className="stat place-items-center">
              <div className="stat-value text-primary">{stats?.adopted ?? "–"}</div>
              <div className="stat-desc">ได้บ้านแล้ว</div>
            </div>
          </div>
        </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl p-4 py-10">
        <h2 className="mb-4 text-2xl font-bold">น้อง ๆ ที่เพิ่งเข้ามา</h2>
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {featured.map((p) => (
            <Link key={p.id} to={`/pets/${p.id}`} className="card overflow-hidden border bg-base-100 shadow-sm transition hover:shadow-lg">
              <figure className="relative">
                <img src={p.imageUrls[0]} alt={p.name} className="h-40 w-full object-cover" />
                <span className="absolute right-2 top-2"><FavoriteButton petId={p.id} /></span>
              </figure>
              <div className="card-body p-3 gap-0"><b>{p.name}</b>
                <div className="text-sm text-base-content/60">{p.province} • {p.ageMonths} เดือน</div></div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}