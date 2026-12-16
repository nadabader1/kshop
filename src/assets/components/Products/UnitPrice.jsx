/*
  MAISON | UnitPrice.jsx

  - مكون مشترك لعرض سعر القطعة الواحدة.
  - عرض السعر النهائي والسعر الأصلي عند وجود خصم.
  - إظهار نسبة الخصم بطريقة موحدة.
*/


import {
  money,
  useText,
} from "../hooks/catalogApi.js";

import {
  productPricing,
} from "../hooks/pricing.js";

// عرض السعر الحالي والسعر القديم ونسبة الخصم
export default function UnitPrice({
  product,
  format = money,
}) {
  const t = useText();

  const {
    price,
    oldPrice,
    hasDiscount,
    discount,
  } = productPricing(product);

  if (price == null) {
    return (
      <span>
        {t("Price unavailable", "السعر غير متوفر")}
      </span>
    );
  }

  return (
    <span className="inline-flex flex-wrap items-baseline gap-1">

      {/* السعر النهائي بعد الخصم */}

      <bdi>{format(price)}</bdi>

      {/* عرض السعر القديم ونسبة الخصم */}

      {hasDiscount && (
        <>
          <del>
            <bdi>{format(oldPrice)}</bdi>
          </del>

          <bdi
            dir="ltr"
            style={{
              color: "var(--active)",
              fontWeight: 600,
            }}
          >
            −{discount}%
          </bdi>
        </>
      )}
    </span>
  );
}
