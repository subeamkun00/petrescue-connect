import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";

export default function AdminApplicationsPage() {
  const [status, setStatus] = useState("PENDING");
  const qc = useQueryClient();

  const { data = [] } = useQuery({
    queryKey: ["admin-applications", status],
    queryFn: () => api.get("/admin/applications", { params: { status } }).then((r) => r.data),
  });

  const review = useMutation({
    mutationFn: (v: { id: number; status: "APPROVED" | "REJECTED"; adminNote?: string }) =>
      api.patch(`/admin/applications/${v.id}`, { status: v.status, adminNote: v.adminNote }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin-applications"] });
      qc.invalidateQueries({ queryKey: ["pets"] }); // สัตว์ที่ถูกอนุมัติต้องหายจากหน้าแรก
    },
    onError: (e: any) => alert(e.response?.data?.message ?? "เกิดข้อผิดพลาด"),
  });

  const act = (id: number, s: "APPROVED" | "REJECTED") => {
    const note = window.prompt("เหตุผล/หมายเหตุ (ไม่บังคับ)") ?? undefined;
    review.mutate({ id, status: s, adminNote: note });
  };

  return (
    <div className="mx-auto max-w-5xl p-4">
      <h1 className="mb-4 text-2xl font-bold">จัดการคำขอรับเลี้ยง</h1>
      <select className="mb-4 rounded border px-3 py-2" value={status} onChange={(e) => setStatus(e.target.value)}>
        <option value="PENDING">รอพิจารณา</option><option value="APPROVED">อนุมัติแล้ว</option>
        <option value="REJECTED">ปฏิเสธแล้ว</option><option value="">ทั้งหมด</option>
      </select>
      <table className="w-full text-left text-sm">
        <thead><tr className="border-b"><th className="p-2">สัตว์</th><th>ผู้ยื่น</th><th>เหตุผล</th><th>สถานะ</th><th></th></tr></thead>
        <tbody>
          {data.map((a: any) => (
            <tr key={a.id} className="border-b">
              <td className="p-2">{a.pet.name}</td>
              <td>{a.applicant.name}<br /><span className="text-gray-500">{a.applicant.email}</span></td>
              <td>{a.reason}</td>
              <td>{a.status}</td>
              <td className="space-x-2">
                {a.status === "PENDING" && (<>
                  <button className="rounded bg-emerald-600 px-2 py-1 text-white" onClick={() => act(a.id, "APPROVED")}>อนุมัติ</button>
                  <button className="rounded bg-red-600 px-2 py-1 text-white" onClick={() => act(a.id, "REJECTED")}>ปฏิเสธ</button>
                </>)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}