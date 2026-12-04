// รูปโปรไฟล์ ถ้าไม่มีรูปจะแสดงตัวอักษรแรกของชื่อแทน (DaisyUI avatar)
export default function Avatar({ name, url, size = 32 }: { name: string; url?: string | null; size?: number }) {
  const style = { width: size, height: size };
  return url ? (
    <div className="avatar shrink-0">
      <div style={style} className="rounded-full">
        <img src={url} alt={name} />
      </div>
    </div>
  ) : (
    <div className="avatar avatar-placeholder shrink-0">
      <div style={{ ...style, fontSize: size * 0.45 }} className="rounded-full bg-primary font-medium text-primary-content">
        <span>{name.trim().charAt(0).toUpperCase() || "?"}</span>
      </div>
    </div>
  );
}
