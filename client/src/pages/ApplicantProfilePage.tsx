import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import Avatar from "../components/Avatar";

const STATUS_LABEL: Record<string, { text: string; cls: string }> = {
  PENDING: { text: "รอพิจารณา", cls: "bg-amber-100 text-amber-800" },
  APPROVED: { text: "อนุมัติแล้ว", cls: "bg-emerald-100 text-emerald-800" },
  REJECTED: { text: "ปฏิเสธ", cls: "bg-red-100 text-red-800" },
  CANCELLED: { text: "ยกเลิก", cls: "bg-gray-100 text-gray-600" },
};

type Data = {
  applicant: {
    id: number; name: string; email: string; phone: string | null; avatarUrl: string | null;
    bio: string | null; province: string | null; createdAt: string;
  };
  history: { total: number; approved: number; rejected: number; pending: number };
  applications: {
    id: number; reason: string; housingType: string; hasExperience: boolean; status: string;
    shelterNote: string | null; createdAt: string;
    pet: { id: number; name: string; species: string; imageUrls: string[] };
  }[];
};

const fmt = (d: string) => new Date(d).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" });

export default function ApplicantProfilePage() {
  const { id } = useParams();
  const { data, isLoading, error } = useQuery<Data>({
    queryKey: ["applicant", id],
    queryFn: () => api.get(`/applications/applicants/${id}`).then((r) => r.data),
    retry: false,
  });

  if (isLoading) return <p className="p-6">กำลังโหลด…</p>;
  if (error || !data)
    return (
      <div className="mx-auto max-w-3xl p-6">
        <p className="mb-3 text-red-600">{(error as any)?.response?.data?.message ?? "โหลดข้อมูลไม่สำเร็จ"}</p>
        <Link to="/shelter" className="underline">← กลับ</Link>
      </div>
    );

  const { applicant: a, history, applications } = data;
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4">
      <Link to="/shelter" className="text-sm underline">← กลับไปหน้าจัดการ</Link>

      <section className="flex flex-col gap-4 rounded-xl border bg-white p-5 sm:flex-row sm:items-center">
        <Avatar name={a.name} url={a.avatarUrl} size={88} />
        <div className="space-y-1">
          <h1 className="font-display text-2xl">{a.name}</h1>
          <p className="text-sm text-ink/70">
            {a.province ? `📍 ${a.province} • ` : ""}เป็นสมาชิกตั้งแต่ {fmt(a.createdAt)}
          </p>
          <p className="text-sm">📞 {a.phone ?? "ไม่ระบุเบอร์"} • ✉️ {a.email}</p>
        </div>
      </section>

      <section>
        <h2 className="mb-1 font-semibold">แนะนำตัว</h2>
        <p className="whitespace-pre-line text-sm text-ink/80">{a.bio || "ผู้ใช้ยังไม่ได้เขียนแนะนำตัว"}</p>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">ประวัติการขอรับเลี้ยง (ทุกศูนย์)</h2>
        <div className="grid grid-cols-4 gap-2 text-center text-sm">
          {([["ทั้งหมด", history.total], ["อนุมัติ", history.approved], ["ปฏิเสธ", history.rejected], ["รอพิจารณา", history.pending]] as const)
            .map(([label, n]) => (
              <div key={label} className="rounded-lg border bg-white p-3">
                <div className="text-xl font-semibold">{n}</div>
                <div className="text-ink/60">{label}</div>
              </div>
            ))}
        </div>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">คำขอที่ส่งมาหาศูนย์ของคุณ ({applications.length})</h2>
        <div className="space-y-3">
          {applications.map((ap) => (
            <div key={ap.id} className="rounded-lg border bg-white p-3 text-sm">
              <div className="mb-1 flex items-center gap-2">
                {ap.pet.imageUrls[0] && <img src={ap.pet.imageUrls[0]} alt={ap.pet.name} className="h-10 w-10 rounded object-cover" />}
                <b>{ap.pet.name}</b>
                <span className={`rounded-full px-2 py-0.5 text-xs ${STATUS_LABEL[ap.status]?.cls}`}>{STATUS_LABEL[ap.status]?.text}</span>
                <span className="ml-auto text-xs text-ink/50">{fmt(ap.createdAt)}</span>
              </div>
              <p className="text-ink/80">{ap.reason}</p>
              <p className="text-ink/60">ที่พัก: {ap.housingType} • {ap.hasExperience ? "เคยเลี้ยงสัตว์" : "ยังไม่เคยเลี้ยง"}</p>
              {ap.shelterNote && <p className="text-ink/60">หมายเหตุของศูนย์: {ap.shelterNote}</p>}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
