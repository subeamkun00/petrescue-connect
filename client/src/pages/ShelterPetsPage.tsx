import { useEffect, useMemo, useRef, useState, type ChangeEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import Avatar from "../components/Avatar";

const empty = {
  name: "", species: "DOG", breed: "", gender: "UNKNOWN", size: "MEDIUM",
  ageYears: "0", ageMonths: "0", province: "", description: "",
  isVaccinated: false, isNeutered: false, healthNotes: "",
};
const MAX_IMAGES = 5;
const MAX_SIZE = 5 * 1024 * 1024; // 5 MB ต่อรูป ให้ตรงกับฝั่ง server
const APPROVAL_LABEL: Record<string, { text: string; cls: string }> = {
  PENDING: { text: "รอแอดมินตรวจสอบ", cls: "bg-amber-100 text-amber-800" },
  APPROVED: { text: "อนุมัติแล้ว", cls: "bg-emerald-100 text-emerald-800" },
  REJECTED: { text: "ไม่อนุมัติ", cls: "bg-red-100 text-red-800" },
};
const OPTIONS = {
  species: [["DOG", "สุนัข"], ["CAT", "แมว"], ["RABBIT", "กระต่าย"], ["BIRD", "นก"], ["OTHER", "อื่น ๆ"]],
  gender: [["MALE", "ผู้"], ["FEMALE", "เมีย"], ["UNKNOWN", "ไม่ทราบเพศ"]],
  size: [["SMALL", "เล็ก"], ["MEDIUM", "กลาง"], ["LARGE", "ใหญ่"]],
} as const;
const input = "w-full rounded border px-3 py-2";

function Field({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block text-sm ${className}`}>
      <span className="mb-1 block font-medium">{label}</span>
      {children}
    </label>
  );
}

export default function ShelterPetsPage() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);                   // popup เพิ่ม/แก้ไขสัตว์
  const [form, setForm] = useState(empty);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [existing, setExisting] = useState<string[]>([]); // รูปที่อยู่บน server แล้ว (ตอนแก้ไข)
  const [files, setFiles] = useState<File[]>([]);          // รูปใหม่ที่เลือกจากเครื่อง
  const fileInput = useRef<HTMLInputElement>(null);

  const previews = useMemo(() => files.map((f) => URL.createObjectURL(f)), [files]);
  useEffect(() => () => previews.forEach(URL.revokeObjectURL), [previews]);

  const onPickFiles = (e: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(e.target.files ?? []);
    e.target.value = ""; // ให้เลือกไฟล์เดิมซ้ำได้
    const valid = picked.filter((f) => f.type.startsWith("image/") && f.size <= MAX_SIZE);
    if (valid.length < picked.length) alert("ข้ามไฟล์ที่ไม่ใช่รูป หรือใหญ่เกิน 5 MB");
    const room = MAX_IMAGES - existing.length - files.length;
    if (valid.length > room) alert(`ใส่รูปได้สูงสุด ${MAX_IMAGES} รูป`);
    setFiles([...files, ...valid.slice(0, Math.max(room, 0))]);
  };

  const { data: pets = [] } = useQuery({ queryKey: ["my-pets"], queryFn: () => api.get("/pets/mine").then((r) => r.data) });
  const { data: incoming = [] } = useQuery({ queryKey: ["incoming"], queryFn: () => api.get("/applications/incoming").then((r) => r.data) });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ["my-pets"] });
    qc.invalidateQueries({ queryKey: ["pets"] });
    qc.invalidateQueries({ queryKey: ["pet"] }); // หน้ารายละเอียดต้องเห็นข้อมูลใหม่
  };
  const closeModal = () => { setOpen(false); setForm(empty); setEditingId(null); setExisting([]); setFiles([]); };
  const openAdd = () => { setForm(empty); setEditingId(null); setExisting([]); setFiles([]); setOpen(true); };

  const save = useMutation({
    mutationFn: async () => {
      // อัปโหลดรูปใหม่ก่อน แล้วค่อยบันทึกสัตว์พร้อม URL ของรูปทั้งหมด
      let uploaded: string[] = [];
      if (files.length) {
        const fd = new FormData();
        files.forEach((f) => fd.append("images", f));
        uploaded = (await api.post("/pets/upload", fd)).data.urls;
      }
      const body = {
        name: form.name, species: form.species, breed: form.breed.trim() || undefined,
        gender: form.gender, size: form.size,
        ageMonths: Number(form.ageYears || 0) * 12 + Number(form.ageMonths || 0),
        province: form.province, description: form.description,
        isVaccinated: form.isVaccinated, isNeutered: form.isNeutered,
        healthNotes: form.healthNotes.trim() || undefined,
        imageUrls: [...existing, ...uploaded],
      };
      return editingId ? api.put(`/pets/${editingId}`, body) : api.post("/pets", body);
    },
    onSuccess: () => {
      if (!editingId) alert("ส่งข้อมูลแล้ว รอแอดมินตรวจสอบก่อนแสดงบนเว็บไซต์");
      closeModal(); refresh();
    },
    onError: (e: any) => alert(e.response?.data?.message ?? "กรอกข้อมูลไม่ครบ"),
  });
  const review = useMutation({
    mutationFn: (v: { id: number; status: "APPROVED" | "REJECTED"; shelterNote?: string }) =>
      api.patch(`/applications/${v.id}/review`, { status: v.status, shelterNote: v.shelterNote }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["incoming"] });
      refresh(); // อนุมัติแล้วสัตว์เปลี่ยนเป็น ADOPTED
      qc.invalidateQueries({ queryKey: ["pets-stats"] });
    },
    onError: (e: any) => alert(e.response?.data?.message ?? "เกิดข้อผิดพลาด"),
  });
  const decide = (id: number, status: "APPROVED" | "REJECTED") => {
    const note = window.prompt("เหตุผล/หมายเหตุถึงผู้ขอ (ไม่บังคับ)") ?? undefined;
    review.mutate({ id, status, shelterNote: note });
  };
  const remove = useMutation({ mutationFn: (id: number) => api.delete(`/pets/${id}`), onSuccess: refresh });

  const startEdit = (p: any) => {
    setEditingId(p.id);
    setForm({
      name: p.name, species: p.species, breed: p.breed ?? "", gender: p.gender, size: p.size,
      ageYears: String(Math.floor(p.ageMonths / 12)), ageMonths: String(p.ageMonths % 12),
      province: p.province, description: p.description,
      isVaccinated: p.isVaccinated, isNeutered: p.isNeutered, healthNotes: p.healthNotes ?? "",
    });
    setExisting(p.imageUrls);
    setFiles([]);
    setOpen(true);
  };

  // popup: กด Esc เพื่อปิด + กันหน้าด้านหลังเลื่อน
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape" && !save.isPending) closeModal(); };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", onKey); document.body.style.overflow = prev; };
  }, [open, save.isPending]);

  return (
    <div className="mx-auto max-w-4xl space-y-8 p-4">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">จัดการสัตว์</h1>
        <button className="rounded-full bg-leaf px-5 py-2 font-medium text-white transition-colors hover:bg-ink" onClick={openAdd}>
          + เพิ่มสัตว์
        </button>
      </header>

      <section>
        <h2 className="mb-2 text-xl font-semibold">สัตว์ของฉัน ({pets.length})</h2>
        {pets.length === 0 && <p className="text-sm text-ink/60">ยังไม่มีสัตว์ กดปุ่ม "+ เพิ่มสัตว์" เพื่อเริ่มต้น</p>}
        {pets.map((p: any) => (
          <div key={p.id} className="flex justify-between border-b py-2">
            <span>
              {p.name} • {p.species} • {p.status}{" "}
              <span className={`rounded-full px-2 py-0.5 text-xs ${APPROVAL_LABEL[p.approval].cls}`}>{APPROVAL_LABEL[p.approval].text}</span>
              {p.approval === "REJECTED" && p.reviewNote && <span className="block text-xs text-red-600">เหตุผล: {p.reviewNote} (แก้ไขแล้วบันทึกเพื่อส่งตรวจใหม่)</span>}
            </span>
            <span className="space-x-3">
              <button className="text-emerald-700 underline" onClick={() => startEdit(p)}>แก้ไข</button>
              <button className="text-red-600 underline" onClick={() => confirm("ลบสัตว์ตัวนี้?") && remove.mutate(p.id)}>ลบ</button>
            </span>
          </div>
        ))}
      </section>

      <section>
        <h2 className="mb-2 text-xl font-semibold">คำขอที่เข้ามา ({incoming.length})</h2>
        {incoming.map((a: any) => (
          <div key={a.id} className="border-b py-2 text-sm">
            <div className="flex items-center gap-2">
              <Avatar name={a.applicant.name} url={a.applicant.avatarUrl} size={36} />
              <span>
                <b>{a.pet.name}</b> ← {a.applicant.name} ({a.applicant.phone ?? a.applicant.email}) • {a.status}
                <Link to={`/shelter/applicants/${a.applicant.id}`} className="ml-2 text-emerald-700 underline">ดูโปรไฟล์</Link>
              </span>
            </div>
            <p className="text-gray-500">{a.reason}</p>
            <p className="text-gray-500">ที่พัก: {a.housingType} • {a.hasExperience ? "เคยเลี้ยงสัตว์" : "ยังไม่เคยเลี้ยง"}</p>
            {a.shelterNote && <p className="text-gray-500">หมายเหตุ: {a.shelterNote}</p>}
            {a.status === "PENDING" && (
              <div className="mt-1 space-x-2">
                <button className="rounded bg-emerald-600 px-2 py-1 text-white" disabled={review.isPending} onClick={() => decide(a.id, "APPROVED")}>อนุมัติ</button>
                <button className="rounded bg-red-600 px-2 py-1 text-white" disabled={review.isPending} onClick={() => decide(a.id, "REJECTED")}>ปฏิเสธ</button>
              </div>
            )}
          </div>
        ))}
      </section>

      {open && (
        <div className="fixed inset-0 z-30 flex items-start justify-center overflow-y-auto bg-black/50 p-4 sm:items-center">
          <div role="dialog" aria-modal="true" aria-labelledby="pet-modal-title"
            className="my-4 w-full max-w-2xl rounded-xl bg-paper p-5 shadow-xl">
            <div className="mb-4 flex items-start justify-between">
              <h2 id="pet-modal-title" className="font-display text-xl">
                {editingId ? `แก้ไขข้อมูลสัตว์ #${editingId}` : "เพิ่มสัตว์ที่ต้องการบ้าน"}
              </h2>
              <button type="button" aria-label="ปิด" disabled={save.isPending} onClick={closeModal}
                className="h-8 w-8 rounded-full text-xl leading-none hover:bg-white">×</button>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <Field label="ชื่อสัตว์">
                <input className={input} placeholder="เช่น ถุงทอง" autoFocus value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </Field>
              <Field label="จังหวัด">
                <input className={input} placeholder="เช่น กรุงเทพมหานคร" value={form.province}
                  onChange={(e) => setForm({ ...form, province: e.target.value })} />
              </Field>
              <Field label="ชนิดสัตว์">
                <select className={input} value={form.species} onChange={(e) => setForm({ ...form, species: e.target.value })}>
                  {OPTIONS.species.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </Field>
              <Field label="สายพันธุ์ (ไม่บังคับ)">
                <input className={input} placeholder="เช่น ไทยหลังอาน, วิเชียรมาศ" value={form.breed}
                  onChange={(e) => setForm({ ...form, breed: e.target.value })} />
              </Field>
              <Field label="เพศ">
                <select className={input} value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                  {OPTIONS.gender.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </Field>
              <Field label="ขนาด">
                <select className={input} value={form.size} onChange={(e) => setForm({ ...form, size: e.target.value })}>
                  {OPTIONS.size.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
                </select>
              </Field>
              <Field label="อายุ" className="sm:col-span-2">
                <div className="flex items-center gap-2">
                  <input type="number" min={0} max={40} className="w-24 rounded border px-3 py-2" value={form.ageYears}
                    onChange={(e) => setForm({ ...form, ageYears: e.target.value })} />
                  <span>ปี</span>
                  <input type="number" min={0} max={11} className="w-24 rounded border px-3 py-2" value={form.ageMonths}
                    onChange={(e) => setForm({ ...form, ageMonths: e.target.value })} />
                  <span>เดือน</span>
                </div>
              </Field>

              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm sm:col-span-2">
                <label className="flex items-center gap-2">
                  <input type="checkbox" className="h-4 w-4 accent-[#2f7d5b]" checked={form.isVaccinated}
                    onChange={(e) => setForm({ ...form, isVaccinated: e.target.checked })} />
                  ฉีดวัคซีนแล้ว
                </label>
                <label className="flex items-center gap-2">
                  <input type="checkbox" className="h-4 w-4 accent-[#2f7d5b]" checked={form.isNeutered}
                    onChange={(e) => setForm({ ...form, isNeutered: e.target.checked })} />
                  ทำหมันแล้ว
                </label>
              </div>

              <Field label="นิสัยและรายละเอียด" className="sm:col-span-2">
                <textarea rows={3} className={input} placeholder="เช่น ขี้อ้อน เป็นมิตรกับเด็ก ชอบเล่นกับคน"
                  value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
              </Field>
              <Field label="ข้อมูลสุขภาพเพิ่มเติม (ไม่บังคับ)" className="sm:col-span-2">
                <textarea rows={2} className={input} placeholder="เช่น แพ้อาหารทะเล เคยผ่าตัดขาหลัง"
                  value={form.healthNotes} onChange={(e) => setForm({ ...form, healthNotes: e.target.value })} />
              </Field>

              <div className="space-y-2 sm:col-span-2">
                <span className="block text-sm font-medium">รูปภาพ</span>
                <div className="flex flex-wrap gap-2">
                  {existing.map((u) => (
                    <div key={u} className="relative">
                      <img src={u} className="h-20 w-20 rounded object-cover" />
                      <button type="button" aria-label="ลบรูป" onClick={() => setExisting(existing.filter((x) => x !== u))}
                        className="absolute -right-2 -top-2 h-6 w-6 rounded-full bg-red-600 text-white">×</button>
                    </div>
                  ))}
                  {previews.map((u, i) => (
                    <div key={u} className="relative">
                      <img src={u} className="h-20 w-20 rounded object-cover" />
                      <button type="button" aria-label="ลบรูป" onClick={() => setFiles(files.filter((_, j) => j !== i))}
                        className="absolute -right-2 -top-2 h-6 w-6 rounded-full bg-red-600 text-white">×</button>
                    </div>
                  ))}
                </div>
                <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden onChange={onPickFiles} />
                <button type="button" className="rounded border bg-white px-3 py-2 text-sm disabled:opacity-50"
                  disabled={existing.length + files.length >= MAX_IMAGES} onClick={() => fileInput.current?.click()}>
                  📷 เลือกรูปจากเครื่อง ({existing.length + files.length}/{MAX_IMAGES})
                </button>
              </div>
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <button className="rounded-full border bg-white px-5 py-2" disabled={save.isPending} onClick={closeModal}>ยกเลิก</button>
              <button className="rounded-full bg-leaf px-6 py-2 font-medium text-white disabled:opacity-60"
                disabled={save.isPending} onClick={() => save.mutate()}>
                {save.isPending ? "กำลังบันทึก…" : editingId ? "บันทึก" : "เพิ่มสัตว์"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
