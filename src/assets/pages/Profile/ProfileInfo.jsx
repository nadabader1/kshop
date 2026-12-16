/*
  MAISON | ProfileInfo.jsx

  - عرض ملخص معلومات حساب العميل.
  - عرض بيانات الطلبات وعدد المنتجات المفضلة.
*/

import {
  money,
  useText,
  useCollection,
} from "../../components/hooks/catalogApi.js";

import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import CreditCardOutlinedIcon from "@mui/icons-material/CreditCardOutlined";

export default function ProfileInfo({
  orders,
  orderResults,
}) {
  const t = useText();

  // جلب المفضلة مباشرة من نفس مصدر البيانات

  const wishlist = useCollection("wishlist");

  const wishlistCount = Array.isArray(wishlist?.items)
    ? wishlist.items.length
    : Array.isArray(wishlist)
    ? wishlist.length
    : 0;

  // استخراج الطلبات

  const safeOrders = Array.isArray(orders)
    ? orders
    : Array.isArray(orderResults)
    ? orderResults
    : [];

  // إجمالي عدد الطلبات

  const totalOrders = safeOrders.length;

  // إجمالي المبالغ المدفوعة

  const totalSpent = safeOrders.reduce((sum, order) => {
    const paymentStatus = String(
      order.paymentStatus ?? ""
    )
      .trim()
      .toLowerCase();

    const isPaid =
      paymentStatus === "paid" ||
      (!paymentStatus && order.isPaid === true);

    if (!isPaid) {
      return sum;
    }

    const amount = Number(
      order.amountPaid ??
      order.totalPrice ??
      order.total ??
      0
    );

    return Number.isFinite(amount)
      ? sum + amount
      : sum;
  }, 0);

  // بطاقات الإحصائيات

  const statistics = [
    {
      title: t("Total orders", "إجمالي الطلبات"),
      value: totalOrders,
      icon: <LocalShippingOutlinedIcon />,
    },
    {
      title: t("Total spent", "إجمالي المدفوعات"),
      value: money(totalSpent),
      icon: <CreditCardOutlinedIcon />,
    },
    {
      title: t("Wishlist items", "المنتجات المفضلة"),
      value: wishlistCount,
      icon: <HeartIcon />,
    },
  ];

  return (
    <div
      className="grid-three"
      style={{ marginBottom: "40px" }}
    >
      {statistics.map((item) => (
        <div
          className="panel"
          key={item.title}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: "12px",
            }}
          >
            <small
              style={{
                fontWeight: 600,
                textTransform: "uppercase",
                letterSpacing: "0.5px",
              }}
            >
              {item.title}
            </small>

            <span
              style={{
                display: "flex",
                alignItems: "center",
                color: "var(--primary, #593BA4)",
              }}
            >
              {item.icon}
            </span>
          </div>

          <h2
            style={{
              marginTop: "22px",
              marginBottom: 0,
              fontSize: "32px",
              fontWeight: 600,
            }}
          >
            <bdi>{item.value}</bdi>
          </h2>
        </div>
      ))}
    </div>
  );
}

// أيقونة المفضلة

function HeartIcon() {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z" />
    </svg>
  );
}