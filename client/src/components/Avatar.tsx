// รูปโปรไฟล์ ถ้าไม่มีรูปจะแสดงตัวอักษรแรกของชื่อแทน
export default function Avatar({ name, url, size = 32 }: { name: string; url?: string | null; size?: number }) {
  const style = { width: size, height: size, fontSize: size * 0.45 };
  return url ? (
    <img src={url} alt={name} style={style} className="shrink-0 rounded-full object-cover" />
  ) : (
    <span style={style} className="inline-flex shrink-0 items-center justify-center rounded-full bg-leaf font-medium text-white">
      {name.trim().charAt(0).toUpperCase() || "?"}
    </span>
  );
}
