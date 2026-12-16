/*
  MAISON | useClearCart.jsx

  - تفريغ سلة التسوق بالكامل.
  - إرسال طلب إزالة جميع عناصر السلة.
*/

import auth from "../../../api/authAxiosInstance.js";
import useCartMutation from "./useCartMutation.js";

export default function useClearCart() {
  return useCartMutation(() => auth.delete("Carts/clear"));
}