import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import Avatar from "../components/Avatar";
import type { AdminPet, AdminUser } from "../types";

// ใช้ AdminPet เป็นฐาน เพราะ postedBy ของ AdminPet มี email ซึ่งตรงกับที่ server ส่งมา
type DetailRow = Partial<AdminPet & AdminUser>;

type Stats = { pets: number; adopted: number; pendingPets: number; users: number };
type Kind = "pets" | "adopted" | "pending" | "users";

const cards: { key: keyof Stats; kind: Kind; label: string; icon: string; title: string; manage?: { to: string; text: string } }[] = [
  { key: "pets", kind: "pets", label: "สัตว์ทั้งหมด", icon: "🐾", title: "สัตว์ทั้งหมดในระบบ (อนุมัติแล้ว)" },
  { key: "adopted", kind: "adopted", label: "ได้บ้านแล้ว", icon: "🏡", title: "สัตว์ที่ได้บ้านแล้ว" },
  { key: "pendingPets", kind: "pending", label: "สัตว์ที่รออนุมัติ", icon: "⏳", title: "สัตว์ที่รอการอนุมัติ", manage: { to: "/admin/pets", text: "ไปหน้าอนุมัติสัตว์" } },
  { key: "users", kind: "users", label: "ผู้ใช้ทั้งหมด", icon: "👥", title: "ผู้ใช้ทั้งหมด", manage: { to: "/admin/users", text: "ไปหน้าจัดการผู้ใช้" } },
];

const SPECIES: Record<string, string> = { DOG: "สุนัข", CAT: "แมว", RABBIT: "กระต่าย", BIRD: "นก", OTHER: "อื่น ๆ" };
const GENDER: Record<string, string> = { MALE: "ผู้", FEMALE: "เมีย", UNKNOWN: "ไม่ทราบเพศ" };
const SIZE: Record<string, string> = { SMALL: "เล็ก", MEDIUM: "กลาง", LARGE: "ใหญ่" };
const STATUS: Record<string, { text: string; cls: string }> = {
  AVAILABLE: { text: "พร้อมให้รับเลี้ยง", cls: "badge-success" },
  PENDING: { text: "กำลังพิจารณา", cls: "badge-warning" },
  ADOPTED: { text: "ได้บ้านแล้ว", cls: "badge-info" },
};
const APPROVAL: Record<string, { text: string; cls: string }> = {
  PENDING: { text: "รอตรวจสอบ", cls: "badge-warning" },
  APPROVED: { text: "อนุมัติแล้ว", cls: "badge-success" },
  REJECTED: { text: "ไม่อนุมัติ", cls: "badge-error" },
};
const ROLE: Record<string, { text: string; cls: string }> = {
  ADMIN: { text: "ผู้ดูแลระบบ", cls: "badge-secondary" },
  SHELTER: { text: "ศูนย์พักเลี้ยง", cls: "badge-success" },
  ADOPTER: { text: "ผู้สนใจรับเลี้ยง", cls: "badge-neutral" },
};

