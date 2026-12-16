/*
  MAISON | translate.js

  - توفير وظائف مساعدة للبحث عن الترجمات.
*/

import en from "../locales/en.json";
import ar from "../locales/ar.json";

const dictionaries = { en, ar };

// نربط النص الإنجليزي بمفتاحه حتى تستمر الصفحات القديمة بالعمل.
const englishKeys = new Map();

function indexEnglish(obj, path = []) {
  for (const [key, value] of Object.entries(obj)) {
    const next = [...path, key];

    if (typeof value === "string") {
      if (!englishKeys.has(value)) {
        englishKeys.set(value, next);
      }
    } else if (value && typeof value === "object") {
      indexEnglish(value, next);
    }
  }
}

indexEnglish(en);

function readPath(dictionary, path) {
  return path.reduce((value, key) => value?.[key], dictionary);
}

export function translate(language, keyOrEnglish, arabicFallback) {
  const dictionary = dictionaries[language] || en;

  // يدعم المفتاح الجديد مثل home.heroTitle.
  const direct = readPath(dictionary, keyOrEnglish.split("."));
  if (typeof direct === "string") return direct;

  // يدعم النصوص القديمة مثل t("Add to cart", "إضافة إلى السلة").
  const knownPath = englishKeys.get(keyOrEnglish);
  if (knownPath) {
    const translated = readPath(dictionary, knownPath);
    if (typeof translated === "string") return translated;
  }

  return language === "ar"
    ? arabicFallback ?? keyOrEnglish
    : keyOrEnglish;
}