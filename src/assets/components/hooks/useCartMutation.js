import { useMutation, useQueryClient } from "@tanstack/react-query";

// التحديث من السيرفر يزامن شارة السلة والمجموع بعد كل عملية.
export default function useCartMutation(mutationFn) {
  const client = useQueryClient();
  return useMutation({ mutationFn, onSuccess: () => client.invalidateQueries({ queryKey: ["cart"] }) });
}