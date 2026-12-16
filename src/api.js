/*
  MAISON | api.js

  - تجميع وظائف التعامل مع API.
  - قراءة بيانات المنتجات والسلة.
  - توفير وظائف مساعدة لتنسيق الأسعار والصور.
*/

import axios from "axios";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import i18n from "./i18n.js";
import { useStore } from "./store.js";

const baseURL =
  import.meta.env.VITE_API_URL || "https://knowledgeshop.runasp.net/api/";

// api للمتجر والتسجيل، وauth للطلبات المرتبطة بحساب المستخدم.
export const api = axios.create({ baseURL, timeout: 20000 });
export const auth = axios.create({ baseURL, timeout: 20000 });

for (const client of [api, auth]) {
  client.interceptors.request.use((config) => {
    config.headers["Accept-Language"] = i18n.language;
    return config;
  });
}

auth.interceptors.request.use((config) => {
  const session = useStore.getState().session;
  if (session) {
    config.headers.Authorization = `Bearer ${session.token}`;
    config.owner = session.owner;
  }
  return config;
});

// بعض الردود بترجع البيانات داخل response وبعضها بترجعها مباشرة.
export function unwrap(data) {
  return data?.response ?? data;
}

export function tokenOf(data) {
  const body = unwrap(data);
  return body?.accessToken ?? body?.token;
}

// لو انتهى التوكن أثناء تحميل أكثر من جزء بالصفحة، بنجدّده مرة واحدة.
const refreshRequests = new Map();

auth.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    const session = useStore.getState().session;

    if (
      !session ||
      !request ||
      error.response?.status !== 401 ||
      request.retried ||
      request.owner !== session.owner
    ) {
      throw error;
    }

    request.retried = true;

    if (request.headers.Authorization !== `Bearer ${session.token}`) {
      return auth(request);
    }

    if (!refreshRequests.has(session.token)) {
      const promise = api
        .post("auth/Account/RefreshToken", null, {
          withCredentials: true,
          headers: { Authorization: `Bearer ${session.token}` },
        })
        .then(({ data }) => {
          const token = tokenOf(data);
          if (!token) throw new Error("Missing access token");
          if (useStore.getState().session?.token === session.token) {
            useStore.getState().renew(token);
          }
        })
        .catch((failure) => {
          if (useStore.getState().session?.token === session.token) {
            useStore.getState().logout();
          }
          throw failure;
        })
        .finally(() => refreshRequests.delete(session.token));

      refreshRequests.set(session.token, promise);
    }

    await refreshRequests.get(session.token);
    if (useStore.getState().session?.owner !== session.owner) throw error;
    return auth(request);
  }
);

// Hook لقراءة مورد واحد، مثل تفاصيل منتج أو البروفايل أو السلة.
export function useData(path, isPrivate = false) {
  const { i18n } = useTranslation();
  const owner = useStore((state) => state.session?.owner);

  return useQuery({
    queryKey: ["data", path, i18n.language, isPrivate ? owner : "public"],
    enabled: Boolean(path) && (!isPrivate || Boolean(owner)),
    queryFn: async ({ signal }) => {
      const client = isPrivate ? auth : api;
      const { data } = await client.get(path, { signal });
      return unwrap(data);
    },
  });
}

// نجمع صفحات الكتالوج حتى البحث والفلترة يشملوا جميع النتائج.
export function useCatalog(path = "Products") {
  const { i18n } = useTranslation();

  return useQuery({
    queryKey: ["catalog", path, i18n.language],
    queryFn: async ({ signal }) => {
      const items = [];
      const seen = new Set();

      for (let page = 1; ; page++) {
        const { data } = await api.get(path, {
          params: { page, limit: 50 },
          signal,
        });

        const body = unwrap(data);
        const rows = Array.isArray(body) ? body : body?.data;
        if (!Array.isArray(rows)) throw new Error("Unexpected catalog response");

        const fresh = rows.filter((item) => !seen.has(item.id));
        for (const item of fresh) seen.add(item.id);
        items.push(...fresh);

        if (
          fresh.length === 0 ||
          Array.isArray(body) ||
          (body.totalCount != null && items.length >= body.totalCount) ||
          (body.totalCount == null && rows.length < 50)
        ) return items;
      }
    },
  });
}

export function useCartAction() {
  const cache = useQueryClient();

  return useMutation({
    mutationFn: ({ type, id, count = 1 }) => {
      switch (type) {
        case "add":
          return auth.post("Carts", { ProductId: id, Count: count });
        case "update":
          return auth.patch(`Carts/${encodeURIComponent(id)}`, { count });
        case "remove":
          return auth.delete(`Carts/${encodeURIComponent(id)}`);
        case "clear":
          return auth.delete("Carts/clear");
        default:
          throw new Error("Unknown cart action");
      }
    },
    // بعد أي تعديل نقرأ السلة مجددًا حتى يتحدّث العدد والمجموع والهيدر.
    onSuccess: () => cache.invalidateQueries({ queryKey: ["data", "Carts"] }),
  });
}

export function cartRows(cart) {
  const items = Array.isArray(cart) ? cart : cart?.items ?? cart?.cartItems ?? [];
  return items.map((item) => ({
    id: item.productId ?? item.product?.id ?? item.id,
    lineId: item.cartItemId ?? item.id ?? item.productId,
    name: item.productName ?? item.product?.name ?? item.name,
    image: item.productImage ?? item.image ?? item.product?.image,
    price: Number(item.price ?? item.unitPrice ?? item.product?.price),
    count: Number(item.count ?? item.quantity ?? 1),
  }));
}

export function cartTotal(cart, rows) {
  const value = cart?.cartTotal ?? cart?.totalPrice ?? cart?.total;
  return value != null
    ? Number(value)
    : rows.reduce((sum, item) => sum + item.price * item.count, 0);
}

export function money(value) {
  if (value == null || !Number.isFinite(Number(value))) return "—";
  return new Intl.NumberFormat(i18n.language, {
    style: "currency",
    currency: "USD",
  }).format(Number(value));
}

export function imageUrl(value) {
  if (typeof value !== "string" || !value.trim()) return undefined;
  try {
    const url = new URL(value, "https://knowledgeshop.runasp.net/");
    return ["https:", "http:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}