/*
  MAISON | CartSummary.jsx

  - عرض ملخص الحسابات المالية للسلة.
  - subTotal يمثل المبلغ قبل الخصم.
  - totalDiscount يمثل قيمة التوفير.
  - cartTotal يمثل إجمالي السلة بعد الخصم.
*/

import { cartTotals } from "../hooks/pricing.js";
import { Link } from "react-router-dom";

import {
  money,
  useText,
} from "../hooks/catalogApi.js";

export default function CartSummary({
  data,
  rows,
  busy = false,
}) {
  const t = useText();

  // استخدام نفس المجاميع في السلة والدفع
  const {
    subTotal,
    totalDiscount,
    total,
  } = cartTotals(data, rows);

  // استخدام الضريبة فقط عند توفرها من السيرفر
  const tax = data?.tax ?? null;

  // منع الانتقال للدفع عند وجود مبلغ غير صالح
  const canCheckout =
    !busy &&
    rows.length > 0 &&
    Number.isFinite(total) &&
    total >= 0;

  return (
    <aside className="maison-cart-summary">

      <div className="summary-title">
        <h2>{t("Order summary", "ملخص الطلب")}</h2>
        <small>USD</small>
      </div>

      <div className="summary-details">

        <div className="summary-row">
          <span>
            {t("Before discount", "المجموع قبل الخصم")}
          </span>

          <strong>{money(subTotal)}</strong>
        </div>

        {/* المبلغ الذي وفره الزبون */}

        <div className="summary-row">
          <span>{t("You saved", "وفّرت")}</span>

          <strong>
            <bdi>{money(totalDiscount)}</bdi>
          </strong>
        </div>

        <div className="summary-row">
          <span>
            {t("Shipping", "الشحن")}
          </span>

          <span>
            {t("At checkout", "عند إتمام الطلب")}
          </span>
        </div>

        <div className="summary-row">
          <span>
            {t("Estimated sales tax", "الضريبة التقديرية")}
          </span>

          <strong>
            {tax != null
              ? money(Number(tax))
              : t("Not provided", "غير محددة")}
          </strong>
        </div>
      </div>

      {/* الكوبونات تحتاج API مخصصاً */}
      <div className="cart-promo">
        <label htmlFor="promo-code">
          {t(
            "GIFT CARD OR PROMO CODE",
            "بطاقة هدية أو رمز خصم"
          )}
        </label>

        <div className="promo-fields">
          <input
            id="promo-code"
            type="text"
            disabled
            placeholder={t(
              "ENTER PROMO CODE",
              "أدخلي رمز الخصم"
            )}
          />

          <button type="button" disabled>
            {t("Apply", "تطبيق")}
          </button>
        </div>

        <small>
          {t(
            "Promo codes are currently unavailable.",
            "رموز الخصم غير متوفرة حاليًا."
          )}
        </small>
      </div>

      {/* الإجمالي النهائي للسلة */}
      <div className="summary-total" aria-live="polite">
        <div>
          <h3>{t("Total", "الإجمالي")}</h3>

          <small>
            {t(
              "Current cart total",
              "إجمالي السلة الحالي"
            )}
          </small>
        </div>

        <strong>{money(total)}</strong>
      </div>

      {/* الانتقال إلى الدفع */}
      {canCheckout ? (
        <Link
          to="/checkout"
          className="cart-checkout-btn"
        >
          {t("Proceed to Checkout", "متابعة إتمام الطلب")}

          <span aria-hidden="true">→</span>
        </Link>
      ) : (
        <button
          type="button"
          className="cart-checkout-btn"
          disabled
        >
          {t("Proceed to Checkout", "متابعة إتمام الطلب")}
        </button>
      )}

      <p className="cart-secure-text">
        {t(
          "Review your order before payment",
          "راجعي طلبك قبل الدفع"
        )}
      </p>

      {/* وسيلة الدفع الموثقة */}
      <div className="cart-payment-methods">
        <span>VISA</span>
      </div>
    </aside>
  );
}