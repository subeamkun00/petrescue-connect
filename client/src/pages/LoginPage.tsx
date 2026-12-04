import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { api } from "../api/client";
import { useAuth } from "../store/auth";
import { getErrorMessage } from "../lib/error";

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
    onError: (e: unknown) => setError(getErrorMessage(e)),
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
    <div className="card mx-auto mt-10 max-w-sm border bg-base-100 shadow-sm">
    <div className="card-body space-y-1">
      <h1 className="text-2xl font-bold">{isRegister ? "สมัครสมาชิก" : "เข้าสู่ระบบ"}</h1>
      {isRegister && <input className="input w-full" placeholder="ชื่อ" value={form.name} onChange={set("name")} />}
      <input className="input w-full" placeholder="อีเมล" value={form.email} onChange={set("email")} />
      <input type="password" className="input w-full" placeholder="รหัสผ่าน" value={form.password} onChange={set("password")} />
      {isRegister && (
        <div>
          <input
            type="password"
            className={`input w-full ${mismatch ? "input-error" : ""}`}
            placeholder="ยืนยันรหัสผ่านอีกครั้ง"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
          />
          {mismatch && <p className="mt-1 text-sm text-error">รหัสผ่านไม่ตรงกัน</p>}
        </div>
      )}
      {isRegister && (
        <select className="select w-full" value={form.role} onChange={set("role")}>
          <option value="ADOPTER">ผู้สนใจรับเลี้ยง</option><option value="SHELTER">ศูนย์พักพิง/ผู้ใจดี</option>
        </select>
      )}
      {error && <div role="alert" className="alert alert-error alert-soft py-2 text-sm"><span>{error}</span></div>}
      <button className="btn btn-primary w-full" onClick={handleSubmit} disabled={submit.isPending || mismatch}>
        {submit.isPending && <span className="loading loading-spinner loading-sm" />}
        {isRegister ? "สมัครสมาชิก" : "เข้าสู่ระบบ"}
      </button>
      <button className="btn btn-link btn-sm" onClick={switchMode}>
        {isRegister ? "มีบัญชีแล้ว? เข้าสู่ระบบ" : "ยังไม่มีบัญชี? สมัครสมาชิก"}
      </button>
    </div>
    </div>
  );
}
