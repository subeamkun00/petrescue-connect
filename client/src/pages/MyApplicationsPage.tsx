import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { getErrorMessage } from "../lib/error";
import { SkeletonList, ErrorBox } from "../components/QueryState";
import type { ApplicationWithPet } from "../types";

const STATUS: Record<string, { text: string; cls: string }> = {
  PENDING: { text: "รอพิจารณา", cls: "badge-warning" },
  APPROVED: { text: "อนุมัติแล้ว", cls: "badge-success" },
  REJECTED: { text: "ปฏิเสธ", cls: "badge-error" },
  CANCELLED: { text: "ยกเลิก", cls: "badge-neutral" },
};

export default function MyApplicationsPage() {
  const qc = useQueryClient();
  const { data = [], isLoading, isError, error, refetch } = useQuery<ApplicationWithPet[]>({
    queryKey: ["my-applications"],
    queryFn: () => api.get<ApplicationWithPet[]>("/applications/me").then((r) => r.data),
  });
  const cancel = useMutation({
    mutationFn: (id: number) => api.patch(`/applications/${id}/cancel`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["my-applications"] }),
    onError: (e: unknown) => alert(getErrorMessage(e, "ยกเลิกไม่สำเร็จ")),
  });

  return (
    <div className="mx-auto max-w-3xl space-y-3 p-4">
      <h1 className="text-2xl font-bold">คำขอรับเลี้ยงของฉัน</h1>
      {isLoading && <SkeletonList />}
      {isError && <ErrorBox error={error} onRetry={refetch} />}
      {!isLoading && !isError && data.length === 0 && <p className="text-base-content/60">ยังไม่มีคำขอ</p>}
      {data.map((a) => (
        <div key={a.id} className="card card-border bg-base-100">
          <div className="card-body flex-row items-center justify-between p-4">
            <div>
              <b>{a.pet.name}</b>{" "}
              <span className={`badge badge-soft ${STATUS[a.status]?.cls ?? ""}`}>{STATUS[a.status]?.text ?? a.status}</span>
              {a.shelterNote && <p className="mt-1 text-sm text-base-content/60">หมายเหตุจากศูนย์: {a.shelterNote}</p>}
            </div>
            {a.status === "PENDING" && (
              <button className="btn btn-error btn-outline btn-sm" disabled={cancel.isPending} onClick={() => cancel.mutate(a.id)}>ยกเลิก</button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}