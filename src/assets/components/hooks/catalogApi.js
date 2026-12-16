/*
  MAISON | catalogApi.js

  - تجميع الوظائف المشتركة للتعامل مع بيانات المتجر.
  - إرسال طلبات جلب البيانات باستخدام React Query وAxios.
  - معالجة الاستجابات وتنسيق الأسعار والصور.
  - تجهيز بيانات المنتجات والسلة للعرض.
*/

import { productPricing } from "./pricing.js";
import api from "../../../api/axiosInstance.js";
import auth from "../../../api/authAxiosInstance.js";
import { useQuery } from "@tanstack/react-query";
import { create } from "zustand";
import { useTranslation } from "react-i18next";
import { useLanguageStore } from "../../../store/languageStore.js";
import { useAuthStore } from "../../../store/useAuthStore.jsx";

// مفتاح الاستعلام يشمل اللغة حتى يتجدد الكتالوج عند التبديل بين العربية والإنجليزية.
export const unwrap = (data) => data?.response ?? data;
export const money = (n) =>
  n == null || !Number.isFinite(Number(n)) ? "—" : new Intl.NumberFormat(useLanguageStore.getState().language, {
    style: "currency",
    currency: "USD",
  }).format(Number(n));
export function useText() {
  const { t, i18n } = useTranslation();
  return (key, arabic) =>
    t(key, { defaultValue: i18n.language === "ar" && arabic ? arabic : key });
}
export function useResource(key, path, privateData = false, enabled = true) {
  const language = useLanguageStore((s) => s.language);
  const token = useAuthStore((s) => s.token);
  return useQuery({
    queryKey: [key, path, language, privateData ? token : null],
    enabled: enabled && (!privateData || Boolean(token)),
    queryFn: async ({ signal }) =>
      unwrap((await (privateData ? auth : api).get(path, { signal })).data),
  });
}
export async function readPages(path, signal) {
  const rows = [];
  const seen = new Set();
  let page = 1;
  while (true) {
    const result = unwrap(
      (await api.get(path, { params: { page, limit: 50 }, signal })).data,
    );
    const records = Array.isArray(result) ? result : result?.data;
    if (!Array.isArray(records)) throw new Error("Invalid catalog response");
    const fresh = records.filter((row) => !seen.has(row.id));
    fresh.forEach((row) => seen.add(row.id));
    rows.push(...fresh);
    if (
      !fresh.length ||
      Array.isArray(result) ||
      rows.length >= result.totalCount ||
      (!result.totalCount && records.length < 50)
    )
      return rows;
    page++;
  }
}
export function useList(path) {
  const lang = useLanguageStore((s) => s.language);
  return useQuery({
    queryKey: ["catalog", path, lang],
    queryFn: ({ signal }) => readPages(path, signal),
  });
}
export function cartRows(data) {
  const rows = Array.isArray(data)
    ? data
    : (data?.items ?? data?.cartItems ?? []);
  return rows.map((item) => {
    const product = item.product ?? {};

    // استخراج السعر الأصلي والنهائي ونسبة الخصم
    const pricing = productPricing({
      price:
        item.price ??
        item.unitPrice ??
        item.productPrice ??
        product.price,

      finalPrice:
        item.finalPrice ??
        item.priceAfterDiscount ??
        product.finalPrice,

      originalPrice:
        item.originalPrice ??
        item.oldPrice ??
        product.originalPrice,

      discount:
        item.discount ??
        item.discountPercentage ??
        product.discount,
    });

    return {
      // رقم المنتج
      id:
        item.productId ??
        product.id ??
        item.id,

      // رقم المنتج داخل السلة
      cartId:
        item.cartItemId ??
        item.id ??
        item.productId ??
        product.id,

      // الاسم المترجم القادم من السيرفر
      name:
        item.productName ||
        item.name ||
        product.name,

      // الصورة القادمة من السلة
      image:
        item.image ||
        item.productImage ||
        item.imageUrl ||
        product.image,

      // الكمية
      count: Number(
        item.count ??
        item.quantity ??
        1
      ),

      // معلومات الأسعار والخصومات
      ...pricing,
    };
  });
}

function stored(key) {
  try {
    return JSON.parse(localStorage.getItem(key)) || {};
  } catch {
    return {};
  }
}
export const useShelf = create((set, get) => ({
  shelves: stored("maison.shelves"),
  change(owner, key, items) {
    const shelves = {
      ...get().shelves,
      [owner]: { ...get().shelves[owner], [key]: items },
    };
    localStorage.setItem("maison.shelves", JSON.stringify(shelves));
    set({ shelves });
  },
}));
export function useCollection(key) {
  const signed = useAuthStore((s) => Boolean(s.token));
  const owner = signed
    ? sessionStorage.getItem("maison.owner") ||
      localStorage.getItem("maison.owner") ||
      "member"
    : "guest";
  const { shelves, change } = useShelf();
  const items = shelves[owner]?.[key] ?? [];
  const save = (list) => change(owner, key, list);
  const toggle = (p) => {
    const exists = items.some((x) => String(x.id) === String(p.id));
    save(exists ? items.filter((x) => String(x.id) !== String(p.id)) : [...items, p]);
  };
  return { items, save, toggle };
}
export function picture(value) {
  if (!value) return "";
  try {
    const url = new URL(value, "https://knowledgeshop.runasp.net/");
    return ["https:", "http:"].includes(url.protocol) ? url.href : "";
  } catch {
    return "";
  }
}
