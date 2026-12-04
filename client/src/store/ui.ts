import { create } from "zustand";
import { persist, createJSONStorage } from "zustand/middleware";

export type Theme = "light" | "dark";
export type ViewMode = "grid" | "list";
/** ตัวกรองหน้ารายการสัตว์ เก็บเป็น key/value เดียวกับ query string (ไม่รวม page) */
export type PetFilters = Record<string, string>;

type UIState = {
  theme: Theme;
  viewMode: ViewMode;
  petFilters: PetFilters;
  setTheme: (t: Theme) => void;
  toggleTheme: () => void;
  setViewMode: (m: ViewMode) => void;
  setPetFilters: (f: PetFilters) => void;
  resetPetFilters: () => void;
};

// Client UI state ล้วน ๆ (ไม่ใช่ข้อมูลจาก server) เก็บลง LocalStorage
// ข้อมูลจาก server เช่น รายการที่ถูกใจ ยังอยู่ใน TanStack Query
export const useUI = create<UIState>()(
  persist(
    (set) => ({
      theme: "light",
      viewMode: "grid",
      petFilters: {},
      setTheme: (theme) => set({ theme }),
      toggleTheme: () => set((s) => ({ theme: s.theme === "light" ? "dark" : "light" })),
      setViewMode: (viewMode) => set({ viewMode }),
      setPetFilters: (petFilters) => set({ petFilters }),
      resetPetFilters: () => set({ petFilters: {} }),
    }),
    {
      name: "petrescue-ui",
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ theme: s.theme, viewMode: s.viewMode, petFilters: s.petFilters }),
    }
  )
);

const DAISY_THEME: Record<Theme, string> = { light: "petrescue", dark: "petrescue-dark" };

/** ตั้ง data-theme บน <html> ให้ DaisyUI เปลี่ยนชุดสี */
export function applyTheme(theme: Theme) {
  document.documentElement.setAttribute("data-theme", DAISY_THEME[theme]);
}

/** เรียกครั้งเดียวก่อน render: ใช้ธีมที่บันทึกไว้ และตามการเปลี่ยนแปลงต่อจากนั้น */
export function initTheme() {
  applyTheme(useUI.getState().theme);
  useUI.subscribe((s, prev) => {
    if (s.theme !== prev.theme) applyTheme(s.theme);
  });
}
