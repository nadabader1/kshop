import {toast} from "react-toastify";
/*
  MAISON | catalogApi.js

  - تجميع الوظائف المشتركة للتعامل مع بيانات المتجر.
  - إرسال طلبات جلب البيانات باستخدام React Query وAxios.
  - معالجة الاستجابات وتنسيق الأسعار والصور.
  - تجهيز بيانات المنتجات والسلة للعرض.
*/

import { productPricing } from "./pricing.js";
import { useQueryClient } from "@tanstack/react-query";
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
      unwrap((await (auth).get(path, { signal })).data),
  });
}
export async function readPages(path, signal) {
  const rows = [];
  const seen = new Set();
  let page = 1;
  while (true) {
    const result = unwrap(
      (await auth.get(path, { params: { page, limit: 50 }, signal })).data,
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

// منع تكرار عمليات المفضلة أثناء تنفيذ الطلب
const active = new Set();

// تحديد صاحب الحساب الحالي
const account = () =>
  sessionStorage.getItem("maison.owner") ||
  localStorage.getItem("maison.owner") ||
  "member";

// التحقق من نجاح استجابة السيرفر
function result(data) {
  if (
    data?.success === false ||
    data?.isSuccess === false
  ) {
    throw Error("Wishlist request failed");
  }

  return unwrap(data);
}

// جلب المفضلة الخاصة بالمستخدم المسجل
async function loadList(signal) {
  const data = result(
    (await auth.get("Wishlist", { signal })).data
  );

  // دعم أكثر من شكل لاستجابة السيرفر
  const rows = Array.isArray(data)
    ? data
    : data?.wishlist ??
      data?.items ??
      data?.products ??
      data?.data ??
      data?.wishlistItems;

  if (!Array.isArray(rows)) {
    throw Error("Unexpected wishlist format");
  }

  return rows.map((item) => {
    const product = item.product ?? item;

    const id =
      item.productId ??
      product.id ??
      item.id;

    if (
      !Number.isSafeInteger(+id) ||
      +id <= 0
    ) {
      throw Error("Invalid product ID");
    }

    return {
      ...product,
      id,
      name: product.name ?? item.productName,
      image: product.image ?? item.productImage,
    };
  });
}

// مزامنة المفضلة المحلية مع حساب المستخدم
export async function syncList(owner) {
  const store = useShelf.getState();

  const local =
    store.shelves[owner]?.wishlist ?? [];

  if (!local.length) return;

  if (active.has(owner)) return;

  active.add(owner);

  try {
    const existing = await loadList();

    for (const item of local) {

      // التأكد من عدم تبديل الحساب أثناء المزامنة
      if (
        account() !== owner ||
        !useAuthStore.getState().token
      ) {
        return;
      }

      if (
        !Number.isSafeInteger(+item.id) ||
        +item.id <= 0
      ) {
        continue;
      }

      // إضافة المنتج إذا لم يكن موجوداً مسبقاً
      if (
        !existing.some(
          (product) => +product.id === +item.id
        )
      ) {
        try {
          result(
            (await auth.post("Wishlist/" + item.id)).data
          );
        } catch {
          // الاحتفاظ بالمنتج محلياً عند فشل المزامنة
          continue;
        }
      }

      // حذف النسخة المحلية بعد نجاح المزامنة فقط
      store.change(
        owner,
        "wishlist",
        (
          useShelf.getState().shelves[owner]?.wishlist ?? []
        ).filter((product) => +product.id !== +item.id)
      );
    }
  } finally {
    active.delete(owner);
  }
}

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
    if(key==="wishlist")toast.success(lang==="ar"?"تم تحديث المفضلة":"Wishlist updated");save(exists ? items.filter((x) => String(x.id) !== String(p.id)) : [...items, p]);
  };
  
  const client = useQueryClient();

  const lang = useLanguageStore(
    (state) => state.language
  );

  // المفضلة تستخدم السيرفر للمستخدم المسجل
  // وتبقى محلية للزائر
  const remote = signed && key === "wishlist";

  const queryKey = [
    "wishlist",
    owner,
    lang
  ];

  const list = useQuery({
    queryKey,
    enabled: remote,

    queryFn: ({ signal }) =>
      loadList(signal),

    retry: false,
  });

  // الحفاظ على العناوين وآخر المشاهدات والمفضلة المحلية
  if (!remote) {
    return {
      items,
      save,
      toggle
    };
  }

  // تنفيذ عمليات القلب والحذف والتفريغ
  async function send(action, product) {

    if (
      account() !== owner ||
      !useAuthStore.getState().token
    ) {
      return false;
    }

    if (active.has(owner)) {
      toast.info(
        lang === "ar"
          ? "انتظري اكتمال المزامنة"
          : "Sync in progress"
      );

      return false;
    }

    active.add(owner);

    try {
      const id = product?.id;

      if (
        action !== "clear" &&
        (
          !Number.isSafeInteger(+id) ||
          +id <= 0
        )
      ) {
        throw Error("Invalid product ID");
      }

      // Toggle لإضافة المنتج أو إزالته
      // DELETE لحذف منتج أو تفريغ المفضلة
      const response =
        action === "toggle"
          ? await auth.post(
              "Wishlist/toggle/" + id
            )
          : await auth.delete(
              "Wishlist/" +
              (action === "clear" ? "clear" : id)
            );

      const data = result(response.data);

      if (
        account() !== owner ||
        !useAuthStore.getState().token
      ) {
        return false;
      }

      // قراءة حالة القلب من استجابة السيرفر
      const isInWishlist =
        data?.isInWishlist ??
        response.data?.isInWishlist;

      if (
        action !== "toggle" ||
        typeof isInWishlist === "boolean"
      ) {
        client.setQueryData(
          queryKey,
          (old = []) => {

            if (action === "clear") {
              return [];
            }

            const rest = old.filter(
              (item) => +item.id !== +id
            );

            return isInWishlist
              ? [product, ...rest]
              : rest;
          }
        );
      }

      // مزامنة العناصر المحلية المتبقية
      const pending =
        useShelf.getState()
          .shelves[owner]?.wishlist ?? [];

      if (pending.length) {
        change(
          owner,
          key,
          action === "clear"
            ? []
            : pending.filter(
                (item) => +item.id !== +id
              )
        );
      }

      if(action==="toggle")toast.success(lang==="ar"?"تم تحديث المفضلة":"Wishlist updated");return true;} catch {toast.error(
        lang === "ar"
          ? "تعذر تحديث المفضلة، راجعي القائمة"
          : "Could not update wishlist. Check the list."
      );

      return false;

    } finally {

      active.delete(owner);

      // تحديث جميع مكونات المفضلة المرتبطة بالحساب
      void client.invalidateQueries({
        queryKey: ["wishlist", owner],
      });
    }
  }

  return {
    items: list.data ?? [],
    loading: list.isPending,
    error: list.isError,

    retry: () => list.refetch(),

    pending: items.length,

    toggle: (product) =>
      send("toggle", product),

    remove: (product) =>
      send("remove", product),

    clear: () =>
      send("clear"),
  };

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
