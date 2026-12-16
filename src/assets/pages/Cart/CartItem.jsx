/*
  MAISON | CartItem.jsx

  - عرض منتج واحد داخل سلة التسوق.
  - إظهار الصورة والاسم والسعر والخصم.
  - توفير أزرار زيادة الكمية وتقليلها والحذف.
  - عرض مجموع سعر المنتج حسب الكمية.
*/

import UnitPrice from "../../components/Products/UnitPrice.jsx";
import { lineTotal } from "../../components/hooks/pricing.js";
import { Link } from "react-router-dom";

import {
  money,
  picture,
  useText,
} from "../../components/hooks/catalogApi.js";

export default function CartItem({
  row,
  busy,
  onUpdate,
  onRemove,
}) {
  const t = useText();

  // حساب السعر الإجمالي للمنتج
  // حساب مجموع القطع بالسعر النهائي
  const itemTotal = lineTotal(
    row.price,
    row.count
  );

  const productLink =
    `/products/${encodeURIComponent(row.id)}`;

  return (
    <article className="maison-cart-item">

      {/* صورة المنتج */}
      <Link
        to={productLink}
        className="cart-item-image"
      >
        {row.image ? (
          <img
            src={picture(row.image)}
            alt={row.name}
            loading="lazy"
          />
        ) : (
          <span>MAISON</span>
        )}
      </Link>

      {/* معلومات المنتج */}
      <div className="cart-item-info">
        <Link to={productLink}>
          <h3>{row.name}</h3>
        </Link>

        {row.size && (
          <p>
            {t("Size", "المقاس")} {row.size}
          </p>
        )}

        {row.color && (
          <p>
            {t("Color", "اللون")} {row.color}
          </p>
        )}

        <p>
          <UnitPrice product={row} /> / {t("unit", "القطعة")}
        </p>
      </div>

      {/* التحكم بالكمية */}
      <div className="cart-quantity">

        <button
          type="button"
          disabled={busy || row.count <= 1}
          onClick={() => onUpdate(row, row.count - 1)}
          aria-label={`${t("Decrease quantity", "تقليل الكمية")} ${row.name}`}
        >
          −
        </button>

        <span aria-live="polite">
          {row.count}
        </span>

        <button
          type="button"
          disabled={busy}
          onClick={() => onUpdate(row, row.count + 1)}
          aria-label={`${t("Increase quantity", "زيادة الكمية")} ${row.name}`}
        >
          +
        </button>
      </div>

      {/* السعر والحذف */}
      <div className="cart-item-total">
        <strong>{money(itemTotal)}</strong>

        <button
          type="button"
          disabled={busy}
          onClick={() => onRemove(row)}
        >
          {t("Remove", "حذف")}
        </button>
      </div>
    </article>
  );
}