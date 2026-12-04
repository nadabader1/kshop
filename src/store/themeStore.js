import { create } from "zustand";

export const useThemeStore = create((set, get) => ({
  mode: localStorage.getItem("mode") === "dark" ? "dark" : "light",
  toggleMode() {
    const mode = get().mode === "light" ? "dark" : "light";
    localStorage.setItem("mode", mode);
    set({ mode });
  },
}));