/*
  MAISON | useAddToCart.jsx

  - إضافة منتج إلى سلة المستخدم.
  - إرسال معرف المنتج والكمية باستخدام POST.
  - استخدام كمية افتراضية تساوي قطعة واحدة.
*/

import auth from "../../../api/authAxiosInstance.js";
import useCartMutation from "./useCartMutation.js";

export default function useAddToCart() {
  return useCartMutation((input) => {
    const { id, count = 1 } = typeof input === "object" ? input : { id: input };
    return auth.post("Carts", { ProductId: id, Count: count });
  });
}