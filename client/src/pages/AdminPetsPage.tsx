import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";

const APPROVAL_LABEL: Record<string, string> = { PENDING: "รอตรวจสอบ", APPROVED: "อนุมัติแล้ว", REJECTED: "ไม่อนุมัติ" };

export default function AdminPetsPage() {
  const [approval, setApproval] = useState("PENDING");
  const qc = useQueryClient();

  const { data = [] } = useQuery({
    queryKey: ["admin-pets", approval],
    queryFn: () => api.get("/admin/pets", { params: { approval } }).then((r) => r.data),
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
    onError: (e: any) => alert(e.response?.data?.message ?? "เกิดข้อผิดพลาด"),
  });

  const act = (id: number, a: "APPROVED" | "REJECTED") => {
    const note = window.prompt(a === "REJECTED" ? "เหตุผลที่ไม่อนุมัติ (ศูนย์พักเลี้ยงจะเห็นข้อความนี้)" : "หมายเหตุ (ไม่บังคับ)") ?? undefined;
    review.mutate({ id, approval: a, reviewNote: note });
  };

  return (
    <div className="mx-auto max-w-5xl p-4">
      <h1 className="mb-4 text-2xl font-bold">อนุมัติการเพิ่มสัตว์</h1>
      <select className="mb-4 rounded border px-3 py-2" value={approval} onChange={(e) => setApproval(e.target.value)}>
        <option value="PENDING">รอตรวจสอบ</option><option value="APPROVED">อนุมัติแล้ว</option>
        <option value="REJECTED">ไม่อนุมัติ</option><option value="">ทั้งหมด</option>
      </select>
      {data.length === 0 && <p className="text-gray-500">ไม่มีรายการ</p>}
      <div className="space-y-3">
        {data.map((p: any) => (
          <div key={p.id} className="flex gap-4 rounded-xl border p-4">
            {p.imageUrls[0] && <img src={p.imageUrls[0]} alt={p.name} className="h-24 w-24 rounded object-cover" />}
            <div className="flex-1 text-sm">
              <div className="text-lg font-semibold">{p.name} <span className="text-sm font-normal text-gray-500">• {p.species} • {p.ageMonths} เดือน • {p.province}</span></div>
              <p className="text-gray-600">{p.description}</p>
              <p className="mt-1 text-gray-500">ศูนย์: {p.postedBy.name} ({p.postedBy.phone ?? p.postedBy.email})</p>
              <p className="mt-1">สถานะ: <b>{APPROVAL_LABEL[p.approval]}</b>{p.reviewNote && <span className="text-gray-500"> — {p.reviewNote}</span>}</p>
            </div>
            {p.approval === "PENDING" && (
              <div className="flex flex-col gap-2">
                <button className="rounded bg-emerald-600 px-3 py-1 text-white" onClick={() => act(p.id, "APPROVED")}>อนุมัติ</button>
                <button className="rounded bg-red-600 px-3 py-1 text-white" onClick={() => act(p.id, "REJECTED")}>ไม่อนุมัติ</button>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
