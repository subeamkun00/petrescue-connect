import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { api } from "../api/client";
import FavoriteButton from "../components/FavoriteButton";

type Pet = {
  id: number; name: string; species: string; ageMonths: number; province: string; imageUrls: string[];
  gender?: string; size?: string; breed?: string | null; isVaccinated?: boolean;
};

const SPECIES = [
  { value: "", label: "ทั้งหมด", emoji: "🐾" },
  { value: "DOG", label: "สุนัข", emoji: "🐶" },
  { value: "CAT", label: "แมว", emoji: "🐱" },
  { value: "RABBIT", label: "กระต่าย", emoji: "🐰" },
];
const EMOJI: Record<string, string> = { DOG: "🐶", CAT: "🐱", RABBIT: "🐰", BIRD: "🐦" };
const GENDER: Record<string, string> = { MALE: "ผู้", FEMALE: "เมีย" };
const SIZE: Record<string, string> = { SMALL: "ตัวเล็ก", MEDIUM: "ตัวกลาง", LARGE: "ตัวใหญ่" };

const field =
  "rounded-xl border bg-white px-3 py-2 text-sm outline-none transition-colors focus:border-leaf focus:ring-2 focus:ring-leaf/20";

function formatAge(m: number) {
  const y = Math.floor(m / 12), r = m % 12;
  if (y === 0) return `${m} เดือน`;
  return r ? `${y} ปี ${r} เดือน` : `${y} ปี`;
}

