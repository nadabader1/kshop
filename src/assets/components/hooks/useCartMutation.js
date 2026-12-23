import {toast} from "react-toastify";
/*
  MAISON | useCartMutation.js

  - توحيد عمليات تعديل السلة باستخدام React Query.
  - تحديث بيانات السلة بعد نجاح أي عملية تعديل.
  - الحفاظ على توافق عدد القطع والمجموع.
*/

import { useMutation, useQueryClient } from "@tanstack/react-query";

// التحديث من السيرفر يزامن شارة السلة والمجموع بعد كل عملية.
export default function useCartMutation(mutationFn) {
  const client = useQueryClient();
  const ar=document.documentElement.lang==="ar";

 return useMutation({
 mutationFn:async x=>{
 const r=await mutationFn(x),d=r.data;

 if(d?.success===false||d?.isSuccess===false||d?.response===false)
 throw Object.assign(new Error(),{response:r});

 return r
 },

 onError:(_,x)=>{
 if(!x?.silent)
 toast.error(ar?"تعذر تحديث السلة":"Cart update failed")
 }, onSuccess: (r,x) => {if(!x?.silent)toast.success(r.config.method==="post"?(ar?"تمت الإضافة للسلة":"Added to cart"):(ar?"تم تحديث السلة":"Cart updated"));return client.invalidateQueries({ queryKey: ["cart"] })} });
}