/*
  MAISON | useCategories.jsx

  - هوك مخصص لجلب التصنيفات من السيرفر.
  - استخدام مسار Categories للحصول على البيانات.
*/

import { useList } from "./catalogApi.js";
export function useCategories() {
  return useList("Categories");
}