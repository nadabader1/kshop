/*
  MAISON | Categories.jsx

  - عرض التصنيفات المتوفرة في المتجر.
  - تنظيم التصنيفات ضمن مجموعة من البطاقات.
*/

import { Link } from "react-router-dom";
import { useCategories } from "../hooks/useCategories.jsx";
import { useText } from "../hooks/catalogApi.js";
import CategoryItem from "./CategoryItem.jsx";

// نطابق الاسم باللغتين ونأخذ المعرّف من السيرفر حتى لو تغيّرت الأرقام.
const groups = [
  ["clothing", "Clothing", ["clothing", "clothes", "ملابس", "الملابس"]],
  ["accessories", "Accessories", ["accessories", "إكسسوارات", "اكسسوارات"]],
  ["shoes", "Shoes", ["shoes", "أحذية", "احذية"]],
  ["bags", "Bags", ["bags", "حقائب", "شنط"]],
];

export default function Categories() {
  const t = useText();
  const categories = useCategories();
  return (
    <section id="collections" className="section">
      <div className="wrap">
        <small className="eyebrow">{t("Curated taxonomy")}</small>
        <div className="heading">
          <h2>{t("Shop by category")}</h2>
          <Link to="/shop">{t("All categories")}</Link>
        </div>
        <div className="grid-four">
          {groups.map(([image, label, aliases]) => {
            const match = categories.data?.find((item) =>
              aliases.includes(item.name?.trim().toLowerCase()),
            );
            return (
              <CategoryItem
                key={image}
                image={image}
                title={t(label)}
                categoryId={match?.id}
                loading={categories.isPending}
              />
            );
          })}
        </div>
        {categories.isError && (
          <button className="text-action" onClick={() => categories.refetch()}>
            {t("Retry")}
          </button>
        )}
      </div>
    </section>
  );
}
