/*
  MAISON | useUpdateCartItem.jsx

  - تحديث كمية منتج موجود في السلة.
  - إرسال الكمية الجديدة باستخدام PATCH.
*/

import auth from "../../../api/authAxiosInstance.js";
import useCartMutation from "./useCartMutation.js";

export default function useUpdateCartItem() {
  return useCartMutation(({ productId, count }) => auth.patch("Carts/" + encodeURIComponent(productId), { count }));
}