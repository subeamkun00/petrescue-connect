import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";
import { queryClient } from "../lib/queryClient";

export type Role = "ADMIN" | "SHELTER" | "ADOPTER";
export type User = { id: number; name: string; role: Role; avatarUrl?: string | null };

type AuthState = {
  token: string | null;
  user: User | null;
  login: (token: string, user: User) => void;
  setUser: (patch: Partial<User>) => void;
  logout: () => void;
};

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      user: null,
      login: (token, user) => set({ token, user }),
      setUser: (patch) =>
        set((s) => (s.user ? { user: { ...s.user, ...patch } } : s)),
      logout: () => {
        set({ token: null, user: null });
        queryClient.clear(); // ล้าง cache ของคนก่อนหน้า
      },
    }),
    {
      name: "petrescue-auth",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ token: s.token, user: s.user }),
    }
  )
);