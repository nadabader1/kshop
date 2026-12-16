/*
  MAISON | Checkout.jsx

  - إدارة خطوات إتمام عملية الشراء.
  - عرض بيانات الطلب والمنتجات والمبالغ.
  - التعامل مع اختيار طريقة الدفع.
  - تجهيز البيانات اللازمة لإرسال الطلب.
*/

import UnitPrice from "../assets/components/Products/UnitPrice.jsx";
import { cartTotals, lineTotal } from "../assets/components/hooks/pricing.js";
import { useState } from "react";

import {
  Link,
  Navigate,
  useLocation,
  useNavigate,
} from "react-router-dom";

import useCart from "../assets/components/hooks/useCart.jsx";

import useCheckout, {
  cashEnabled,
} from "../assets/components/hooks/useCheckout.jsx";

import EmptyCart from "../assets/pages/Cart/EmptyCart.jsx";

import {
  cartRows,
  money,
  picture,
  useResource,
  useText,
} from "../assets/components/hooks/catalogApi.js";

import {
  Notice,
  Status,
} from "../layouts/MainLayout.jsx";

import "./checkout.css";

// ========================================
// ملخص الطلب
// ========================================

function Summary({ rows, totals, fee }) {
  const { subTotal, totalDiscount, total } = totals;
  const t = useText();

  const count = rows.reduce(
    (sum, item) => sum + item.count,
    0
  );

  return (
    <aside className="co-summary">
      <div className="heading">
        <h2>
          {t("In your bag", "في السلة")} ({count})
        </h2>

        <Link to="/cart">
          {t("Edit", "تعديل")}
        </Link>
      </div>

      {rows.map((item) => (
        <div
          className="co-item"
          key={item.cartId}
        >
          <div className="co-photo">
            {item.image && (
              <img
                src={picture(item.image)}
                alt=""
              />
            )}

            <b>{item.count}</b>
          </div>

          <div>
            <Link to={"/products/" + item.id}>
              {item.name}
            </Link>

            <small>
              <UnitPrice product={item} /> × {item.count}
            </small>
          </div>

          <strong>
            {money(lineTotal(item.price, item.count))}
          </strong>
        </div>
      ))}

      <div className="heading">
        <span>
          {t("Before discount", "المجموع قبل الخصم")}
        </span>
        <bdi>{money(subTotal)}</bdi>
      </div>

      <div className="heading">
        <span>{t("You saved", "وفّرت")}</span>
        <bdi>
          {money(totalDiscount)}
        </bdi>
      </div>

      <div className="heading">
        <span>
          {t("Shipping estimate", "الشحن التقديري")}
        </span>

        <bdi>{money(fee)}</bdi>
      </div>

      <div className="heading">
        <span>{t("Tax", "الضريبة")}</span>

        <bdi>
          {t("Not provided", "غير محددة")}
        </bdi>
      </div>

      <div className="heading">
        <strong>
          {t("Cart total", "مجموع السلة")}
        </strong>

        <strong className="co-total">
          {money(total)}
        </strong>
      </div>

      <p className="co-note">
        {t(
          "Estimate with delivery",
          "التقدير مع التوصيل"
        )}{" "}
        · {money(total + fee)}
      </p>
    </aside>
  );
}

// ========================================
// صفحة إتمام الطلب
// ========================================

