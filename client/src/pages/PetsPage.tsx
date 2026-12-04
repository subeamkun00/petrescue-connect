import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useQuery, keepPreviousData } from "@tanstack/react-query";
import { api } from "../api/client";
import PetCard, { type PetCardData } from "../components/PetCard";
import { ErrorBox } from "../components/QueryState";
import { useUI } from "../store/ui";
import type { Paged } from "../types";

const SPECIES = [
  { value: "", label: "ทั้งหมด", emoji: "🐾" },
  { value: "DOG", label: "สุนัข", emoji: "🐶" },
  { value: "CAT", label: "แมว", emoji: "🐱" },
  { value: "RABBIT", label: "กระต่าย", emoji: "🐰" },
];

export default function PetsPage() {
  const [params, setParams] = useSearchParams();
  // UI state ที่ persist ลง LocalStorage (Zustand): โหมดแสดงผล + ตัวกรองล่าสุด
  const viewMode = useUI((s) => s.viewMode);
  const setViewMode = useUI((s) => s.setViewMode);
  const savedFilters = useUI((s) => s.petFilters);
  const setSavedFilters = useUI((s) => s.setPetFilters);

  // เข้าหน้านี้โดยไม่มี query ใน URL: คืนตัวกรองที่ผู้ใช้ใช้ล่าสุด (URL ยังเป็นแหล่งความจริงของตัวกรอง จึงแชร์ลิงก์ได้)
  const [search, setSearch] = useState(() => params.get("search") ?? (params.size === 0 ? savedFilters.search ?? "" : ""));
  useEffect(() => {
    if (params.size === 0 && Object.keys(savedFilters).length > 0) {
      setParams(new URLSearchParams(savedFilters), { replace: true });
    }
    // ทำงานครั้งเดียวตอน mount เท่านั้น
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // เปลี่ยน URL พร้อมจำตัวกรอง (ไม่เก็บ page)
  const commit = (next: URLSearchParams) => {
    setParams(next);
    const f = Object.fromEntries(next);
    delete f.page;
    setSavedFilters(f);
  };

  const setFilter = (key: string, value: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.set("page", "1");
    commit(next);
  };

  const goPage = (p: number) => {
    const next = new URLSearchParams(params);
    next.set("page", String(p));
    setParams(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const clearAll = () => { setSearch(""); commit(new URLSearchParams()); };
  const hasFilter = [...params.keys()].some((k) => k !== "page");

  // เก็บ params/commit ล่าสุดไว้ใน ref เพื่อให้ debounce effect ผูกกับ [search] เท่านั้น
  // (ถ้าใส่ params เป็น dependency กดย้อนกลับของเบราว์เซอร์จะถูกค่า search เก่าดันกลับมาทับ URL)
  const latest = useRef({ params, commit });
  useEffect(() => { latest.current = { params, commit }; });

  // debounce 400ms ก่อนค่อยอัปเดต URL
  useEffect(() => {
    const t = setTimeout(() => {
      const { params: current, commit: save } = latest.current;
      if (search === (current.get("search") ?? "")) return;
      const next = new URLSearchParams(current);
      if (search) next.set("search", search);
      else next.delete("search");
      next.set("page", "1");
      save(next);
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const { data, isLoading, isError, error, refetch } = useQuery<Paged<PetCardData>>({
    queryKey: ["pets", params.toString()],
    queryFn: () => api.get<Paged<PetCardData>>("/pets", { params: Object.fromEntries(params) }).then((r) => r.data),
    placeholderData: keepPreviousData,
  });

  const species = params.get("species") ?? "";
  const page = data?.page ?? 1;
  const totalPages = data?.totalPages ?? 1;
  const gridCls = viewMode === "grid" ? "grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4" : "flex flex-col gap-3";

  return (
    <div className="mx-auto max-w-6xl px-4 pb-16">
      <header className="py-8 sm:py-12">
        <h1 className="font-display text-4xl sm:text-5xl">บ้านใหม่ให้น้อง</h1>
        <p className="mt-3 max-w-xl text-base-content/70">
          เลือกเพื่อนใหม่จากศูนย์พักพิงทั่วประเทศ กรองตามชนิด ขนาด และจังหวัด แล้วยื่นขออุปการะได้ในไม่กี่ขั้นตอน
        </p>
      </header>

      <section className="card mb-8 border bg-base-100">
        <div className="card-body space-y-1 p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-2">
            {SPECIES.map((s) => (
              <button key={s.value} onClick={() => setFilter("species", s.value)}
                className={`btn btn-sm rounded-full ${species === s.value ? "btn-neutral" : "btn-outline"}`}>
                <span>{s.emoji}</span>{s.label}
              </button>
            ))}
            <div className="join ml-auto" role="group" aria-label="โหมดแสดงผล">
              <button type="button" aria-pressed={viewMode === "grid"} onClick={() => setViewMode("grid")}
                className={`btn btn-sm join-item ${viewMode === "grid" ? "btn-neutral" : ""}`}>▦ กริด</button>
              <button type="button" aria-pressed={viewMode === "list"} onClick={() => setViewMode("list")}
                className={`btn btn-sm join-item ${viewMode === "list" ? "btn-neutral" : ""}`}>☰ รายการ</button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-2">
            <input className="input min-w-48 flex-1" placeholder="ค้นหาชื่อหรือสายพันธุ์"
              value={search} onChange={(e) => setSearch(e.target.value)} />
            <select className="select w-auto" value={params.get("sort") ?? ""} onChange={(e) => setFilter("sort", e.target.value)}>
              <option value="">ใหม่สุด</option><option value="age">อายุน้อยสุด</option>
            </select>
            <select className="select w-auto" value={params.get("size") ?? ""} onChange={(e) => setFilter("size", e.target.value)}>
              <option value="">ทุกขนาด</option><option value="SMALL">เล็ก</option><option value="MEDIUM">กลาง</option><option value="LARGE">ใหญ่</option>
            </select>
            <select className="select w-auto" value={params.get("gender") ?? ""} onChange={(e) => setFilter("gender", e.target.value)}>
              <option value="">ทุกเพศ</option><option value="MALE">ผู้</option><option value="FEMALE">เมีย</option>
            </select>
            <input key={"p" + (params.get("province") ?? "")} className="input w-32" placeholder="จังหวัด"
              defaultValue={params.get("province") ?? ""} onBlur={(e) => setFilter("province", e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
            <input key={"a" + (params.get("maxAge") ?? "")} type="number" className="input w-40" placeholder="อายุไม่เกิน (เดือน)"
              defaultValue={params.get("maxAge") ?? ""} onBlur={(e) => setFilter("maxAge", e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} />
            <label className="label cursor-pointer gap-2 px-2 text-sm text-base-content">
              <input type="checkbox" className="checkbox checkbox-primary checkbox-sm" checked={params.get("vaccinated") === "true"}
                onChange={(e) => setFilter("vaccinated", e.target.checked ? "true" : "")} />
              ฉีดวัคซีนแล้ว
            </label>
            {hasFilter && (
              <button onClick={clearAll} className="btn btn-link btn-sm ml-auto text-base-content/60">ล้างตัวกรอง</button>
            )}
          </div>
        </div>
      </section>

      {data?.total != null && <p className="mb-4 text-sm text-base-content/60">พบน้อง <span className="badge badge-ghost">{data.total}</span> ตัว</p>}

      {isLoading ? (
        <div className={gridCls}>
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className={`skeleton ${viewMode === "grid" ? "aspect-[4/5]" : "h-32 sm:h-40"} w-full`} />
          ))}
        </div>
      ) : isError ? (
        <ErrorBox error={error} onRetry={refetch} />
      ) : !data || data.items.length === 0 ? (
        <div className="card border border-dashed bg-transparent py-20 text-center">
          <p className="text-4xl">🐾</p>
          <p className="mt-3 font-display text-xl">ยังไม่พบน้องที่ตรงกับตัวกรอง</p>
          <p className="mt-1 text-sm text-base-content/60">ลองเปลี่ยนเงื่อนไข หรือดูน้องทั้งหมดอีกครั้ง</p>
          <div className="mt-5"><button onClick={clearAll} className="btn btn-neutral rounded-full">ล้างตัวกรอง</button></div>
        </div>
      ) : (
        <div className={gridCls}>
          {data.items.map((p) => <PetCard key={p.id} pet={p} mode={viewMode} />)}
        </div>
      )}

      <div className="mt-10 flex items-center justify-center gap-4">
        <div className="join">
          <button className="btn join-item" disabled={page <= 1} onClick={() => goPage(page - 1)}>ก่อนหน้า</button>
          <span className="btn join-item pointer-events-none">หน้า {page} จาก {totalPages}</span>
          <button className="btn join-item" disabled={page >= totalPages} onClick={() => goPage(page + 1)}>ถัดไป</button>
        </div>
      </div>
    </div>
  );
}
