import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { useAuth } from "../store/auth";
import Avatar from "../components/Avatar";
import { getErrorMessage } from "../lib/error";
import { SkeletonList, ErrorBox } from "../components/QueryState";

const ROLE_LABEL = { ADMIN: "ผู้ดูแลระบบ", SHELTER: "ศูนย์พักเลี้ยง", ADOPTER: "ผู้สนใจรับเลี้ยง" } as const;
const MAX_SIZE = 5 * 1024 * 1024; // ให้ตรงกับฝั่ง server
const input = "input w-full";

type Profile = {
  id: number; email: string; name: string; phone: string | null; role: keyof typeof ROLE_LABEL;
  avatarUrl: string | null; bio: string | null; province: string | null; createdAt: string;
  _count: { pets: number; applications: number; favorites: number };
};

type ProfileForm = { name: string; phone: string; province: string; bio: string };

export default function ProfilePage() {
  const qc = useQueryClient();
  const setUser = useAuth((s) => s.setUser);
  const fileInput = useRef<HTMLInputElement>(null);
  // draft = สิ่งที่ผู้ใช้พิมพ์แก้เอง ถ้ายังไม่แก้ให้ใช้ข้อมูลจาก server (ไม่ต้อง setState ใน effect)
  const [draft, setDraft] = useState<ProfileForm | null>(null);
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });

  const { data: me, isLoading, isError, error, refetch } = useQuery<Profile>({
    queryKey: ["profile"],
    queryFn: () => api.get<Profile>("/profile/me").then((r) => r.data),
  });

  const form: ProfileForm = draft ?? {
    name: me?.name ?? "", phone: me?.phone ?? "", province: me?.province ?? "", bio: me?.bio ?? "",
  };
  const setForm = (f: ProfileForm) => setDraft(f);

  // อัปเดตข้อมูลใน cache + zustand (ให้ชื่อ/รูปบน Navbar เปลี่ยนทันที)
  const applyProfile = (p: Profile) => {
    qc.setQueryData(["profile"], p);
    setUser({ name: p.name, avatarUrl: p.avatarUrl });
  };
  const onError = (e: unknown) => alert(getErrorMessage(e));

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

  if (isLoading) return <div className="mx-auto max-w-2xl p-4"><SkeletonList count={3} /></div>;
  if (isError || !me) return <div className="mx-auto max-w-2xl p-4"><ErrorBox error={error} onRetry={refetch} /></div>;

  return (
    <div className="mx-auto max-w-2xl space-y-8 p-4">
      <section className="flex items-center gap-4">
        <Avatar name={me.name} url={me.avatarUrl} size={88} />
        <div className="space-y-2">
          <div>
            <h1 className="text-2xl font-bold">{me.name}</h1>
            <p className="text-sm text-base-content/60">{ROLE_LABEL[me.role]} • สมัครเมื่อ {new Date(me.createdAt).toLocaleDateString("th-TH")}</p>
          </div>
          <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" hidden onChange={onPick} />
          <div className="space-x-2 text-sm">
            <button className="btn btn-outline btn-sm" disabled={upload.isPending} onClick={() => fileInput.current?.click()}>
              📷 {upload.isPending ? "กำลังอัปโหลด..." : "เปลี่ยนรูป"}
            </button>
            {me.avatarUrl && <button className="btn btn-error btn-ghost btn-sm" disabled={removeAvatar.isPending} onClick={() => removeAvatar.mutate()}>ลบรูป</button>}
          </div>
        </div>
      </section>

      <section className="stats stats-vertical w-full border bg-base-100 sm:stats-horizontal">
        {me.role === "ADOPTER" && <>
          <div className="stat place-items-center"><div className="stat-value text-2xl">{me._count.applications}</div><div className="stat-desc">คำขอรับเลี้ยง</div></div>
          <div className="stat place-items-center"><div className="stat-value text-2xl">{me._count.favorites}</div><div className="stat-desc">ที่ถูกใจ</div></div>
        </>}
        {me.role !== "ADOPTER" && <div className="stat place-items-center"><div className="stat-value text-2xl">{me._count.pets}</div><div className="stat-desc">สัตว์ที่โพสต์</div></div>}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">ข้อมูลส่วนตัว</h2>
        <label className="block text-sm">อีเมล (แก้ไขไม่ได้)
          <input className={input + " mt-1"} value={me.email} disabled />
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
          <textarea className="textarea mt-1 w-full" rows={4} maxLength={500} value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
        </label>
        <button className="btn btn-primary" disabled={save.isPending || !form.name.trim()} onClick={() => save.mutate()}>
          บันทึกโปรไฟล์
        </button>
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">เปลี่ยนรหัสผ่าน</h2>
        <input type="password" className={input} placeholder="รหัสผ่านปัจจุบัน" value={pw.currentPassword} onChange={(e) => setPw({ ...pw, currentPassword: e.target.value })} />
        <input type="password" className={input} placeholder="รหัสผ่านใหม่ (อย่างน้อย 6 ตัวอักษร)" value={pw.newPassword} onChange={(e) => setPw({ ...pw, newPassword: e.target.value })} />
        <input type="password" className={input} placeholder="ยืนยันรหัสผ่านใหม่" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
        {pwMismatch && <p className="text-sm text-error">รหัสผ่านไม่ตรงกัน</p>}
        <button className="btn btn-outline"
          disabled={changePw.isPending || !pw.currentPassword || pw.newPassword.length < 6 || pw.newPassword !== pw.confirm}
          onClick={() => changePw.mutate()}>
          เปลี่ยนรหัสผ่าน
        </button>
      </section>
    </div>
  );
}
