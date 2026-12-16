/*
  MAISON | i18n.js

  - تهيئة نظام الترجمة باستخدام i18next.
  - ربط ملفات الترجمة بمكونات React.
*/

import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import ar from "./locales/ar.json";
import en from "./locales/en.json";
import { useLanguageStore } from "./store/languageStore.js";
i18n.use(initReactI18next).init({
  resources: { ar: { translation: ar }, en: { translation: en } },
  lng: useLanguageStore.getState().language,
  fallbackLng: "en",
  keySeparator: false,
  interpolation: { escapeValue: false },
});
useLanguageStore.subscribe((state, prev) => {
  if (state.language !== prev.language) i18n.changeLanguage(state.language);
});
export default i18n;