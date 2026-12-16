/*
  MAISON | ProductRoute.jsx

  - قراءة معرف المنتج من رابط الصفحة.
  - إعادة تهيئة مكون التفاصيل عند تغيير المنتج.
*/

import { useParams } from "react-router-dom";
import ProductDetails from "../../pages/ProductDetails.jsx";

// عرض تفاصيل المنتج حسب المعرّف الموجود في الرابط
export default function ProductRoute() {
  const { id } = useParams();

  // إعادة تهيئة صفحة التفاصيل عند الانتقال لمنتج آخر
  return <ProductDetails key={id} />;
}