export default function PetsPage() {
  const [params, setParams] = useSearchParams();
  const [search, setSearch] = useState(params.get("search") ?? "");

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    value ? next.set(key, value) : next.delete(key);
    next.set("page", "1");
    setParams(next);
  };

  const goPage = (p: number) => {
    const next = new URLSearchParams(params);
    next.set("page", String(p));
    setParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const clearAll = () => { setSearch(""); setParams({}); };
  const hasFilter = [...params.keys()].some((k) => k !== "page");

  // debounce 400ms ก่อนค่อยอัปเดต URL
  useEffect(() => {
    const t = setTimeout(() => { if (search !== (params.get("search") ?? "")) setFilter("search", search); }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const { data, isLoading } = useQuery({
    queryKey: ["pets", params.toString()],
    queryFn: () => api.get("/pets", { params: Object.fromEntries(params) }).then((r) => r.data),
    placeholderData: keepPreviousData,
  });

  const species = params.get("species") ?? "";

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16">
      <header className="py-8 sm:py-12">
        <h1 className="font-display text-4xl sm:text-5xl">บ้านใหม่ให้น้อง</h1>
        <p className="mt-3 max-w-xl text-ink/70">
          เลือกเพื่อนใหม่จากศูนย์พักพิงทั่วประเทศ กรองตามชนิด ขนาด และจังหวัด แล้วยื่นขออุปการะได้ในไม่กี่ขั้นตอน
        </p>
      </header>

      <section className="mb-8 space-y-4 rounded-3xl border bg-white p-4 sm:p-5">
        <div className="flex flex-wrap gap-2">
          {SPECIES.map((s) => (
            <button key={s.value} onClick={() => setFilter("species", s.value)}
              className={`rounded-full border px-4 py-1.5 text-sm font-medium transition-colors ${
                species === s.value ? "border-ink bg-ink text-paper" : "bg-white hover:border-ink/40"
              }`}>
              <span className="mr-1.5">{s.emoji}</span>{s.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input className={`${field} min-w-48 flex-1`} placeholder="ค้นหาชื่อหรือสายพันธุ์"
            value={search} onChange={(e) => setSearch(e.target.value)} />
          <select className={field} value={params.get("sort") ?? ""} onChange={(e) => setFilter("sort", e.target.value)}>
            <option value="">ใหม่สุด</option><option value="age">อายุน้อยสุด</option>
          </select>
          <select className={field} value={params.get("size") ?? ""} onChange={(e) => setFilter("size", e.target.value)}>
            <option value="">ทุกขนาด</option><option value="SMALL">เล็ก</option><option value="MEDIUM">กลาง</option><option value="LARGE">ใหญ่</option>
          </select>
          <select className={field} value={params.get("gender") ?? ""} onChange={(e) => setFilter("gender", e.target.value)}>
            <option value="">ทุกเพศ</option><option value="MALE">ผู้</option><option value="FEMALE">เมีย</option>
          </select>
          <input key={"p" + (params.get("province") ?? "")} className={`${field} w-32`} placeholder="จังหวัด"
            defaultValue={params.get("province") ?? ""} onBlur={(e) => setFilter("province", e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
          <input key={"a" + (params.get("maxAge") ?? "")} type="number" className={`${field} w-40`} placeholder="อายุไม่เกิน (เดือน)"
            defaultValue={params.get("maxAge") ?? ""} onBlur={(e) => setFilter("maxAge", e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
          <label className="flex cursor-pointer items-center gap-2 px-2 text-sm">
            <input type="checkbox" className="size-4 accent-leaf" checked={params.get("vaccinated") === "true"}
              onChange={(e) => setFilter("vaccinated", e.target.checked ? "true" : "")} />
            ฉีดวัคซีนแล้ว
          </label>
          {hasFilter && (
            <button onClick={clearAll} className="ml-auto text-sm text-ink/60 underline underline-offset-4 hover:text-ink">
              ล้างตัวกรอง
            </button>
          )}
        </div>
      </section>

      {data?.total != null && <p className="mb-4 text-sm text-ink/60">พบน้อง {data.total} ตัว</p>}

      {isLoading ? (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-3xl bg-line" />)}
        </div>
      ) : data?.items.length === 0 ? (
        <div className="rounded-3xl border border-dashed py-20 text-center">
          <p className="text-4xl">🐾</p>
          <p className="mt-3 font-display text-xl">ยังไม่พบน้องที่ตรงกับตัวกรอง</p>
          <p className="mt-1 text-sm text-ink/60">ลองเปลี่ยนเงื่อนไข หรือดูน้องทั้งหมดอีกครั้ง</p>
          <button onClick={clearAll} className="mt-5 rounded-full bg-ink px-5 py-2 text-sm font-medium text-paper hover:bg-leaf">
            ล้างตัวกรอง
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {data.items.map((p: Pet) => (
            <Link key={p.id} to={`/pets/${p.id}`}
              className="block rounded-3xl bg-white p-2 ring-1 ring-line transition-shadow hover:ring-2 hover:ring-marigold">
              <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-line">
                <span className="absolute right-2 top-2 z-10"><FavoriteButton petId={p.id} /></span>
                {p.imageUrls[0]
                  ? <img src={p.imageUrls[0]} alt={p.name} loading="lazy" className="h-full w-full object-cover" />
                  : <div className="grid h-full place-items-center text-6xl">{EMOJI[p.species] ?? "🐾"}</div>}
                {(p.gender || p.size) && (
                  <div className="absolute left-2 top-2 flex gap-1">
                    {p.gender && GENDER[p.gender] && (
                      <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-medium">{GENDER[p.gender]}</span>
                    )}
                    {p.size && SIZE[p.size] && (
                      <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-medium">{SIZE[p.size]}</span>
                    )}
                  </div>
                )}
                {p.isVaccinated && (
                  <span className="absolute bottom-2 left-2 rounded-full bg-leaf px-2.5 py-1 text-xs font-medium text-white">
                    ฉีดวัคซีนแล้ว
                  </span>
                )}
              </div>
              <div className="px-2 pb-2 pt-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="truncate font-display text-lg">{p.name}</h3>
                  <span className="shrink-0 text-sm text-ink/60">{formatAge(p.ageMonths)}</span>
                </div>
                <p className="truncate text-sm text-ink/60">{EMOJI[p.species] ?? "🐾"} {p.breed ? `${p.breed} • ` : ""}{p.province}</p>
              </div>
            </Link>
          ))}
        </div>
      )}

      <div className="mt-10 flex items-center justify-center gap-4">
        <button className="rounded-full border bg-white px-5 py-2 text-sm font-medium transition-colors hover:border-ink/40 disabled:opacity-40"
          disabled={(data?.page ?? 1) <= 1} onClick={() => goPage((data?.page ?? 1) - 1)}>ก่อนหน้า</button>
        <span className="text-sm text-ink/70">หน้า {data?.page ?? 1} จาก {data?.totalPages ?? 1}</span>
        <button className="rounded-full border bg-white px-5 py-2 text-sm font-medium transition-colors hover:border-ink/40 disabled:opacity-40"
          disabled={(data?.page ?? 1) >= (data?.totalPages ?? 1)} onClick={() => goPage((data?.page ?? 1) + 1)}>ถัดไป</button>
      </div>
    </div>
  );
}