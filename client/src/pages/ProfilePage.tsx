import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { useAuth } from "../store/auth";
import Avatar from "../components/Avatar";

const ROLE_LABEL = { ADMIN: "ผู้ดูแลระบบ", SHELTER: "ศูนย์พักเลี้ยง", ADOPTER: "ผู้สนใจรับเลี้ยง" } as const;
const MAX_SIZE = 5 * 1024 * 1024; // ให้ตรงกับฝั่ง server
const input = "w-full rounded border px-3 py-2";

type Profile = {
  id: number; email: string; name: string; phone: string | null; role: keyof typeof ROLE_LABEL;
  avatarUrl: string | null; bio: string | null; province: string | null; createdAt: string;
  _count: { pets: number; applications: number; favorites: number };
};

export default function ProfilePage() {
  const qc = useQueryClient();
  const setUser = useAuth((s) => s.setUser);
  const fileInput = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({ name: "", phone: "", province: "", bio: "" });
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });

  const { data: me } = useQuery<Profile>({
    queryKey: ["profile"],
    queryFn: () => api.get("/profile/me").then((r) => r.data),
  });

  useEffect(() => {
    if (me) setForm({ name: me.name, phone: me.phone ?? "", province: me.province ?? "", bio: me.bio ?? "" });
  }, [me]);

  // อัปเดตข้อมูลใน cache + zustand (ให้ชื่อ/รูปบน Navbar เปลี่ยนทันที)
  const applyProfile = (p: Profile) => {
    qc.setQueryData(["profile"], p);
    setUser({ name: p.name, avatarUrl: p.avatarUrl });
  };
  const onError = (e: any) => alert(e.response?.data?.message ?? e.response?.data?.issues?.[0]?.message ?? "เกิดข้อผิดพลาด");

  const save = useMutation({
    mutationFn: () => api.put("/profile/me", form).then((r) => r.data as Profile),
    onSuccess: (p) => { applyProfile(p); alert("บันทึกโปรไฟล์แล้ว"); },
    onError,
  });
  const upload = useMutation({
    mutationFn: (file: File) => {
      const fd = new FormData();
      fd.append("avatar", file);
      return api.post("/profile/avatar", fd).then((r) => r.data as Profile);
    },
    onSuccess: applyProfile, onError,
  });
  const removeAvatar = useMutation({
    mutationFn: () => api.delete("/profile/avatar").then((r) => r.data as Profile),
    onSuccess: applyProfile, onError,
  });
  const changePw = useMutation({
    mutationFn: () => api.patch("/profile/password", { currentPassword: pw.currentPassword, newPassword: pw.newPassword }),
    onSuccess: () => { setPw({ currentPassword: "", newPassword: "", confirm: "" }); alert("เปลี่ยนรหัสผ่านแล้ว"); },
    onError,
  });

  const onPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!f.type.startsWith("image/") || f.size > MAX_SIZE) return alert("เลือกไฟล์รูปที่ไม่เกิน 5 MB");
    upload.mutate(f);
  };
  const pwMismatch = pw.confirm !== "" && pw.newPassword !== pw.confirm;

  if (!me) return <p className="p-8">กำลังโหลด...</p>;

  return (
    <div className="mx-auto max-w-2xl space-y-8 p-4">
      <section className="flex items-center gap-4">
        <Avatar name={me.name} url={me.avatarUrl} size={88} />
        <div className="space-y-2">
          <div>
            <h1 className="text-2xl font-bold">{me.name}</h1>
            <p className="text-sm text-gray-500">{ROLE_LABEL[me.role]} • สมัครเมื่อ {new Date(me.createdAt).toLocaleDateString("th-TH")}</p>
          </div>
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={onPick} />
          <div className="space-x-2 text-sm">
            <button className="rounded border px-3 py-1 disabled:opacity-50" disabled={upload.isPending} onClick={() => fileInput.current?.click()}>
              📷 {upload.isPending ? "กำลังอัปโหลด..." : "เปลี่ยนรูป"}
            </button>
            {me.avatarUrl && <button className="text-red-600 underline" onClick={() => removeAvatar.mutate()}>ลบรูป</button>}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-3 gap-3 text-center">
        {me.role === "ADOPTER" && <>
          <div className="rounded-xl border p-3"><div className="text-2xl font-bold">{me._count.applications}</div><div className="text-xs text-gray-500">คำขอรับเลี้ยง</div></div>
          <div className="rounded-xl border p-3"><div className="text-2xl font-bold">{me._count.favorites}</div><div className="text-xs text-gray-500">ที่ถูกใจ</div></div>
        </>}
        {me.role !== "ADOPTER" && <div className="rounded-xl border p-3"><div className="text-2xl font-bold">{me._count.pets}</div><div className="text-xs text-gray-500">สัตว์ที่โพสต์</div></div>}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">ข้อมูลส่วนตัว</h2>
        <label className="block text-sm">อีเมล (แก้ไขไม่ได้)
          <input className={input + " mt-1 bg-gray-50 text-gray-500"} value={me.email} disabled />
        </label>
        <label className="block text-sm">ชื่อ
          <input className={input + " mt-1"} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        <label className="block text-sm">เบอร์โทร
          <input className={input + " mt-1"} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        </label>
        <label className="block text-sm">จังหวัด
          <input className={input + " mt-1"} value={form.province} onChange={(e) => setForm({ ...form, province: e.target.value })} />
        </label>
        <label className="block text-sm">แนะนำตัว ({form.bio.length}/500)
          <textarea className={input + " mt-1"} rows={4} maxLength={500} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
        </label>
        <button className="rounded bg-emerald-600 px-4 py-2 text-white disabled:opacity-50" disabled={save.isPending || !form.name.trim()} onClick={() => save.mutate()}>
          บันทึกโปรไฟล์
        </button>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">เปลี่ยนรหัสผ่าน</h2>
        <input type="password" className={input} placeholder="รหัสผ่านปัจจุบัน" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
        <input type="password" className={input} placeholder="รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
        <input type="password" className={input} placeholder="ยืนยันรหัสผ่านใหม่" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
        {pwMismatch && <p className="text-sm text-red-600">รหัสผ่านไม่ตรงกัน</p>}
        <button className="rounded border px-4 py-2 disabled:opacity-50"
          disabled={changePw.isPending || !pw.currentPassword || pw.newPassword.length < 6 || pw.newPassword !== pw.confirm}
          onClick={() => changePw.mutate()}>
          เปลี่ยนรหัสผ่าน
        </button>
      </section>
    </div>
  );
}
