/*
  MAISON | CategoryItem.jsx

  - مكون مسؤول عن عرض تصنيف واحد.
  - عرض بيانات التصنيف وتوفير رابط الانتقال إليه.
*/

import { Link } from "react-router-dom";
import { useList, useText } from "../hooks/catalogApi.js";

export default function CategoryItem({ image, title, categoryId, loading }) {
  const t = useText();
  const linked = categoryId != null;
  const to = linked
    ? "/categories/" + encodeURIComponent(categoryId) + "/products"
    : "/collections/" + image;
  return (
    <Link className="category" to={to}>
      <img loading="lazy" src={"/maison/" + image + ".jpg"} alt="" />
      <span>
        {title}
        <b aria-hidden="true">↗</b>
      </span>
      <small>
        {linked ? (
          <Count id={categoryId} />
        ) : (
          t(loading ? "Loading…" : "Explore Collections")
        )}
      </small>
    </Link>
  );
}

// نستخدم نفس استعلام صفحة التصنيف ليطابق العدد المنتجات المعروضة.
function Count({ id }) {
  const t = useText();
  const query = useList("Products/category/" + encodeURIComponent(id));
  if (query.isPending) return t("Loading…");
  if (query.isError) return t("Browse available products");
  return t("Products") + " · " + query.data.length;
}
