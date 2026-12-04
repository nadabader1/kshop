import auth from "../../../api/authAxiosInstance.js";
import useCartMutation from "./useCartMutation.js";

export default function useClearCart() {
  return useCartMutation(() => auth.delete("Carts/clear"));
}