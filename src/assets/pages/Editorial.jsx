/*
  MAISON | Editorial.jsx

  - عرض المحتوى الخاص بالمجموعات.
  - اختيار البيانات المناسبة حسب رابط الصفحة.
*/

import { Link, useParams } from "react-router-dom";
import { useText } from "../components/hooks/catalogApi.js";

const collections = {
  clothing: [
    "blazer",
    "Clothing",
    "الملابس",
    "Structured linen and easy tailoring",
    "كتان وقصّات مريحة",
  ],
  accessories: [
    "accessories",
    "Accessories",
    "الإكسسوارات",
    "Finishing touches in soft neutrals",
    "لمسات نهائية بألوان هادئة",
  ],
  shoes: [
    "mule",
    "Shoes",
    "الأحذية",
    "Sculpted shapes for everyday wear",
    "قصّات منحوتة للاستخدام اليومي",
  ],
  bags: [
    "tote",
    "Bags",
    "الحقائب",
    "The woven leather edit",
    "مختارات من الجلد المنسوج",
  ],
};
export default function Editorial({ page }) {
  const t = useText(),
    { slug } = useParams(),
    c = collections[slug];
  if (page === "collections" && c)
    return (
      <article className="wrap hero">
        <div>
          <small className="eyebrow">MAISON ATELIER</small>
          <h1>{t(c[1], c[2])}</h1>
          <p>{t(c[3], c[4])}</p>
          <Link to="/shop" className="primary">
            {t("Browse available products")}
          </Link>
        </div>
        <figure>
          <img src={"/maison/" + c[0] + ".jpg"} alt={t(c[1], c[2])} />
        </figure>
      </article>
    );
  if (page === "about")
    return (
      <article className="wrap hero">
        <div>
          <small className="eyebrow">MAISON ATELIER</small>
          <h1>{t("Our story")}</h1>
          <p>
            {t(
              "MAISON explores natural fibers, quiet colors and pieces designed for everyday life. Discover the seasonal edit and the course store’s current selection.",
            )}
          </p>
          <Link to="/#collections" className="primary">
            {t("Explore collections")}
          </Link>
        </div>
        <figure>
          <img src="/maison/atelier.jpg" alt="MAISON" />
        </figure>
      </article>
    );
  if (page === "contact")
    return (
      <div className="wrap page receipt">
        <h1>{t("Customer care")}</h1>
        <details open>
          <summary>{t("Account access")}</summary>
          <Link to="/forgot-password">
            {t("Request a password reset code")}
          </Link>
        </details>
        <details>
          <summary>{t("Order information")}</summary>
          <Link to="/account/orders">{t("View my orders")}</Link>
        </details>
      </div>
    );
  return (
    <div className="wrap page">
      <h1>404</h1>
      <Link to="/">{t("Return home")}</Link>
    </div>
  );
}