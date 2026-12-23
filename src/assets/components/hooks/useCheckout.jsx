import {toast} from "react-toastify";
/*
  MAISON | useCheckout.jsx

  - هوك مخصص لإرسال طلب الشراء للسيرفر.
  - التعامل مع الدفع الإلكتروني والدفع عند الاستلام.
  - استخراج رابط الدفع والتحقق منه.
  - معالجة نتائج الطلب وحالات الفشل.
*/

import { useRef, useState } from "react";
import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import auth from "../../../api/authAxiosInstance.js";

// قيمة الدفع عند الاستلام بعد التأكد من دعم الباك إند

// استخدام قيمة الدفع المحددة في إعدادات المشروع إن وجدت
// القيمة الافتراضية للدفع عند الاستلام هي Cash
const cash =
  import.meta.env.VITE_COD_PAYMENT_METHOD?.trim() ||
  "Cash";

export const cashEnabled = Boolean(
  cash && cash.toLowerCase() !== "visa"
);

// استخراج رابط بوابة الدفع من استجابة الباك إند
function paymentUrl(data) {
  const value = data?.response ?? data;

  const raw =
    typeof value === "string"
      ? value
      : value?.checkoutUrl ??
        value?.paymentUrl ??
        value?.sessionUrl ??
        value?.url;

  try {
    const url = new URL(raw);

    return url.protocol === "https:" &&
      !url.username &&
      !url.password
      ? url.href
      : null;
  } catch {
    return null;
  }
}

export default function useCheckout() {
  const client = useQueryClient();

  const owner =
    sessionStorage.getItem("maison.owner") ||
    localStorage.getItem("maison.owner") ||
    "member";

  const key = "maison.checkout.pending." + owner;

  const lock = useRef(false);

  const [review, setReview] = useState(
    () => !!sessionStorage.getItem(key)
  );

  // تحديث بيانات السلة والحساب والطلبات
  function refresh() {
    for (const name of ["cart", "profile", "orders"]) {
      void client.invalidateQueries({
        queryKey: [name],
      });
    }
  }

  const request = useMutation({
    retry: false,

    // إرسال طريقة الدفع إلى السيرفر
    // بيانات عنوان الزبون تبقى في حالة صفحة الدفع
    // عند اختيار Visa ننتقل إلى بوابة الدفع
    // عند اختيار Cash لا يتم فتح صفحة البطاقة
    // الدفع عند الاستلام لا يعني أن المبلغ مدفوع
    mutationFn: (method) =>
      auth.post("Checkouts", {
        PaymentMethod:
          method === "visa" ? "Visa" : cash,
      }),

    onSuccess: ({ data }, method) => {
      setReview(true);

      refresh();

      if (
        data?.success === false ||
        data?.isSuccess === false ||
        data?.response === false
      ) {toast.error(document.documentElement.lang==="ar"?"تعذّر تأكيد الطلب":"Checkout failed");
        return;
      }

      // الانتقال إلى بوابة الدفع عند اختيار Visa
      if (method === "visa") {
        const url = paymentUrl(data);

        if (url) {
          window.location.assign(url);
        }
      }
    },

    onError: (error) => {toast.error(document.documentElement.lang==="ar"?"تحققي من حالة الطلب":"Check order status");
      const status = error.response?.status;

      if (
        [400, 401, 403, 404, 422].includes(status)
      ) {
        sessionStorage.removeItem(key);
        lock.current = false;
      } else {
        // قد يكون الطلب وصل للسيرفر رغم انقطاع الاتصال
        setReview(true);
      }
    },
  });

  // بدء عملية الدفع
  function start(method) {
    if (
      method !== "visa" &&
      !(method === "cash" && cashEnabled)
    ) {
      return;
    }

    // منع تكرار الطلب
    if (
      lock.current ||
      sessionStorage.getItem(key)
    ) {
      setReview(true);
      return;
    }

    sessionStorage.setItem(key, "1");

    lock.current = true;

    request.mutate(method);
  }

  // السماح بمحاولة جديدة بعد مراجعة الطلب السابق
  function reset() {
    if (request.isPending) return;

    sessionStorage.removeItem(key);

    lock.current = false;

    request.reset();

    setReview(false);

    refresh();
  }

  return {
    start,
    reset,
    review,
    busy: request.isPending,
    error: request.error,
  };
}