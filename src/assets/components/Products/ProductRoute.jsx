import { useParams } from "react-router-dom";
import ProductDetails from "../../pages/ProductDetails.jsx";

// عرض تفاصيل المنتج حسب المعرّف الموجود في الرابط
export default function ProductRoute() {
  const { id } = useParams();

  // إعادة تهيئة صفحة التفاصيل عند الانتقال لمنتج آخر
  return <ProductDetails key={id} />;
}