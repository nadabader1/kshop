/*
  MAISON | OrderResult.jsx

  - عرض نتيجة عملية الشراء.
  - عرض تفاصيل الطلب وحالته والبيانات المتوفرة.
  - تنسيق المبالغ والتواريخ ومعلومات الطلب.
*/

import UnitPrice from "../assets/components/Products/UnitPrice.jsx";
import { productPricing, lineTotal } from "../assets/components/hooks/pricing.js";
import { Link, useSearchParams } from "react-router-dom";

import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import AccessTimeIcon from "@mui/icons-material/AccessTime";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import CreditCardOutlinedIcon from "@mui/icons-material/CreditCardOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import RefreshIcon from "@mui/icons-material/Refresh";

import {
  money,
  useText,
  useResource,
} from "../assets/components/hooks/catalogApi.js";

import "./orderResult.css";

// ==========================================
// أيقونة الخطأ
// ==========================================

function ErrorIcon({ size = 45, color = "currentColor" }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M12 7v6" />
      <path d="M12 17h.01" />
    </svg>
  );
}

// ==========================================
// تنسيق التاريخ
// ==========================================

function formatDate(value) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "—";
  }

  const language =
    document.documentElement.lang.startsWith("ar")
      ? "ar"
      : "en-GB";

  return date.toLocaleDateString(language, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

// ==========================================
// تنسيق الأسعار
// ==========================================

function formatAmount(value) {
  if (
    value == null ||
    value === "" ||
    !Number.isFinite(Number(value))
  ) {
    return "—";
  }

  return money(Number(value));
}

// ==========================================
// استخراج المنتجات
// ==========================================

function getOrderItems(order) {
  const items =
    order.items ??
    order.orderItems ??
    order.products ??
    order.orderDetails ??
    [];

  return Array.isArray(items) ? items : [];
}

// ==========================================
// استخراج عنوان التوصيل
// ==========================================

function getAddress(order) {
  const address =
    order.shippingAddress ??
    order.deliveryAddress ??
    order.address;

  if (!address) return "";

  if (typeof address === "string") {
    return address;
  }

  if (typeof address === "object") {
    return [
      address.street ?? address.addressLine1,
      address.addressLine2,
      address.city,
      address.state,
      address.postalCode,
      address.country,
    ]
      .filter((value) => value != null && value !== "")
      .join(", ");
  }

  return "";
}

// ==========================================
// مراحل تجهيز الطلب
// ==========================================

function getOrderStep(status) {
  const value = String(status ?? "")
    .trim()
    .toLowerCase();

  const stages = {
    confirmed: 1,
    accepted: 1,
    preparing: 2,
    processing: 2,
    packed: 2,
    dispatched: 3,
    shipped: 3,
    delivered: 4,
    completed: 4,
  };

  return Object.hasOwn(stages, value)
    ? stages[value]
    : 0;
}

// ==========================================
// صفحة نتيجة الطلب
// ==========================================

export function Receipt() {
  const t = useText();

  const [searchParams] = useSearchParams();

  const orderId = searchParams.get("orderId");
  const orderNumber = searchParams.get("orderNumber");

  const requestedId = orderId || orderNumber;

  const profile = useResource(
    "profile",
    "Profile",
    true
  );

  const info =
    profile.data?.user ??
    profile.data?.userInfo ??
    profile.data ??
    {};

  const rawOrders =
    profile.data?.orders ??
    info.orders ??
    [];

  const orders = Array.isArray(rawOrders)
    ? rawOrders
    : [];

  // البحث عن الطلب المطلوب

  const order = requestedId
    ? orders.find((item) => {
        return [
          item.id,
          item.orderId,
          item.orderNumber,
        ].some(
          (value) =>
            value != null &&
            String(value).replace(/^#/, "") ===
              requestedId.replace(/^#/, "")
        );
      })
    : null;

  // ==========================================
  // حالة التحميل
  // ==========================================

  if (profile.isPending) {
    return (
      <main className="order-result-page">
        <div className="order-state" role="status">
          <div className="order-loader" />

          <h2>
            {t(
              "Loading order details...",
              "جاري تحميل تفاصيل الطلب..."
            )}
          </h2>

          <p>
            {t(
              "Please wait a moment.",
              "يرجى الانتظار قليلاً."
            )}
          </p>
        </div>
      </main>
    );
  }

  // ==========================================
  // فشل جلب الطلب
  // ==========================================

  if (profile.isError) {
    return (
      <main className="order-result-page">
        <div className="order-state" role="alert">
          <ErrorIcon size={60} color="#B91C1C" />

          <h2>
            {t(
              "Unable to load your order",
              "تعذر تحميل تفاصيل الطلب"
            )}
          </h2>

          <p>
            {t(
              "Please check your connection and try again.",
              "يرجى التحقق من الاتصال والمحاولة مرة أخرى."
            )}
          </p>

          <button
            type="button"
            className="order-primary-btn"
            onClick={() => profile.refetch()}
            disabled={profile.isFetching}
          >
            <RefreshIcon />

            {t("Try again", "إعادة المحاولة")}
          </button>

          <Link
            to="/account/orders"
            className="order-secondary-btn"
          >
            {t("My orders", "طلباتي")}
          </Link>
        </div>
      </main>
    );
  }

  // ==========================================
  // الطلب غير متوفر
  // ==========================================

  if (!order) {
    return (
      <main className="order-result-page">
        <div className="order-state">
          <AccessTimeIcon
            sx={{
              fontSize: 60,
              color: "#A16207",
            }}
          />

          <h2>
            {t(
              "Order details unavailable",
              "تفاصيل الطلب غير متوفرة"
            )}
          </h2>

          <p>
            {t(
              "Open your orders to check the latest payment and order status.",
              "افتح صفحة طلباتك للتحقق من حالة الطلب والدفع."
            )}
          </p>

          <Link
            to="/account/orders"
            className="order-primary-btn"
          >
            {t("View my orders", "عرض طلباتي")}
          </Link>

          <button
            type="button"
            className="order-refresh"
            onClick={() => profile.refetch()}
            disabled={profile.isFetching}
          >
            <RefreshIcon />

            {t("Refresh", "تحديث")}
          </button>
        </div>
      </main>
    );
  }

  // ==========================================
  // معلومات الطلب
  // ==========================================

  const displayOrderNumber = String(
    order.orderNumber ??
      order.orderId ??
      order.id
  ).replace(/^#/, "");

  const orderDate =
    order.orderDate ??
    order.createdAt;

  const email =
    order.email ??
    info.email ??
    "";

  const fullName =
    order.fullName ??
    info.fullName ??
    info.userName ??
    "";

  const phone =
    order.phoneNumber ??
    info.phoneNumber ??
    "";

  const items = getOrderItems(order);

  const deliveryAddress = getAddress(order);

  const deliveryDate =
    order.estimatedDelivery ??
    order.deliveryDate;

  const shippingMethod =
    order.shippingMethod ??
    order.deliveryMethod;

  // ==========================================
  // تحديد حالة الدفع
  // ==========================================

  const paymentStatus = String(
    order.paymentStatus ??
      (order.isPaid === true
        ? "paid"
        : order.isPaid === false
        ? "unpaid"
        : "")
  )
    .trim()
    .toLowerCase();

  const isPaid = paymentStatus === "paid";

  const isRefunded =
    paymentStatus === "refunded";

  const isPending =
    paymentStatus === "pending";

  const isUnpaid =
    paymentStatus === "unpaid";

  const isPaymentFailed =
    paymentStatus === "failed";

  const isPaymentCancelled = [
    "cancelled",
    "canceled",
  ].includes(paymentStatus);

  const paymentMethod =
    order.paymentMethod ??
    order.paymentType;

  // ==========================================
  // حالة تجهيز الطلب
  // ==========================================

  const orderStatus =
    order.status ??
    order.orderStatus ??
    "";

  const normalizedOrderStatus = String(orderStatus)
    .trim()
    .toLowerCase();

  const isOrderCancelled = [
    "cancelled",
    "canceled",
    "rejected",
  ].includes(normalizedOrderStatus);

  const currentStep = getOrderStep(orderStatus);

  const steps = [
    t("Confirmed", "تم التأكيد"),
    t("Preparing", "قيد التجهيز"),
    t("Dispatched", "تم الشحن"),
    t("Delivered", "تم التسليم"),
  ];

  // ==========================================
  // المبلغ المدفوع
  // لا يتم عرضه إلا عند تأكيد الدفع
  // ==========================================

  const amountPaid = isPaid
    ? order.amountPaid ??
      order.totalPrice ??
      order.total ??
      order.grandTotal
    : null;

  const orderTotal =
    order.totalPrice ??
    order.total ??
    order.grandTotal;

  const subtotal =
    order.subtotal ??
    order.subTotal;

  const shipping =
    order.shippingCost ??
    order.shippingFee ??
    (
      typeof order.shipping === "number"
        ? order.shipping
        : null
    );

  const tax =
    order.tax ??
    order.taxAmount;

  const discount =
    order.totalDiscount ??
    order.discount ??
    order.discountAmount;

  // ==========================================
  // النص الخاص بحالة الدفع
  // ==========================================

  function getPaymentLabel() {
    if (isPaid) {
      return t("Paid", "مدفوع");
    }

    if (isPending) {
      return t("Pending", "قيد الانتظار");
    }

    if (isUnpaid) {
      return t("Unpaid", "غير مدفوع");
    }

    if (isPaymentFailed) {
      return t("Failed", "فشل الدفع");
    }

    if (isPaymentCancelled) {
      return t("Cancelled", "ملغي");
    }

    if (isRefunded) {
      return t("Refunded", "تم استرداد المبلغ");
    }

    return t("Not confirmed", "الدفع غير مؤكد");
  }

  // ==========================================
  // عنوان الصفحة
  // ==========================================

  function getPageTitle() {
    if (isOrderCancelled) {
      return t(
        "Order cancelled",
        "تم إلغاء الطلب"
      );
    }

    if (isPaid) {
      return t(
        "Payment successful!",
        "تم الدفع بنجاح!"
      );
    }

    if (isRefunded) {
      return t(
        "Payment refunded",
        "تم استرداد المبلغ"
      );
    }

    if (isPaymentFailed) {
      return t(
        "Payment unsuccessful",
        "فشلت عملية الدفع"
      );
    }

    if (isPaymentCancelled) {
      return t(
        "Payment cancelled",
        "تم إلغاء عملية الدفع"
      );
    }

    if (isPending) {
      return t(
        "Payment pending",
        "الدفع قيد الانتظار"
      );
    }

    if (isUnpaid) {
      return t(
        "Order unpaid",
        "الطلب غير مدفوع"
      );
    }

    return t(
      "Payment not confirmed",
      "لم يتم تأكيد الدفع"
    );
  }

  // ==========================================
  // وصف حالة الطلب
  // ==========================================

  function getPageDescription() {
    if (isOrderCancelled) {
      return t(
        "Your order has been cancelled. Review the payment status below.",
        "تم إلغاء طلبك. يمكنك مراجعة حالة الدفع أدناه."
      );
    }

    if (isPaid) {
      return t(
        "Thank you for shopping with MAISON. Your payment has been received successfully.",
        "شكراً لتسوقك مع MAISON. تم استلام دفعتك بنجاح."
      );
    }

    if (isRefunded) {
      return t(
        "Your payment has been refunded.",
        "تم استرداد المبلغ المدفوع."
      );
    }

    if (isPaymentFailed) {
      return t(
        "Your payment could not be completed. Please review your payment details.",
        "تعذر إتمام عملية الدفع. يرجى مراجعة بيانات الدفع."
      );
    }

    if (isPaymentCancelled) {
      return t(
        "Your payment was cancelled.",
        "تم إلغاء عملية الدفع."
      );
    }

    if (isUnpaid) {
      return t(
        "This order has not been paid.",
        "لم يتم دفع قيمة هذا الطلب."
      );
    }

    return t(
      "Your order has been created, but payment has not been confirmed. Refresh the order status to check for updates.",
      "تم إنشاء طلبك، ولكن لم يتم تأكيد الدفع بعد. يرجى تحديث حالة الطلب للتحقق من آخر المستجدات."
    );
  }

  // ==========================================
  // ألوان حالات الدفع
  // ==========================================

  const hasError =
    isPaymentFailed ||
    isPaymentCancelled ||
    isOrderCancelled;

  const showSuccess =
    isPaid && !isOrderCancelled;

  const greenColors = {
    backgroundColor: "#DCFCE7",
    color: "#15803D",
  };

  const yellowColors = {
    backgroundColor: "#FEF3C7",
    color: "#A16207",
  };

  const redColors = {
    backgroundColor: "#FEE2E2",
    color: "#B91C1C",
  };

  const blueColors = {
    backgroundColor: "#DBEAFE",
    color: "#1E40AF",
  };

  const statusColors = hasError
    ? redColors
    : showSuccess
    ? greenColors
    : isRefunded
    ? blueColors
    : yellowColors;

  const paymentColors = isPaid
    ? greenColors
    : isPaymentFailed || isPaymentCancelled
    ? redColors
    : isRefunded
    ? blueColors
    : yellowColors;

  // ==========================================
  // واجهة الصفحة
  // ==========================================

  return (
    <main className="order-result-page">

      {/* عنوان الصفحة */}

      <header className="order-result-header">
        <div
          className={`order-result-icon ${
            showSuccess
              ? "confirmed"
              : hasError
              ? "failed"
              : "pending"
          }`}
          style={statusColors}
        >
          {showSuccess ? (
            <CheckCircleIcon
              sx={{ fontSize: 48 }}
            />
          ) : hasError ? (
            <ErrorIcon size={48} />
          ) : (
            <AccessTimeIcon
              sx={{ fontSize: 48 }}
            />
          )}
        </div>

        <small className="order-eyebrow">
          {t(
            "RECEIPT & SUMMARY",
            "الإيصال وملخص الطلب"
          )}
        </small>

        <h1>{getPageTitle()}</h1>

        <p>{getPageDescription()}</p>
      </header>

      {/* البيانات الأساسية */}

      <section className="order-meta">
        <div>
          <small>
            {t("ORDER NUMBER", "رقم الطلب")}
          </small>

          <strong>
            #{displayOrderNumber}
          </strong>
        </div>

        <div>
          <small>
            {t("ORDER DATE", "تاريخ الطلب")}
          </small>

          <strong>
            {formatDate(orderDate)}
          </strong>
        </div>

        <div>
          <small>
            {t("EMAIL ADDRESS", "البريد الإلكتروني")}
          </small>

          <span style={{ overflowWrap: "anywhere" }}>
            {email || "—"}
          </span>
        </div>
      </section>

      {/* بطاقة تفاصيل الطلب */}

      <section className="order-receipt-card">

        {/* المنتجات */}

        {items.length > 0 && (
          <section className="order-products">
            <h2 className="order-items-heading">
              {t(
                "ITEMS ORDERED",
                "المنتجات المطلوبة"
              )}
            </h2>

            {items.map((item, index) => {
              const name =
                item.productName ??
                item.name ??
                item.product?.name ??
                t("Product", "منتج");

              const image =
                item.image ??
                item.imageUrl ??
                item.productImage ??
                item.product?.image;

              const quantity =
                item.count ??
                item.quantity ??
                1;

              // عرض أسعار المنتجات وقت إنشاء الطلب
              const { price } = productPricing(item);

              const total =
                item.totalPrice ??
                item.total ??
                lineTotal(price, Number(quantity));

              return (
                <article
                  className="order-product"
                  key={
                    item.orderItemId ??
                    item.productId ??
                    item.id ??
                    index
                  }
                >
                  {typeof image === "string" &&
                    image && (
                      <img
                        className="order-product-image"
                        src={image}
                        alt={name}
                        loading="lazy"
                        onError={(event) => {
                          event.currentTarget.style.display =
                            "none";
                        }}
                      />
                    )}

                  <div className="order-product-info">
                    <h3>{name}</h3>

                    <p>
                      {t("Quantity", "الكمية")}
                      {" × "}
                      {quantity}
                    </p>

                    {price != null && (
                      <small>
                        <UnitPrice product={item} format={formatAmount} />
                      </small>
                    )}
                  </div>

                  <strong className="order-product-price">
                    <bdi>{formatAmount(total)}</bdi>
                  </strong>
                </article>
              );
            })}
          </section>
        )}

        {/* بيانات العميل والدفع */}

        <section className="order-information">
          <div>
            <h3>
              <LocalShippingOutlinedIcon />

              {deliveryAddress
                ? t(
                    "DELIVERY ADDRESS",
                    "عنوان التوصيل"
                  )
                : t(
                    "CUSTOMER INFORMATION",
                    "معلومات العميل"
                  )}
            </h3>

            {fullName && <strong>{fullName}</strong>}

            {email && (
              <p style={{ overflowWrap: "anywhere" }}>
                {email}
              </p>
            )}

            {phone && (
              <p>
                <bdi>{phone}</bdi>
              </p>
            )}

            {deliveryAddress && (
              <p>{deliveryAddress}</p>
            )}

            {typeof shippingMethod === "string" &&
              shippingMethod && (
                <p>{shippingMethod}</p>
              )}

            {deliveryDate && (
              <p>
                {t(
                  "Estimated delivery",
                  "موعد التوصيل المتوقع"
                )}

                {" · "}

                {formatDate(deliveryDate)}
              </p>
            )}
          </div>

          {/* معلومات الدفع */}

          <div>
            <h3>
              <CreditCardOutlinedIcon />

              {t(
                "PAYMENT INFORMATION",
                "معلومات الدفع"
              )}
            </h3>

            {typeof paymentMethod === "string" &&
              paymentMethod && (
                <p className="order-payment-method">
                  <strong>{paymentMethod}</strong>
                </p>
              )}

            <span
              className="order-payment-badge"
              style={{
                ...paymentColors,
                display: "inline-flex",
                alignItems: "center",
                gap: "7px",
                padding: "8px 16px",
                borderRadius: "30px",
                fontSize: "14px",
                fontWeight: 600,
              }}
            >
              {isPaid ? (
                <CheckCircleIcon
                  sx={{ fontSize: 18 }}
                />
              ) : isPaymentFailed ||
                isPaymentCancelled ? (
                <ErrorIcon size={18} />
              ) : (
                <AccessTimeIcon
                  sx={{ fontSize: 18 }}
                />
              )}

              {getPaymentLabel()}
            </span>

            {isPaid && order.paidAt && (
              <p>
                {t("Paid on", "تاريخ الدفع")}

                {" · "}

                {formatDate(order.paidAt)}
              </p>
            )}
          </div>
        </section>

        {/* تفاصيل الأسعار */}

        <section className="order-pricing">
          {subtotal != null && (
            <div className="order-price-row">
              <span>
                {t("Subtotal", "مجموع المنتجات")}
              </span>

              <bdi>{formatAmount(subtotal)}</bdi>
            </div>
          )}

          {shipping != null && (
            <div className="order-price-row">
              <span>{t("Shipping", "الشحن")}</span>

              <bdi>
                {Number(shipping) === 0
                  ? t("Free", "مجاني")
                  : formatAmount(shipping)}
              </bdi>
            </div>
          )}

          {tax != null && (
            <div className="order-price-row">
              <span>{t("Tax", "الضريبة")}</span>

              <bdi>{formatAmount(tax)}</bdi>
            </div>
          )}

          {Number(discount) > 0 && (
            <div className="order-price-row">
              <span>{t("Discount", "الخصم")}</span>

              <bdi>
                − {formatAmount(discount)}
              </bdi>
            </div>
          )}

          {orderTotal != null &&
            (
              !isPaid ||
              Number(orderTotal) !== Number(amountPaid)
            ) && (
              <div className="order-price-row">
                <span>
                  {t("Order total", "إجمالي الطلب")}
                </span>

                <bdi>{formatAmount(orderTotal)}</bdi>
              </div>
            )}

          {/* المبلغ المدفوع */}

          <div className="order-grand-total">
            <div>
              <h3>
                {t("Amount paid", "المبلغ المدفوع")}
              </h3>

              <small>
                {isPaid
                  ? t(
                      "Payment amount in USD",
                      "المبلغ المدفوع بالدولار الأمريكي"
                    )
                  : t(
                      "No confirmed payment amount",
                      "لا يوجد مبلغ دفع مؤكد"
                    )}
              </small>
            </div>

            <strong>
              <bdi>
                {isPaid
                  ? formatAmount(amountPaid)
                  : "—"}
              </bdi>
            </strong>
          </div>
        </section>
      </section>

      {/* مراحل تجهيز الطلب */}

      {currentStep > 0 &&
        !isOrderCancelled && (
          <section className="order-progress">
            <div className="order-progress-heading">
              <h3>
                {t(
                  "Fulfillment Progress",
                  "مراحل تجهيز الطلب"
                )}
              </h3>

              <span>
                {currentStep} / {steps.length}
              </span>
            </div>

            <div
              className="order-progress-bar"
              style={{
                display: "flex",
                gap: "8px",
              }}
            >
              {steps.map((step, index) => (
                <span
                  key={step}
                  style={{
                    display: "block",
                    flex: 1,
                    height: "6px",
                    borderRadius: "8px",
                    backgroundColor:
                      index < currentStep
                        ? "#593BA4"
                        : "#E5E7EB",
                  }}
                />
              ))}
            </div>

            <div className="order-progress-steps">
              {steps.map((step, index) => (
                <span
                  key={step}
                  style={{
                    fontWeight:
                      index < currentStep ? 600 : 400,
                  }}
                >
                  {step}
                </span>
              ))}
            </div>
          </section>
        )}

      {/* أزرار التنقل */}

      <div className="order-result-actions">
        <Link
          to="/account/orders"
          className="order-primary-btn"
        >
          {t("View my orders", "عرض طلباتي")}

          <ArrowForwardIcon />
        </Link>

        <Link
          to="/shop"
          className="order-secondary-btn"
        >
          {t("Continue shopping", "متابعة التسوق")}
        </Link>
      </div>

      {/* تحديث حالة الطلب */}

      <button
        type="button"
        className="order-refresh"
        onClick={() => profile.refetch()}
        disabled={profile.isFetching}
      >
        <RefreshIcon />

        {profile.isFetching
          ? t(
              "Refreshing...",
              "جاري التحديث..."
            )
          : t(
              "Refresh order status",
              "تحديث حالة الطلب"
            )}
      </button>

      {/* التواصل */}

      <p className="order-support">
        {t(
          "Need help with your order?",
          "هل تحتاج إلى مساعدة بخصوص طلبك؟"
        )}

        {" "}

        <Link to="/contact">
          {t("Contact us", "تواصل معنا")}
        </Link>
      </p>
    </main>
  );
}

export default Receipt;