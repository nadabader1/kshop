/*
  MAISON | ProfileOrders.jsx

  - عرض سجل طلبات المستخدم.
  - إظهار تفاصيل الطلبات وحالات الدفع المتوفرة.
*/

import { Link } from "react-router-dom";

import {
  money,
  useText,
} from "../../components/hooks/catalogApi.js";

export default function ProfileOrders({ orders = [] }) {
  const t = useText();

  const safeOrders = Array.isArray(orders) ? orders : [];

  // تنسيق التاريخ
  function formatDate(value) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) {
      return "—";
    }

    return date.toLocaleDateString(
      document.documentElement.lang.startsWith("ar")
        ? "ar"
        : "en-GB",
      {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }
    );
  }

  // استخراج حالة الدفع
  function getPaymentStatus(order) {
    return String(
      order.paymentStatus ??
        (order.isPaid === true
          ? "paid"
          : order.isPaid === false
          ? "unpaid"
          : "")
    )
      .trim()
      .toLowerCase();
  }

  // ترجمة حالة الدفع
  function getPaymentLabel(order) {
    const status = getPaymentStatus(order);

    switch (status) {
      case "paid":
        return t("Paid", "مدفوع");

      case "pending":
        return t("Pending", "قيد الانتظار");

      case "unpaid":
        return t("Unpaid", "غير مدفوع");

      case "failed":
        return t("Failed", "فشل الدفع");

      case "refunded":
        return t("Refunded", "تم استرداد المبلغ");

      case "cancelled":
      case "canceled":
        return t("Cancelled", "ملغي");

      default:
        return t("Not confirmed", "الدفع غير مؤكد");
    }
  }

  // ألوان حالة الدفع
  function getStatusStyle(order) {
    const status = getPaymentStatus(order);

    if (status === "paid") {
      return {
        backgroundColor: "#DCFCE7",
        color: "#166534",
      };
    }

    if (
      ["failed", "cancelled", "canceled"].includes(status)
    ) {
      return {
        backgroundColor: "#FEE2E2",
        color: "#991B1B",
      };
    }

    if (status === "refunded") {
      return {
        backgroundColor: "#DBEAFE",
        color: "#1E40AF",
      };
    }

    return {
      backgroundColor: "#FEF3C7",
      color: "#92400E",
    };
  }

  // عرض المبلغ فقط عند تأكيد الدفع
  function getAmountPaid(order) {
    const status = getPaymentStatus(order);

    if (status !== "paid") {
      return "—";
    }

    const amount =
      order.amountPaid ??
      order.totalPrice ??
      order.total ??
      order.grandTotal;

    if (
      amount == null ||
      amount === "" ||
      !Number.isFinite(Number(amount))
    ) {
      return "—";
    }

    return money(Number(amount));
  }

  // ترتيب الطلبات من الأحدث للأقدم
  const sortedOrders = [...safeOrders].sort((a, b) => {
    const first = Date.parse(
      a.orderDate ?? a.createdAt ?? ""
    );

    const second = Date.parse(
      b.orderDate ?? b.createdAt ?? ""
    );

    return (
      (Number.isFinite(second) ? second : 0) -
      (Number.isFinite(first) ? first : 0)
    );
  });

  return (
    <>
      <h2>{t("Recent orders", "الطلبات الأخيرة")}</h2>

      {sortedOrders.length > 0 ? (
        <div
          className="table-responsive"
          style={{
            overflowX: "auto",
            marginBottom: "30px",
          }}
        >
          <table className="table">
            <thead>
              <tr>
                <th>{t("Order", "رقم الطلب")}</th>

                <th>{t("Date", "التاريخ")}</th>

                <th>
                  {t("Payment status", "حالة الدفع")}
                </th>

                <th>
                  {t("Amount paid", "المبلغ المدفوع")}
                </th>

                <th>{t("Details", "التفاصيل")}</th>
              </tr>
            </thead>

            <tbody>
              {sortedOrders.map((order, index) => {
                const id =
                  order.id ??
                  order.orderId ??
                  order.orderNumber;

                const orderUrl =
                  `/order-success?orderId=${encodeURIComponent(id)}`;

                return (
                  <tr key={id ?? index}>
                    <td>
                      {id != null ? (
                        <Link to={orderUrl}>
                          #{order.orderNumber ?? id}
                        </Link>
                      ) : (
                        "—"
                      )}
                    </td>

                    <td>
                      {formatDate(
                        order.orderDate ?? order.createdAt
                      )}
                    </td>

                    <td>
                      <span
                        style={{
                          ...getStatusStyle(order),
                          display: "inline-flex",
                          alignItems: "center",
                          justifyContent: "center",
                          padding: "6px 14px",
                          borderRadius: "20px",
                          fontSize: "13px",
                          fontWeight: 600,
                          whiteSpace: "nowrap",
                        }}
                      >
                        {getPaymentLabel(order)}
                      </span>
                    </td>

                    <td>
                      <strong>
                        <bdi>{getAmountPaid(order)}</bdi>
                      </strong>
                    </td>

                    <td>
                      {id != null && (
                        <Link to={orderUrl}>
                          {t("View details", "عرض التفاصيل")}
                        </Link>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="panel">
          <p>
            {t(
              "No orders returned for this account.",
              "لا توجد طلبات لهذا الحساب حتى الآن."
            )}
          </p>

          <Link to="/shop">
            {t("Start shopping", "ابدأ التسوق")}
          </Link>
        </div>
      )}
    </>
  );
}