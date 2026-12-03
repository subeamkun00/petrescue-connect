import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { api } from "../api/client";
import { useAuth } from "../store/auth";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({ email: "", password: "", name: "", role: "ADOPTER" });
  const [error, setError] = useState("");
  const { login } = useAuth();
  const nav = useNavigate();

  const submit = useMutation({
    mutationFn: () => api.post(`/auth/${mode}`, form).then((r) => r.data),
    onSuccess: (d) => { login(d.token, d.user); nav("/"); },
    onError: (e: any) => setError(e.response?.data?.message ?? "เกิดข้อผิดพลาด"),
  });
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm({ ...form, [k]: e.target.value });

  return (
    <div className="mx-auto mt-10 max-w-sm space-y-3 p-4">
      <h1 className="text-2xl font-bold">{mode === "login" ? "เข้าสู่ระบบ" : "สมัครสมาชิก"}</h1>
      {mode === "register" && <input className="w-full rounded border px-3 py-2" placeholder="ชื่อ" value={form.name} onChange={set("name")} />}
      <input className="w-full rounded border px-3 py-2" placeholder="อีเมล" value={form.email} onChange={set("email")} />
      <input type="password" className="w-full rounded border px-3 py-2" placeholder="รหัสผ่าน" value={form.password} onChange={set("password")} />
      {mode === "register" && (
        <select className="w-full rounded border px-3 py-2" value={form.role} onChange={set("role")}>
          <option value="ADOPTER">ผู้สนใจรับเลี้ยง</option><option value="SHELTER">ศูนย์พักพิง/ผู้ใจดี</option>
        </select>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button className="w-full rounded bg-emerald-600 py-2 text-white" onClick={() => submit.mutate()} disabled={submit.isPending}>
        {mode === "login" ? "เข้าสู่ระบบ" : "สมัครสมาชิก"}
      </button>
      <button className="text-sm underline" onClick={() => setMode(mode === "login" ? "register" : "login")}>
        {mode === "login" ? "ยังไม่มีบัญชี? สมัครสมาชิก" : "มีบัญชีแล้ว? เข้าสู่ระบบ"}
      </button>
    </div>
  );
}