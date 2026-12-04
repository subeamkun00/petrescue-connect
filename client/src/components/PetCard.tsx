import { Link } from "react-router-dom";
import FavoriteButton from "./FavoriteButton";
import type { ViewMode } from "../store/ui";

export type PetCardData = {
  id: number; name: string; species: string; ageMonths: number; province: string; imageUrls: string[];
  gender?: string; size?: string; breed?: string | null; isVaccinated?: boolean;
};

const EMOJI: Record<string, string> = { DOG: "🐶", CAT: "🐱", RABBIT: "🐰", BIRD: "🐦" };
const GENDER: Record<string, string> = { MALE: "ผู้", FEMALE: "เมีย" };
const SIZE: Record<string, string> = { SMALL: "ตัวเล็ก", MEDIUM: "ตัวกลาง", LARGE: "ตัวใหญ่" };

export function formatAge(m: number) {
  const y = Math.floor(m / 12), r = m % 12;
  if (y === 0) return `${m} เดือน`;
  return r ? `${y} ปี ${r} เดือน` : `${y} ปี`;
}

function Photo({ p }: { p: PetCardData }) {
  return p.imageUrls[0]
    ? <img src={p.imageUrls[0]} alt={p.name} loading="lazy" className="h-full w-full object-cover" />
    : <div className="grid h-full place-items-center bg-base-300 text-6xl">{EMOJI[p.species] ?? "🐾"}</div>;
}

function Badges({ p }: { p: PetCardData }) {
  return (
    <>
      {(p.gender || p.size) && (
        <div className="absolute left-2 top-2 flex gap-1">
          {p.gender && GENDER[p.gender] && <span className="badge badge-sm border-0 bg-base-100/90">{GENDER[p.gender]}</span>}
          {p.size && SIZE[p.size] && <span className="badge badge-sm border-0 bg-base-100/90">{SIZE[p.size]}</span>}
        </div>
      )}
      {p.isVaccinated && <span className="badge badge-primary badge-sm absolute bottom-2 left-2">ฉีดวัคซีนแล้ว</span>}
    </>
  );
}

export default function PetCard({ pet: p, mode = "grid" }: { pet: PetCardData; mode?: ViewMode }) {
  const sub = `${EMOJI[p.species] ?? "🐾"} ${p.breed ? `${p.breed} • ` : ""}${p.province}`;

  if (mode === "list") {
    return (
      <Link to={`/pets/${p.id}`}
        className="card card-side bg-base-100 p-2 ring-1 ring-base-300 transition-shadow hover:ring-2 hover:ring-accent">
        <figure className="h-32 w-32 shrink-0 overflow-hidden rounded-box sm:h-40 sm:w-48">
          {/* card-side บังคับให้ลูกตรงของ figure กว้าง/สูง 100% จึงครอบด้วย div ชั้นเดียว ป้ายที่ absolute จะได้ไม่ถูกขยาย */}
          <div className="relative h-full w-full">
            <span className="absolute right-2 top-2 z-10"><FavoriteButton petId={p.id} /></span>
            <Photo p={p} />
            <Badges p={p} />
          </div>
        </figure>
        <div className="card-body min-w-0 justify-center p-4">
          <h3 className="card-title truncate font-display text-lg">{p.name}</h3>
          <p className="truncate text-sm text-base-content/60">{sub}</p>
          <p className="text-sm text-base-content/60">อายุ {formatAge(p.ageMonths)}</p>
        </div>
      </Link>
    );
  }

  return (
    <Link to={`/pets/${p.id}`}
      className="card bg-base-100 p-2 ring-1 ring-base-300 transition-shadow hover:ring-2 hover:ring-accent">
      <figure className="relative aspect-[4/5] overflow-hidden rounded-box">
        <span className="absolute right-2 top-2 z-10"><FavoriteButton petId={p.id} /></span>
        <Photo p={p} />
        <Badges p={p} />
      </figure>
      <div className="px-2 pb-2 pt-3">
        <div className="flex items-baseline justify-between gap-2">
          <h3 className="truncate font-display text-lg">{p.name}</h3>
          <span className="shrink-0 text-sm text-base-content/60">{formatAge(p.ageMonths)}</span>
        </div>
        <p className="truncate text-sm text-base-content/60">{sub}</p>
      </div>
    </Link>
  );
}