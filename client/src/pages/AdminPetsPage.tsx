import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { getErrorMessage } from "../lib/error";
import { SkeletonList, ErrorBox } from "../components/QueryState";
import type { AdminPet } from "../types";

const APPROVAL_LABEL: Record<string, string> = { PENDING: "รอตรวจสอบ", APPROVED: "อนุมัติแล้ว", REJECTED: "ไม่อนุมัติ" };

const APPROVAL_BADGE: Record<string, string> = { PENDING: "badge-warning", APPROVED: "badge-success", REJECTED: "badge-error" };

export default function AdminPetsPage() {
  const [approval, setApproval] = useState("PENDING");
  const qc = useQueryClient();

  const { data = [], isLoading, isError, error, refetch } = useQuery<AdminPet[]>({
    queryKey: ["admin-pets", approval],
    queryFn: () => api.get<AdminPet[]>("/admin/pets", { params: { approval } }).then((r) => r.data),
  });

  const review = useMutation({
    mutationFn: (v: { id: number; approval: "APPROVED" | "REJECTED"; reviewNote?: string }) =>
      api.patch(`/admin/pets/${v.id}`, { approval: v.approval, reviewNote: v.reviewNote }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-pets"] });
      qc.invalidateQueries({ queryKey: ["admin-stats"] });
      qc.invalidateQueries({ queryKey: ["pets"] }); // สัตว์ที่อนุมัติแล้วต้องไปโผล่หน้าแรก
      qc.invalidateQueries({ queryKey: ["pets-stats"] });
    },
    onError: (e: unknown) => alert(getErrorMessage(e)),
  });

  const act = (id: number, a: "APPROVED" | "REJECTED") => {
    const note = window.prompt(a === "REJECTED" ? "เหตุผลที่ไม่อนุมัติ (ศูนย์พักเลี้ยงจะเห็นข้อความนี้)" : "หมายเหตุ (ไม่บังคับ)") ?? undefined;
    review.mutate({ id, approval: a, reviewNote: note });
  };

  return (
    <div className="mx-auto max-w-5xl p-4">
      <h1 className="mb-4 text-2xl font-bold">อนุมัติการเพิ่มสัตว์</h1>
      <select className="select mb-4 w-auto" value={approval} onChange={(e) => setApproval(e.target.value)}>
        <option value="PENDING">รอตรวจสอบ</option><option value="APPROVED">อนุมัติแล้ว</option>
        <option value="REJECTED">ไม่อนุมัติ</option><option value="">ทั้งหมด</option>
      </select>
      {isLoading && <SkeletonList />}
      {isError && <ErrorBox error={error} onRetry={refetch} />}
      {!isLoading && !isError && data.length === 0 && <p className="text-base-content/60">ไม่มีรายการ</p>}
      <div className="space-y-3">
        {data.map((p) => (
          <div key={p.id} className="card card-border card-side bg-base-100 p-4 gap-4">
            {p.imageUrls[0] && <img src={p.imageUrls[0]} alt={p.name} className="h-24 w-24 rounded-field object-cover" />}
            <div className="flex-1 text-sm">
              <div className="text-lg font-semibold">{p.name} <span className="text-sm font-normal text-base-content/60">• {p.species} • {p.ageMonths} เดือน • {p.province}</span></div>
              <p className="text-base-content/70">{p.description}</p>
              <p className="mt-1 text-base-content/60">ศูนย์: {p.postedBy.name} ({p.postedBy.phone ?? p.postedBy.email})</p>
              <p className="mt-1">สถานะ: <span className={`badge badge-soft ${APPROVAL_BADGE[p.approval] ?? ""}`}>{APPROVAL_LABEL[p.approval]}</span>{p.reviewNote && <span className="text-base-content/60"> — {p.reviewNote}</span>}</p>
            </div>
            {p.approval === "PENDING" && (
              <div className="flex flex-col gap-2">
                <button className="btn btn-primary btn-sm" disabled={review.isPending} onClick={() => act(p.id, "APPROVED")}>อนุมัติ</button>
                <button className="btn btn-error btn-sm" disabled={review.isPending} onClick={() => act(p.id, "REJECTED")}>ไม่อนุมัติ</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
