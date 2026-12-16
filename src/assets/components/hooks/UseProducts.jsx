/*
  MAISON | UseProducts.jsx

  - هوك مخصص لقراءة قائمة المنتجات.
  - تمرير مسار المنتجات إلى أداة جلب القوائم المشتركة.
*/

import { useList } from "./catalogApi.js";
export function useProducts(path = "Products") {
  return useList(path);
}