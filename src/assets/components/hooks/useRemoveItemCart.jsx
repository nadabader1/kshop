/*
  MAISON | useRemoveItemCart.jsx

  - إزالة منتج محدد من السلة.
  - تحديد المنتج المطلوب حذفه بواسطة معرفه.
*/

import auth from "../../../api/authAxiosInstance.js";
import useCartMutation from "./useCartMutation.js";

export default function useRemoveItemCart() {
  return useCartMutation((id) => auth.delete("Carts/" + encodeURIComponent(id)));
}