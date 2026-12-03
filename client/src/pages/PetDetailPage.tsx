import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../api/client";
import { useAuth } from "../store/auth";
import FavoriteButton from "../components/FavoriteButton";

const SPECIES: Record<string, string> = { DOG: "สุนัข", CAT: "แมว", RABBIT: "กระต่าย", BIRD: "นก", OTHER: "อื่น ๆ" };
const GENDER: Record<string, string> = { MALE: "ผู้", FEMALE: "เมีย", UNKNOWN: "ไม่ทราบเพศ" };
const SIZE: Record<string, string> = { SMALL: "เล็ก", MEDIUM: "กลาง", LARGE: "ใหญ่" };
const STATUS: Record<string, string> = { AVAILABLE: "พร้อมให้รับเลี้ยง", PENDING: "กำลังพิจารณา", ADOPTED: "ได้บ้านแล้ว" };

function formatAge(m: number) {
  const y = Math.floor(m / 12), r = m % 12;
  if (y === 0) return `${m} เดือน`;
  return r ? `${y} ปี ${r} เดือน` : `${y} ปี`;
}

export default function PetDetailPage() {
  const { id } = useParams();
  const user = useAuth((s) => s.user);
  const qc = useQueryClient();
  const [img, setImg] = useState(0);
  const [form, setForm] = useState({ reason: "", housingType: "บ้านเดี่ยว", hasExperience: false });

  const { data: pet, isLoading } = useQuery({
    queryKey: ["pet", id],
    queryFn: () => api.get(`/pets/${id}`).then((r) => r.data),
  });

  const apply = useMutation({
    mutationFn: () => api.post("/applications", { petId: Number(id), ...form }),
    onSuccess: () => {
      alert("ส่งคำขอเรียบร้อย รอการพิจารณา");
      qc.invalidateQueries({ queryKey: ["my-applications"] });
    },
    onError: (e: any) => alert(e.response?.data?.message ?? "เกิดข้อผิดพลาด"),
  });

  if (isLoading) return <p className="p-8">กำลังโหลด...</p>;
  if (!pet) return <p className="p-8">ไม่พบสัตว์ตัวนี้</p>;

  return (
    <div className="mx-auto grid max-w-5xl gap-8 p-4 md:grid-cols-2">
      <div>
        <img src={pet.imageUrls[img]} alt={pet.name} className="h-80 w-full rounded-xl object-cover" />
        <div className="mt-2 flex gap-2">
          {pet.imageUrls.map((u: string, i: number) => (
            <img key={u} src={u} onClick={() => setImg(i)} className="h-16 w-16 cursor-pointer rounded object-cover" />
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <h1 className="text-3xl font-bold">{pet.name}</h1>
          <FavoriteButton petId={pet.id} />
        </div>
        {pet.approval !== "APPROVED" && (
          <p className="rounded bg-amber-100 px-3 py-2 text-sm text-amber-800">
            {pet.approval === "PENDING" ? "โพสต์นี้รอแอดมินตรวจสอบ ยังไม่แสดงต่อสาธารณะ" : `โพสต์นี้ไม่ได้รับอนุมัติ${pet.reviewNote ? `: ${pet.reviewNote}` : ""}`}
          </p>
        )}
        <p className="text-gray-600">📍 {pet.province} • {STATUS[pet.status] ?? pet.status}</p>

        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-xl border bg-white p-4 text-sm">
          {([
            ["ชนิด", SPECIES[pet.species] ?? pet.species],
            ["สายพันธุ์", pet.breed || "ไม่ระบุสายพันธุ์"],
            ["เพศ", GENDER[pet.gender] ?? pet.gender],
            ["ขนาด", SIZE[pet.size] ?? pet.size],
            ["อายุ", formatAge(pet.ageMonths)],
          ] as const).map(([k, v]) => (
            <div key={k}>
              <dt className="text-ink/60">{k}</dt>
              <dd className="font-medium">{v}</dd>
            </div>
          ))}
        </dl>

        <div className="flex flex-wrap gap-2 text-sm">
          <span className={`rounded-full px-3 py-1 ${pet.isVaccinated ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-600"}`}>
            {pet.isVaccinated ? "✓ ฉีดวัคซีนแล้ว" : "ยังไม่ฉีดวัคซีน"}
          </span>
          <span className={`rounded-full px-3 py-1 ${pet.isNeutered ? "bg-emerald-100 text-emerald-800" : "bg-gray-100 text-gray-600"}`}>
            {pet.isNeutered ? "✓ ทำหมันแล้ว" : "ยังไม่ทำหมัน"}
          </span>
        </div>

        <div>
          <h2 className="font-semibold">นิสัยและรายละเอียด</h2>
          <p className="whitespace-pre-line">{pet.description}</p>
        </div>
        {pet.healthNotes && (
          <div>
            <h2 className="font-semibold">ข้อมูลสุขภาพ</h2>
            <p className="whitespace-pre-line text-sm">{pet.healthNotes}</p>
          </div>
        )}
        <p className="text-sm text-gray-500">ผู้โพสต์: {pet.postedBy.name} {pet.postedBy.phone}</p>

        {!user ? (
          <Link to="/login" className="underline">เข้าสู่ระบบเพื่อยื่นคำขอรับเลี้ยง</Link>
        ) : user.role === "ADOPTER" && pet.approval === "APPROVED" && pet.status === "AVAILABLE" ? (
          <div className="space-y-2 rounded-xl border p-4">
            <h2 className="font-semibold">ยื่นคำขอรับเลี้ยง</h2>
            <textarea className="w-full rounded border p-2" rows={3} placeholder="เหตุผล (อย่างน้อย 10 ตัวอักษร)"
              value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
            <select className="w-full rounded border p-2" value={form.housingType}
              onChange={(e) => setForm({ ...form, housingType: e.target.value })}>
              <option>บ้านเดี่ยว</option><option>ทาวน์เฮาส์</option><option>คอนโด/อพาร์ตเมนต์</option>
            </select>
            <label className="flex gap-2"><input type="checkbox" checked={form.hasExperience}
              onChange={(e) => setForm({ ...form, hasExperience: e.target.checked })} /> เคยเลี้ยงสัตว์มาก่อน</label>
            <button className="rounded bg-emerald-600 px-4 py-2 text-white" disabled={apply.isPending} onClick={() => apply.mutate()}>
              ส่งคำขอ
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}