const fmtDate = (d?: string | null) => (d ? new Date(d).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" }) : "-");
function formatAge(m: number) {
  const y = Math.floor(m / 12), r = m % 12;
  if (y === 0) return `${m} เดือน`;
  return r ? `${y} ปี ${r} เดือน` : `${y} ปี`;
}
const Badge = ({ t }: { t: { text: string; cls: string } }) => (
  <span className={`badge badge-soft badge-sm ${t.cls}`}>{t.text}</span>
);

function PetRow({ p, kind }: { p: AdminPet; kind: Kind }) {
  const adopter = p.applications?.[0];
  return (
    <div className="flex gap-3 border-b py-3 text-sm last:border-b-0">
      {p.imageUrls[0]
        ? <img src={p.imageUrls[0]} alt={p.name} className="h-20 w-20 shrink-0 rounded-lg object-cover" />
        : <div className="grid h-20 w-20 shrink-0 place-items-center rounded-lg bg-line text-3xl">🐾</div>}
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <Link to={`/pets/${p.id}`} className="font-display text-base hover:underline">{p.name}</Link>
          <Badge t={STATUS[p.status]} />
          {kind === "pending" && <Badge t={APPROVAL[p.approval]} />}
        </div>
        <p className="text-ink/70">
          {SPECIES[p.species] ?? p.species} • {p.breed || "ไม่ระบุสายพันธุ์"} • {GENDER[p.gender]} • ตัว{SIZE[p.size]} • {formatAge(p.ageMonths)} • 📍 {p.province}
        </p>
        <p className="text-ink/70">
          {p.isVaccinated ? "✓ ฉีดวัคซีนแล้ว" : "ยังไม่ฉีดวัคซีน"} • {p.isNeutered ? "✓ ทำหมันแล้ว" : "ยังไม่ทำหมัน"}
        </p>
        <p className="line-clamp-2 text-ink/60">{p.description}</p>
        {p.healthNotes && <p className="text-ink/60">สุขภาพ: {p.healthNotes}</p>}
        <p className="text-ink/60">
          ศูนย์: <b>{p.postedBy.name}</b> ({p.postedBy.phone ?? p.postedBy.email}) • ลงเมื่อ {fmtDate(p.createdAt)}
        </p>
        {kind === "adopted" && (
          <p className="text-ink/80">
            🏡 ผู้รับเลี้ยง: {adopter ? <><b>{adopter.applicant.name}</b> ({adopter.applicant.phone ?? adopter.applicant.email}) • {fmtDate(adopter.reviewedAt)}</> : "ไม่พบข้อมูลผู้รับเลี้ยง"}
          </p>
        )}
      </div>
    </div>
  );
}

function UserRow({ u }: { u: AdminUser }) {
  return (
    <div className="flex gap-3 border-b py-3 text-sm last:border-b-0">
      <Avatar name={u.name} url={u.avatarUrl} size={48} />
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <b className="font-display text-base">{u.name}</b>
          <Badge t={ROLE[u.role]} />
        </div>
        <p className="text-ink/70">✉️ {u.email} • 📞 {u.phone ?? "ไม่ระบุเบอร์"}{u.province ? ` • 📍 ${u.province}` : ""}</p>
        <p className="text-ink/60">
          สมัครเมื่อ {fmtDate(u.createdAt)} • สัตว์ที่โพสต์ {u._count.pets} • คำขอรับเลี้ยง {u._count.applications}
        </p>
      </div>
    </div>
  );
}

function DetailModal({ card, onClose }: { card: (typeof cards)[number]; onClose: () => void }) {
  const [q, setQ] = useState("");
  const { data = [], isLoading, error } = useQuery<DetailRow[]>({
    queryKey: ["admin-stats-detail", card.kind],
    queryFn: () => api.get<DetailRow[]>(`/admin/pets/stats/${card.kind}`).then((r) => r.data),
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [onClose]);

  const filtered = useMemo(() => {
    const k = q.trim().toLowerCase();
    if (!k) return data;
    return data.filter((x) =>
      [x.name, x.email, x.breed, x.province, x.postedBy?.name, x.applications?.[0]?.applicant?.name]
        .some((v) => typeof v === "string" && v.toLowerCase().includes(k)));
  }, [data, q]);

  // สรุปสั้น ๆ ไว้ใต้หัวข้อ
  const summary = useMemo(() => {
    if (card.kind === "users") {
      const n = (r: string) => data.filter((u) => u.role === r).length;
      return `ผู้สนใจรับเลี้ยง ${n("ADOPTER")} • ศูนย์พักเลี้ยง ${n("SHELTER")} • แอดมิน ${n("ADMIN")}`;
    }
    if (card.kind === "pets") {
      const n = (s: string) => data.filter((p) => p.status === s).length;
      return `พร้อมให้รับเลี้ยง ${n("AVAILABLE")} • กำลังพิจารณา ${n("PENDING")} • ได้บ้านแล้ว ${n("ADOPTED")}`;
    }
    return "";
  }, [data, card.kind]);

  return (
    <div className="modal modal-open"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-labelledby="stat-modal-title"
        className="modal-box flex max-h-[88vh] w-full max-w-3xl flex-col p-0">
        <div className="border-b p-5 pb-3">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="stat-modal-title" className="font-display text-xl">{card.icon} {card.title} ({isLoading ? "…" : data.length})</h2>
              {summary && <p className="mt-1 text-sm text-ink/60">{summary}</p>}
            </div>
            <button type="button" aria-label="ปิด" onClick={onClose} className="btn btn-ghost btn-circle btn-sm shrink-0 text-xl leading-none">×</button>
          </div>
          <input className="input mt-3 w-full" placeholder="ค้นหาจากชื่อ อีเมล สายพันธุ์ จังหวัด…"
            value={q} onChange={(e) => setQ(e.target.value)} />
        </div>

        <div className="flex-1 overflow-y-auto px-5">
          {isLoading && <div className="py-6 text-center"><span className="loading loading-spinner loading-md text-primary" aria-label="กำลังโหลด" /></div>}
          {error && <div role="alert" className="alert alert-error alert-soft my-4"><span>โหลดข้อมูลไม่สำเร็จ</span></div>}
          {!isLoading && !error && filtered.length === 0 && <p className="py-6 text-center text-ink/60">ไม่มีรายการ</p>}
          {filtered.map((x) => card.kind === "users" ? <UserRow key={x.id} u={x as AdminUser} /> : <PetRow key={x.id} p={x as AdminPet} kind={card.kind} />)}
        </div>

        <div className="flex items-center justify-between gap-2 border-t p-4">
          {card.manage ? <Link to={card.manage.to} className="link link-primary text-sm">{card.manage.text} →</Link> : <span />}
          <button className="btn btn-outline btn-sm rounded-full" onClick={onClose}>ปิด</button>
        </div>
      </div>
    </div>
  );
}

export default function AdminDashboardPage() {
  const [openKind, setOpenKind] = useState<Kind | null>(null);
  const { data, isLoading } = useQuery<Stats>({
    queryKey: ["admin-stats"],
    queryFn: () => api.get("/admin/pets/stats").then((r) => r.data),
  });
  const active = cards.find((c) => c.kind === openKind);

  return (
    <div className="mx-auto max-w-5xl p-4">
      <h1 className="mb-4 text-2xl font-bold">แดชบอร์ดผู้ดูแลระบบ</h1>
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {cards.map((c) => (
          <button key={c.key} type="button" onClick={() => setOpenKind(c.kind)}
            className="card card-border bg-base-100 p-4 text-left shadow-sm transition hover:shadow-lg focus-visible:shadow-lg">
            <div className="text-3xl">{c.icon}</div>
            <div className="mt-2 text-3xl font-bold">{isLoading ? "…" : data?.[c.key] ?? 0}</div>
            <div className="text-sm text-base-content/60">{c.label}</div>
            <div className="mt-1 text-xs text-leaf">กดเพื่อดูรายละเอียด</div>
          </button>
        ))}
      </div>
      {active && <DetailModal card={active} onClose={() => setOpenKind(null)} />}
    </div>
  );
}