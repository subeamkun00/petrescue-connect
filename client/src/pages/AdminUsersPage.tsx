import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { useAuth } from "../store/auth";
import { getErrorMessage } from "../lib/error";
import { SkeletonList, ErrorBox } from "../components/QueryState";
import type { AdminUser } from "../types";

const ROLES = ["ADMIN", "SHELTER", "ADOPTER"];

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const me = useAuth((s) => s.user);
  const { data = [], isLoading, isError, error, refetch } = useQuery<AdminUser[]>({
    queryKey: ["admin-users"],
    queryFn: () => api.get<AdminUser[]>("/admin/users").then((r) => r.data),
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin-users"] });
    qc.invalidateQueries({ queryKey: ["admin-stats"] });
  };
  const onError = (e: unknown) => alert(getErrorMessage(e));

  const changeRole = useMutation({
    mutationFn: (v: { id: number; role: string }) => api.patch(`/admin/users/${v.id}/role`, { role: v.role }),
    onSuccess: refresh, onError,
  });
  const remove = useMutation({
    mutationFn: (id: number) => api.delete(`/admin/users/${id}`),
    onSuccess: refresh, onError,
  });

  return (
    <div className="mx-auto max-w-5xl p-4">
      <h1 className="mb-4 text-2xl font-bold">จัดการผู้ใช้ ({data.length})</h1>
      {isLoading && <SkeletonList />}
      {isError && <ErrorBox error={error} onRetry={refetch} />}
      <div className="overflow-x-auto rounded-box border bg-base-100">
      <table className="table">
        <thead><tr><th>ชื่อ</th><th>อีเมล</th><th>Role</th><th>สัตว์/คำขอ</th><th></th></tr></thead>
        <tbody>
          {data.map((u) => (
            <tr key={u.id} className="hover:bg-base-200/50">
              <td>{u.name}</td>
              <td className="text-base-content/60">{u.email}</td>
              <td>
                <select className="select select-sm w-auto" value={u.role} disabled={u.id === me?.id}
                  onChange={(e) => changeRole.mutate({ id: u.id, role: e.target.value })}>
                  {ROLES.map((r) => <option key={r}>{r}</option>)}
                </select>
              </td>
              <td>{u._count.pets} / {u._count.applications}</td>
              <td>
                {u.id !== me?.id && (
                  <button className="btn btn-error btn-ghost btn-xs"
                    onClick={() => confirm(`ลบผู้ใช้ ${u.name}?`) && remove.mutate(u.id)}>ลบ</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
      <p className="mt-3 text-xs text-base-content/60">หมายเหตุ: token เก็บ role ไว้ ผู้ใช้ที่ถูกเปลี่ยน role ต้องล็อกอินใหม่จึงจะมีผล</p>
    </div>
  );
}