import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";

export default function MyApplicationsPage() {
  const qc = useQueryClient();
  const { data = [] } = useQuery({
    queryKey: ["my-applications"],
    queryFn: () => api.get("/applications/me").then((r) => r.data),
  });
  const cancel = useMutation({
    mutationFn: (id: number) => api.patch(`/applications/${id}/cancel`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-applications"] }),
  });

  return (
    <div className="mx-auto max-w-3xl space-y-3 p-4">
      <h1 className="text-2xl font-bold">คำขอรับเลี้ยงของฉัน</h1>
      {data.length === 0 && <p className="text-gray-500">ยังไม่มีคำขอ</p>}
      {data.map((a: any) => (
        <div key={a.id} className="flex items-center justify-between rounded-xl border p-4">
          <div>
            <b>{a.pet.name}</b> <span className="text-sm">• {a.status}</span>
            {a.shelterNote && <p className="text-sm text-gray-500">หมายเหตุจากศูนย์: {a.shelterNote}</p>}
          </div>
          {a.status === "PENDING" && (
            <button className="text-red-600 underline" onClick={() => cancel.mutate(a.id)}>ยกเลิก</button>
          )}
        </div>
      ))}
    </div>
  );
}