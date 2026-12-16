/*
  MAISON | themeStore.js

  - إدارة الوضع الليلي والنهاري باستخدام Zustand.
  - حفظ اختيار المستخدم في localStorage.
  - استعادة المظهر عند فتح الموقع مجددا.
*/

import { create } from "zustand";

export const useThemeStore = create((set, get) => ({
  mode: localStorage.getItem("mode") === "dark" ? "dark" : "light",
  toggleMode() {
    const mode = get().mode === "light" ? "dark" : "light";
    localStorage.setItem("mode", mode);
    set({ mode });
  },
}));