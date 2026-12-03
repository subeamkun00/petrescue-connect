import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { api } from "../api/client";
import { useAuth } from "../store/auth";

export default function LoginPage() {
  const [mode, setMode] = useState<"login" | "register">("login");
  const [form, setForm] = useState({ email: "", password: "", name: "", role: "ADOPTER" });
  const [confirmPassword, setConfirmPassword] = useState("");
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

  const isRegister = mode === "register";
  // แสดงเตือนทันทีเมื่อเริ่มพิมพ์ยืนยันรหัสผ่านแล้วไม่ตรงกัน
  const mismatch = isRegister && confirmPassword !== "" && confirmPassword !== form.password;

  const handleSubmit = () => {
    if (isRegister) {
      if (form.password.length < 6) return setError("รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร");
      if (form.password !== confirmPassword) return setError("รหัสผ่านและการยืนยันรหัสผ่านไม่ตรงกัน");
    }
    setError("");
    submit.mutate();
  };

  const switchMode = () => {
    setMode(isRegister ? "login" : "register");
    setConfirmPassword("");
    setError("");
  };

  return (
    <div className="mx-auto mt-10 max-w-sm space-y-3 p-4">
      <h1 className="text-2xl font-bold">{isRegister ? "สมัครสมาชิก" : "เข้าสู่ระบบ"}</h1>
      {isRegister && <input className="w-full rounded border px-3 py-2" placeholder="ชื่อ" value={form.name} onChange={set("name")} />}
      <input className="w-full rounded border px-3 py-2" placeholder="อีเมล" value={form.email} onChange={set("email")} />
      <input type="password" className="w-full rounded border px-3 py-2" placeholder="รหัสผ่าน" value={form.password} onChange={set("password")} />
      {isRegister && (
        <div>
          <input
            type="password"
            className={`w-full rounded border px-3 py-2 ${mismatch ? "border-red-500" : ""}`}
            placeholder="ยืนยันรหัสผ่านอีกครั้ง"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          {mismatch && <p className="mt-1 text-sm text-red-600">รหัสผ่านไม่ตรงกัน</p>}
        </div>
      )}
      {isRegister && (
        <select className="w-full rounded border px-3 py-2" value={form.role} onChange={set("role")}>
          <option value="ADOPTER">ผู้สนใจรับเลี้ยง</option><option value="SHELTER">ศูนย์พักพิง/ผู้ใจดี</option>
        </select>
      )}
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button className="w-full rounded bg-emerald-600 py-2 text-white disabled:opacity-50" onClick={handleSubmit} disabled={submit.isPending || mismatch}>
        {isRegister ? "สมัครสมาชิก" : "เข้าสู่ระบบ"}
      </button>
      <button className="text-sm underline" onClick={switchMode}>
        {isRegister ? "มีบัญชีแล้ว? เข้าสู่ระบบ" : "ยังไม่มีบัญชี? สมัครสมาชิก"}
      </button>
    </div>
  );
}
