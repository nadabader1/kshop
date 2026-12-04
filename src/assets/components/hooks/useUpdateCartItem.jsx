import auth from "../../../api/authAxiosInstance.js";
import useCartMutation from "./useCartMutation.js";

export default function useUpdateCartItem() {
  return useCartMutation(({ productId, count }) => auth.patch("Carts/" + encodeURIComponent(productId), { count }));
}