export function Checkout({ payment = false }) {
  const t = useText();

  const cart = useCart();

  const profile = useResource(
    "profile",
    "Profile",
    true
  );

  const order = useCheckout();

  const navigate = useNavigate();

  const address = useLocation().state?.address;

  const [step, setStep] = useState(0);

  const [delivery, setDelivery] = useState(
    address?.shipping || "standard"
  );

  const [method, setMethod] = useState("visa");

  const [error, setError] = useState("");

  // ========================================
  // معلومات المستخدم
  // ========================================

  const info =
    profile.data?.user ??
    profile.data?.userInfo ??
    profile.data ??
    {};

  const initial = address ?? {
    email: info.email,
    first: info.firstName,
    last: info.lastName,
    phone: info.phoneNumber,
  };

  // ========================================
  // خيارات الشحن التقديرية
  // ========================================

  const options = [
    [
      "standard",
      t("Standard shipping", "الشحن العادي"),
      0,
      t("5–7 business days", "٥–٧ أيام عمل"),
    ],

    [
      "express",
      t("Express shipping", "الشحن السريع"),
      12,
      t("2–3 business days", "٢–٣ أيام عمل"),
    ],

    [
      "next",
      t(
        "Next day delivery",
        "التوصيل في اليوم التالي"
      ),
      25,
      t("1 business day", "يوم عمل واحد"),
    ],
  ];

  const shipping =
    options.find(
      (option) => option[0] === delivery
    ) ?? options[0];

  // ========================================
  // حقول عنوان الشحن
  // ========================================

  const fields = [
    [
      "first",
      t("First name", "الاسم الأول"),
      "given-name",
    ],

    [
      "last",
      t("Last name", "العائلة"),
      "family-name",
    ],

    [
      "address",
      t("Address", "العنوان"),
      "address-line1",
    ],

    [
      "apartment",
      t(
        "Apartment (optional)",
        "الشقة (اختياري)"
      ),
      "address-line2",
    ],

    [
      "city",
      t("City", "المدينة"),
      "address-level2",
    ],

    [
      "state",
      t(
        "District (optional)",
        "المحافظة (اختياري)"
      ),
      "address-level1",
    ],

    [
      "zip",
      t(
        "Postal code (optional)",
        "الرمز البريدي (اختياري)"
      ),
      "postal-code",
    ],

    [
      "country",
      t("Country", "الدولة"),
      "country-name",
    ],

    [
      "phone",
      t("Phone number", "رقم الهاتف"),
      "tel",
    ],
  ];

  const optional = [
    "apartment",
    "state",
    "zip",
  ];

  // ========================================
  // بيانات السلة
  // ========================================

  const rows = cartRows(cart.data);

  // مجاميع السلة من الباك إند والشحن تقدير منفصل
  const totals = cartTotals(cart.data, rows);
  const { total } = totals;

  const cash = method === "cash";

  // ========================================
  // التحقق من معلومات النموذج
  // ========================================

  function submit(event) {
    event.preventDefault();

    const values = Object.fromEntries(
      Array.from(
        new FormData(event.currentTarget),
        ([key, value]) => [
          key,
          value.trim(),
        ]
      )
    );

    const missingFields = fields.some(
      ([key]) =>
        !optional.includes(key) &&
        !values[key]
    );

    if (missingFields) {
      setError(
        t(
          "Complete the required fields.",
          "أكملي الحقول المطلوبة."
        )
      );

      return;
    }

    const phone = values.phone.replace(
      /[ ()-]/g,
      ""
    );

    if (!/^\+?[0-9٠-٩۰-۹]{7,15}$/.test(phone)) {
      setError(
        t(
          "Enter a valid phone number.",
          "أدخلي رقم هاتف صحيح."
        )
      );

      return;
    }

    navigate("/payment", {
      state: {
        address: values,
      },
    });
  }

  // ========================================
  // مراجعة حالة الطلب السابق
  // ========================================

  if (order.review) {
    return (
      <main className="wrap page">
        <h2>
          {t(
            "Check order status",
            "تحققي من حالة الطلب"
          )}
        </h2>

        <p>
          {t(
            "Check your orders before trying again.",
            "راجعي طلباتك قبل إعادة المحاولة."
          )}
        </p>

        <Link to="/account/orders">
          {t("My orders", "طلباتي")}
        </Link>

        <button
          className="outline"
          disabled={order.busy}
          onClick={order.reset}
        >
          {t(
            "Start another checkout after checking",
            "بدء عملية جديدة بعد التحقق"
          )}
        </button>
      </main>
    );
  }

  // ========================================
  // التحقق من حالة الصفحة والسلة
  // ========================================

  if (payment && !address?.email) {
    return (
      <Navigate
        to="/checkout"
        replace
      />
    );
  }

  if (!cart.isSuccess) {
    return <Status query={cart} />;
  }

  if (!rows.length) {
    return <EmptyCart />;
  }

  if (!payment && profile.isLoading) {
    return <Status query={profile} />;
  }

  // ========================================
  // واجهة المستخدم
  // ========================================

  return (
    <div className="co-page">
      <div className="co-bar">
        <div className="wrap">
          <Link to="/">MAISON</Link>

          {" / "}

          {t("Checkout", "إتمام الطلب")}
        </div>
      </div>

      <div className="wrap page co-grid">
        <div>
          {/* خطوات إتمام الطلب */}

          <ol className="co-steps">
            {[
              t("Contact", "التواصل"),
              t("Shipping", "الشحن"),
              t("Payment", "الدفع"),
            ].map((label, index) => (
              <li
                key={label}
                aria-current={
                  (payment ? 2 : step) === index
                    ? "step"
                    : undefined
                }
              >
                <b>{index + 1}</b>

                {label}
              </li>
            ))}
          </ol>

          <p className="co-note">
            {t(
              "Address and shipping are previews. Only the payment method is sent. Confirm delivery with the store.",
              "العنوان والشحن للمعاينة. يُرسل خيار الدفع فقط. تأكدي من تفاصيل التوصيل مع المتجر."
            )}
          </p>

          {!payment ? (
            <form
              onSubmit={submit}
              onChange={() => setError("")}
            >
              {/* معلومات التواصل */}

              <section
                onFocus={() => setStep(0)}
              >
                <h2>
                  {t(
                    "Contact information",
                    "معلومات التواصل"
                  )}
                </h2>

                <label>
                  {t(
                    "Email address",
                    "البريد الإلكتروني"
                  )}

                  <input
                    name="email"
                    type="email"
                    autoComplete="email"
                    dir="ltr"
                    required
                    defaultValue={
                      initial.email || ""
                    }
                  />
                </label>
              </section>

              {/* معلومات عنوان الشحن */}

              <section
                onFocus={() => setStep(1)}
              >
                <h2>
                  {t(
                    "Shipping address",
                    "عنوان التوصيل"
                  )}
                </h2>

                <div className="co-fields">
                  {fields.map(
                    ([key, label, complete]) => (
                      <label
                        key={key}
                        className={
                          [
                            "address",
                            "apartment",
                            "phone",
                          ].includes(key)
                            ? "co-wide"
                            : ""
                        }
                      >
                        {label}

                        <input
                          name={key}
                          type={
                            key === "phone"
                              ? "tel"
                              : "text"
                          }
                          autoComplete={complete}
                          required={
                            !optional.includes(key)
                          }
                          defaultValue={
                            initial[key] || ""
                          }
                        />
                      </label>
                    )
                  )}
                </div>

                {/* اختيار طريقة الشحن */}

                <h2>
                  {t(
                    "Shipping method",
                    "طريقة الشحن"
                  )}
                </h2>

                {options.map(
                  ([id, label, fee, days]) => (
                    <label
                      className="co-radio"
                      key={id}
                    >
                      <input
                        type="radio"
                        name="shipping"
                        value={id}
                        checked={delivery === id}
                        onChange={() =>
                          setDelivery(id)
                        }
                      />

                      <span>
                        {label}

                        <small>{days}</small>
                      </span>

                      <bdi>{money(fee)}</bdi>
                    </label>
                  )
                )}
              </section>

              {/* رسائل الخطأ */}

              {error && (
                <p role="alert">
                  {error}
                </p>
              )}

              {/* أزرار التنقل */}

              <div className="co-actions">
                <Link to="/cart">
                  {t(
                    "Back to cart",
                    "العودة للسلة"
                  )}
                </Link>

                <button
                  className="primary"
                  type="submit"
                >
                  {t(
                    "Continue to payment",
                    "متابعة الدفع"
                  )}
                </button>
              </div>
            </form>
          ) : (
            <section className="co-review">
              {/* مراجعة عنوان الشحن */}

              <h2>
                {t(
                  "Shipping address",
                  "عنوان التوصيل"
                )}
              </h2>

              <p>
                {address.first} {address.last}

                <br />

                {[
                  address.address,
                  address.apartment,
                  address.city,
                  address.state,
                  address.zip,
                  address.country,
                ]
                  .filter(Boolean)
                  .join(", ")}

                <br />

                <bdi>{address.email}</bdi>

                <br />

                <bdi>{address.phone}</bdi>
              </p>

              <p>{shipping[1]}</p>

              {/* اختيار طريقة الدفع */}

              <h2>
                {t(
                  "Payment method",
                  "طريقة الدفع"
                )}
              </h2>

              {/* الدفع باستخدام Visa */}

              <label className="co-radio">
                <input
                  type="radio"
                  name="payment"
                  checked={!cash}
                  disabled={order.busy}
                  onChange={() =>
                    setMethod("visa")
                  }
                />

                <strong className="visa-mark">
                  VISA
                </strong>
              </label>

              {/* الدفع عند الاستلام */}

              <label className="co-radio">
                <input
                  type="radio"
                  name="payment"
                  checked={cash}
                  disabled={order.busy}
                  onChange={() =>
                    setMethod("cash")
                  }
                />

                {t(
                  "Cash on delivery",
                  "الدفع عند الاستلام"
                )}
              </label>

              {/* شرح طريقة الدفع */}

              <p role="status">
                {!cash
                  ? t(
                      "Enter card details on the payment provider’s page.",
                      "أدخلي بيانات البطاقة في صفحة مزود الدفع."
                    )
                  : cashEnabled
                    ? t(
                        "Pay when your order arrives.",
                        "الدفع عند وصول الطلب."
                      )
                    : t(
                        "Cash on delivery is currently unavailable.",
                        "الدفع عند الاستلام غير متاح حاليًا."
                      )}
              </p>

              {/* أخطاء الباك إند */}

              <Notice error={order.error} />

              {/* أزرار الدفع */}

              <div className="co-actions">
                <button
                  type="button"
                  disabled={order.busy}
                  onClick={() =>
                    navigate("/checkout", {
                      replace: true,
                      state: { address },
                    })
                  }
                >
                  {t(
                    "Edit address",
                    "تعديل العنوان"
                  )}
                </button>

                <button
                  className="primary"
                  type="button"
                  disabled={
                    order.busy ||
                    (cash && !cashEnabled) ||
                    !Number.isFinite(total) ||
                    total <= 0
                  }
                  onClick={() =>
                    order.start(method)
                  }
                >
                  {order.busy
                    ? t(
                        "Loading…",
                        "جارٍ الإرسال…"
                      )
                    : cash
                      ? t(
                          "Place order",
                          "تأكيد الطلب"
                        )
                      : t(
                          "Continue to Visa",
                          "المتابعة إلى فيزا"
                        )}
                </button>
              </div>
            </section>
          )}
        </div>

        {/* ملخص الطلب */}

        <Summary
          rows={rows}
          totals={totals}
          fee={shipping[2]}
        />
      </div>
    </div>
  );
}

export default Checkout;