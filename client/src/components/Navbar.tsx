import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../store/auth";
import Avatar from "./Avatar";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `border-b-2 py-1 text-sm font-medium transition-colors ${
    isActive ? "border-marigold text-ink" : "border-transparent text-ink/60 hover:text-ink"
  }`;

export default function Navbar() {
  const { user, logout } = useAuth();
  return (
    <nav className="sticky top-0 z-20 border-b bg-paper/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3">
        <Link to="/" className="font-display text-xl">🐾 PetRescue</Link>
        <NavLink to="/pets" className={linkClass}>สัตว์ทั้งหมด</NavLink>
        {user?.role === "ADOPTER" && <>
          <NavLink to="/favorites" className={linkClass}>ที่ถูกใจ</NavLink>
          <NavLink to="/my-applications" className={linkClass}>คำขอของฉัน</NavLink>
        </>}
        {user?.role === "SHELTER" && <NavLink to="/shelter" className={linkClass}>จัดการสัตว์</NavLink>}
        {user?.role === "ADMIN" && <>
          <NavLink to="/admin" end className={linkClass}>แดชบอร์ด</NavLink>
          <NavLink to="/admin/pets" className={linkClass}>อนุมัติสัตว์</NavLink>
          <NavLink to="/admin/users" className={linkClass}>ผู้ใช้</NavLink>
        </>}
        <span className="ml-auto" />
        {user ? (
          <div className="flex items-center gap-3">
            <Link to="/profile" className="flex items-center gap-2 text-sm font-medium hover:underline">
              <Avatar name={user.name} url={user.avatarUrl} size={32} />
              <span className="hidden sm:inline">{user.name}</span>
            </Link>
            <button onClick={logout} className="rounded-full border px-4 py-1.5 text-sm transition-colors hover:bg-white">
              ออกจากระบบ
            </button>
          </div>
        ) : (
          <Link to="/login" className="rounded-full bg-ink px-5 py-1.5 text-sm font-medium text-paper transition-colors hover:bg-leaf">
            เข้าสู่ระบบ
          </Link>
        )}
      </div>
    </nav>
  );
}