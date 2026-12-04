import { create } from "zustand";

export const useLanguageStore = create((set, get) => ({
  language: localStorage.getItem("language") === "ar" ? "ar" : "en",
  toggleLanguage() {
    const language = get().language === "en" ? "ar" : "en";
    localStorage.setItem("language", language);
    set({ language });
  },
}));