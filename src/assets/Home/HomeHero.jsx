/*
  MAISON | HomeHero.jsx

  - عرض الإعلان الرئيسي في بداية الصفحة.
  - عرض العنوان والوصف وأزرار الانتقال للتسوق.
*/

import { Link } from "react-router-dom";
import { useText } from "../components/hooks/catalogApi.js";

export default function HomeHero() {
  const t = useText();
  return (
    <section className="wrap hero home-hero">
      <div>
        <small className="eyebrow">{t("New arrival — SS 2025")}</small>
        <h1>{t("Crafted for everyday elegance")}</h1>
        <p>
          {t(
            "Thoughtfully designed essentials made from premium natural fibers. Timeless silhouettes crafted to transition effortlessly across your day.",
          )}
        </p>
        <div className="actions">
          <Link className="primary" to="/shop">
            {t("Shop Now")}
          </Link>
          <Link className="outline" to="/#collections">
            {t("Explore Collections")}
          </Link>
        </div>
      </div>
      <figure>
        <img
          fetchPriority="high"
          decoding="async"
          src="/maison/hero.jpg"
          alt={t("Ivory linen suit")}
        />
        <figcaption>● {t("Pure Belgian Linen Collection")}</figcaption>
      </figure>
    </section>
  );
}
