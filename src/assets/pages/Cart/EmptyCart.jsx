/*
  MAISON | EmptyCart.jsx

  - عرض الحالة الخاصة بالسلة الفارغة.
  - توجيه المستخدم للعودة إلى التسوق.
*/

import { Link } from "react-router-dom";
import { useText } from "../../components/hooks/catalogApi.js";

export default function EmptyCart() {
  const t = useText();
  return (
    <div className="empty">
      <h2>{t("Your cart is empty")}</h2>
      <Link className="primary" to="/shop">
        {t("Continue shopping")}
      </Link>
    </div>
  );
}