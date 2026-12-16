/*
  MAISON | hooks.js

  - تجميع الهوكات المشتركة الخاصة بالبيانات والسلة.
*/

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, authApi, unwrap } from "../api/client";
import { useShopStore } from "./store";

export function useList(path) {
  const language = useShopStore((s) => s.language);

  return useQuery({
    queryKey: ["catalog", path, language],
    queryFn: async ({ signal }) => {
      const list = [];
      const seen = new Set();

      for (let page = 1; ; page++) {
        const { data } = await api.get(path, {
          params: { page, limit: 50 },
          signal,
        });

        const body = unwrap(data);
        const rows = Array.isArray(body) ? body : body?.data;
        if (!Array.isArray(rows)) throw new Error("Invalid catalog response");

        const fresh = rows.filter((p) => !seen.has(p.id));
        fresh.forEach((p) => seen.add(p.id));
        list.push(...fresh);

        if (
          !fresh.length ||
          Array.isArray(body) ||
          (body.totalCount != null && list.length >= body.totalCount) ||
          (body.totalCount == null && rows.length < 50)
        ) return list;
      }
    },
  });
}

export function useResource(key, path, privateData = false) {
  const { token, language, owner } = useShopStore();

  return useQuery({
    queryKey: [key, path, language, privateData ? owner : "public"],
    enabled: Boolean(path) && (!privateData || Boolean(token)),
    queryFn: async ({ signal }) => {
      const client = privateData ? authApi : api;
      return unwrap((await client.get(path, { signal })).data);
    },
  });
}

export function useCart() {
  return useResource("cart", "Carts", true);
}

export function cartItems(data) {
  const rows = Array.isArray(data) ? data : data?.items ?? data?.cartItems ?? [];

  return rows.map((item) => ({
    id: item.productId ?? item.product?.id ?? item.id,
    cartId: item.cartItemId ?? item.productId ?? item.product?.id ?? item.id,
    name: item.productName ?? item.product?.name ?? item.name,
    image: item.productImage ?? item.product?.image ?? item.image,
    price: Number(item.price ?? item.product?.price ?? 0),
    count: Number(item.count ?? item.quantity ?? 1),
  }));
}

export function useCartAction() {
  const client = useQueryClient();

  return useMutation({
    mutationFn: ({ action, id, count = 1 }) => {
      if (action === "add") return authApi.post("Carts", { ProductId: id, Count: count });
      if (action === "update") return authApi.patch(`Carts/${id}`, { count });
      if (action === "remove") return authApi.delete(`Carts/${id}`);
      if (action === "clear") return authApi.delete("Carts/clear");
      throw new Error("Unknown cart action");
    },
    onSuccess: () => client.invalidateQueries({ queryKey: ["cart"] }),
  });
}

export function money(value) {
  return new Intl.NumberFormat(useShopStore.getState().language, {
    style: "currency",
    currency: "USD",
  }).format(Number(value));
}

export function imageUrl(value) {
  if (!value) return "";
  try {
    const url = new URL(value, "https://knowledgeshop.runasp.net/");
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}