import { Link, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../api/client";
import Avatar from "../components/Avatar";
import { SkeletonList, ErrorBox } from "../components/QueryState";

const STATUS_LABEL: Record<string, { text: string; cls: string }> = {
  PENDING: { text: "รอพิจารณา", cls: "badge-warning" },
  APPROVED: { text: "อนุมัติแล้ว", cls: "badge-success" },
  REJECTED: { text: "ปฏิเสธ", cls: "badge-error" },
  CANCELLED: { text: "ยกเลิก", cls: "badge-neutral" },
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
  const { data, isLoading, error, refetch } = useQuery<Data>({
    queryKey: ["applicant", id],
    queryFn: () => api.get(`/applications/applicants/${id}`).then((r) => r.data),
    retry: false,
  });

  if (isLoading) return <div className="mx-auto max-w-3xl p-6"><SkeletonList count={3} /></div>;
  if (error || !data)
    return (
      <div className="mx-auto max-w-3xl p-6">
        <ErrorBox error={error} onRetry={refetch} />
        <Link to="/shelter" className="link mt-3 inline-block">← กลับ</Link>
      </div>
    );

  const { applicant: a, history, applications } = data;
  return (
    <div className="mx-auto max-w-3xl space-y-6 p-4">
      <Link to="/shelter" className="link text-sm">← กลับไปหน้าจัดการ</Link>

      <section className="card card-border flex-col gap-4 bg-base-100 p-5 sm:flex-row sm:items-center">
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
        <div className="stats w-full border bg-base-100">
          {([["ทั้งหมด", history.total], ["อนุมัติ", history.approved], ["ปฏิเสธ", history.rejected], ["รอพิจารณา", history.pending]] as const)
            .map(([label, n]) => (
              <div key={label} className="stat place-items-center px-2">
                <div className="stat-value text-xl">{n}</div>
                <div className="stat-desc">{label}</div>
              </div>
            ))}
        </div>
      </section>

      <section>
        <h2 className="mb-2 font-semibold">คำขอที่ส่งมาหาศูนย์ของคุณ ({applications.length})</h2>
        <div className="space-y-3">
          {applications.map((ap) => (
            <div key={ap.id} className="card card-border bg-base-100 p-3 text-sm">
              <div className="mb-1 flex items-center gap-2">
                {ap.pet.imageUrls[0] && <img src={ap.pet.imageUrls[0]} alt={ap.pet.name} className="h-10 w-10 rounded-field object-cover" />}
                <b>{ap.pet.name}</b>
                <span className={`badge badge-soft badge-sm ${STATUS_LABEL[ap.status]?.cls ?? ""}`}>{STATUS_LABEL[ap.status]?.text}</span>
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
