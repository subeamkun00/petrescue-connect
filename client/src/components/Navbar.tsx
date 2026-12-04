import { Link, NavLink } from "react-router-dom";
import { useAuth } from "../store/auth";
import { useUI } from "../store/ui";
import Avatar from "./Avatar";

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `btn btn-ghost btn-sm rounded-full ${isActive ? "btn-active font-semibold" : "font-medium text-base-content/70"}`;

export default function Navbar() {
  const { user, logout } = useAuth();
  const theme = useUI((s) => s.theme);
  const toggleTheme = useUI((s) => s.toggleTheme);
  return (
    <nav className="navbar sticky top-0 z-20 flex-wrap gap-x-2 gap-y-1 border-b bg-base-200/90 px-4 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-2 gap-y-1">
        <Link to="/" className="mr-4 font-display text-xl">🐾 PetRescue</Link>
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
        <button type="button" onClick={toggleTheme} className="btn btn-ghost btn-circle btn-sm"
          aria-label={theme === "light" ? "สลับเป็นธีมมืด" : "สลับเป็นธีมสว่าง"}
          title={theme === "light" ? "ธีมมืด" : "ธีมสว่าง"}>
          {theme === "light" ? "🌙" : "☀️"}
        </button>
        {user ? (
          <div className="flex items-center gap-2">
            <Link to="/profile" className="btn btn-ghost btn-sm rounded-full">
              <Avatar name={user.name} url={user.avatarUrl} size={28} />
              <span className="hidden sm:inline">{user.name}</span>
            </Link>
            <button onClick={logout} className="btn btn-outline btn-sm rounded-full">ออกจากระบบ</button>
          </div>
        ) : (
          <Link to="/login" className="btn btn-neutral btn-sm rounded-full">เข้าสู่ระบบ</Link>
        )}
      </div>
    </nav>
  );
}
