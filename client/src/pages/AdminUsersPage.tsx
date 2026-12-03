import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { useAuth } from "../store/auth";

const ROLES = ["ADMIN", "SHELTER", "ADOPTER"];

export default function AdminUsersPage() {
  const qc = useQueryClient();
  const me = useAuth((s) => s.user);
  const { data = [] } = useQuery({
    queryKey: ["admin-users"],
    queryFn: () => api.get("/admin/users").then((r) => r.data),
  });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["admin-users"] });
    qc.invalidateQueries({ queryKey: ["admin-stats"] });
  };
  const onError = (e: any) => alert(e.response?.data?.message ?? "เกิดข้อผิดพลาด");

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
      <table className="w-full text-left text-sm">
        <thead><tr className="border-b"><th className="p-2">ชื่อ</th><th>อีเมล</th><th>Role</th><th>สัตว์/คำขอ</th><th></th></tr></thead>
        <tbody>
          {data.map((u: any) => (
            <tr key={u.id} className="border-b">
              <td className="p-2">{u.name}</td>
              <td className="text-gray-500">{u.email}</td>
              <td>
                <select className="rounded border px-2 py-1" value={u.role} disabled={u.id === me?.id}
                  onChange={(e) => changeRole.mutate({ id: u.id, role: e.target.value })}>
                  {ROLES.map((r) => <option key={r}>{r}</option>)}
                </select>
              </td>
              <td>{u._count.pets} / {u._count.applications}</td>
              <td>
                {u.id !== me?.id && (
                  <button className="text-red-600 underline"
                    onClick={() => confirm(`ลบผู้ใช้ ${u.name}?`) && remove.mutate(u.id)}>ลบ</button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-xs text-gray-500">หมายเหตุ: token เก็บ role ไว้ ผู้ใช้ที่ถูกเปลี่ยน role ต้องล็อกอินใหม่จึงจะมีผล</p>
    </div>
  );
}