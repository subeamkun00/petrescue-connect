import { create } from "zustand";

type User = { id: number; name: string; role: "ADMIN" | "SHELTER" | "ADOPTER"; avatarUrl?: string | null };
type AuthState = {
  user: User | null;
  login: (token: string, user: User) => void;
  setUser: (patch: Partial<User>) => void;   // ใช้อัปเดตชื่อ/รูปหลังแก้โปรไฟล์
  logout: () => void;
};

export const useAuth = create<AuthState>((set, get) => ({
  user: JSON.parse(localStorage.getItem("user") || "null"),
  login: (token, user) => {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
    set({ user });
  },
  setUser: (patch) => {
    const cur = get().user;
    if (!cur) return;
    const user = { ...cur, ...patch };
    localStorage.setItem("user", JSON.stringify(user));
    set({ user });
  },
  logout: () => { localStorage.clear(); set({ user: null }); },
}));