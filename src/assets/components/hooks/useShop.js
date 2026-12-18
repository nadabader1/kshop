/*
  MAISON | useShop.js

  - هوك مخصص لإدارة عمليات صفحة المنتجات.
  - قراءة معايير البحث والفلترة من الرابط.
  - إدارة ترتيب المنتجات والتصنيفات والأسعار والتقييمات.
  - معالجة تقسيم النتائج إلى صفحات.
  - الحفاظ على اختيارات المستخدم عند تحديث الصفحة.
*/

import { useEffect } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import api from "../../../api/authAxiosInstance.js";
import { useLanguageStore } from "../../../store/languageStore.js";
import { readPages, unwrap } from "./catalogApi.js";

export function optionsFor(product, key) {
  const raw = product[key + "s"] ?? product[key];
  return (Array.isArray(raw) ? raw : [raw])
    .map((value) => (typeof value === "string" ? value : value?.name))
    .filter(Boolean);
}

// قائمة المنتجات لا تحتوي دائماً على الوصف والكمية.
// نقرأ التفاصيل على دفعات ونستخدم نفس ذاكرة React Query الخاصة بصفحة المنتج.
async function enrich(rows, client, language, signal) {
  const result = [];
  for (let start = 0; start < rows.length; start += 5) {
    signal.throwIfAborted();
    const batch = await Promise.all(
      rows.slice(start, start + 5).map(async (item) => {
        const path = "Products/" + encodeURIComponent(item.id);
        const detail = await client.fetchQuery({
          queryKey: ["product", String(item.id), language],
          queryFn: async ({ signal }) =>
            unwrap((await api.get(path, { signal })).data),
        });
        return {
          ...item,
          description: detail?.description ?? item.description,
          quantity: detail?.quantity ?? item.quantity,
        };
      }),
    );
    result.push(...batch);
  }
  return result;
}
const positive = (value) => Number.isSafeInteger(+value) && +value > 0;
export default function useShop() {
  const language = useLanguageStore((s) => s.language);
  const navigate = useNavigate();
  const { categoryId } = useParams();
  const [params, setParams] = useSearchParams();
  // دعم الروابط السابقة التي تستعمل q و sort.
  const [oldSort, oldDir] = (params.get("sort") || "").split("-");
  const sort = params.get("sortBy") ?? oldSort;
  const sortBy = ["price", "name", "rate"].includes(sort) ? sort : "";
  const ascending =
    (params.get("ascending") ?? String(oldDir !== "desc")) !== "false";
  const page = positive(params.get("page")) ? Number(params.get("page")) : 1;
  const limit = [2, 9, 18, 36].includes(+params.get("limit"))
    ? +params.get("limit")
    : 9;
  const category = params.get("categoryId") ?? categoryId ?? "";
  const search = params.get("search") ?? params.get("q") ?? "";
  const term = search.trim().toLocaleLowerCase(language);
  const min = params.get("minPrice") || "",
    max = params.get("maxPrice") || "";
  // تحديد الحد الأدنى للتقييم
  const rating = Number(
    params.get("minRate") ||
    params.get("rate")
  );

  const rate =
    rating > 0 && rating <= 5
      ? rating
      : 0;

  // البحث بالاسم يتم من خلال API
  // البحث بالوصف متاح كخيار إضافي
  const includeDescription =
    params.get("description") === "1";

  const localTerm =
    includeDescription ? term : "";
  const stock = params.get("stock") === "1";
  const facets = ["size", "color", "material"].filter((key) => params.get(key));
  const invalid =
    [min, max].some((v) => !Number.isFinite(+v) || +v < 0) ||
    (max !== "" && +min > +max);
  const filters = new URLSearchParams();
  // إرسال كلمة البحث إلى الباك إند
  if (term && !includeDescription) {
    filters.set("search", search.trim());
  }

  // إرسال الحد الأدنى للتقييم
  if (rate) {
    filters.set("minRate", String(rate));
  }
  if (category) filters.set("categoryId", category);
  if (min !== "") filters.set("minPrice", min);
  if (max !== "") filters.set("maxPrice", max);
  if (sortBy) {
    filters.set("sortBy", sortBy);
    filters.set("ascending", String(ascending));
  }
  // إرسال البراند والقسم الفرعي مع باقي الفلاتر
  for (const key of ["brandId", "subCategoryId"]) {

    const value = params.get(key);

    if (positive(value)) {
      filters.set(key, value);
    }
  }

  const path = filters.size ? "Products?" + filters : "Products";
  const local = Boolean(
    localTerm || stock || rate || facets.length
  );
  const selected = facets.map((key) => [key, params.get(key)]);
  const query = useQuery({
    queryKey: [
      "catalog",
      "shop",
      language,
      path,
      Boolean(localTerm || stock),
      rate,
      selected,
      local ? null : page,
      local ? null : limit,
    ],
    enabled: !invalid,
    queryFn: async ({ signal, client }) => {
      // في التصفح العادي السيرفر مسؤول عن الترتيب والصفحات.
      if (!local) {
        const data = unwrap(
          (await api.get(path, { params: { page, limit }, signal })).data,
        );
        if (!Array.isArray(data?.data)) throw new Error("Invalid product list");
        return {
          rows: data.data,
          total: Number(data.totalCount ?? data.data.length),
        };
      }
      // نفلتر كامل النتائج قبل الترقيم حتى لا نفقد منتجاً من صفحة لاحقة.
      let rows = await readPages(path, signal);
      rows = rows.filter(
        (p) =>
          (!rate || Number(p.rate) >= rate) &&
          selected.every(([key, value]) => optionsFor(p, key).includes(value)),
      );
      if (localTerm || stock) {
        rows = await enrich(
          rows,
          client,
          language,
          signal
        );
      }
      return { rows, total: rows.length };
    },
    select: (data) => {
      if (!local) return data;
      const rows = data.rows.filter(
        (p) =>
          (!stock || Number(p.quantity) > 0) &&
          (!localTerm ||
            [p.name, p.description].some((v) =>
              String(v ?? "")
                .toLocaleLowerCase(language)
                .includes(localTerm),
            )),
      );
      return { rows, total: rows.length };
    },
  });
  const total = query.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / limit));
  const current = Math.min(page, pages);
  const offset = (current - 1) * limit;
  const rows = local
    ? query.data?.rows.slice(offset, offset + limit)
    : query.data?.rows;
  // إذا تغيّر عدد المنتجات نصحّح الصفحة في الرابط أيضاً.
  useEffect(() => {
    if (!query.isSuccess || page <= pages) return;
    const next = new URLSearchParams(params);
    next.set("page", String(pages));
    setParams(next, { replace: true });
  }, [query.isSuccess, page, pages, params, setParams]);
  function change(values, replace = false) {
    const next = new URLSearchParams(params);
    // إزالة الفلاتر التابعة للتصنيف السابق عند تغييره
    if ("categoryId" in values) {
      next.delete("brandId");
      next.delete("subCategoryId");
    }

    next.delete("focus");
    next.delete("q");
    next.delete("sort");
    next.delete("minRate");
    const state = {
      search,
      rate: rate || "",
      sortBy,
      ascending: sortBy ? String(ascending) : "",
      categoryId: category,
      limit,
      page: 1,
      ...values,
    };
    for (const [key, value] of Object.entries(state)) {
      if (value === "" || value == null) next.delete(key);
      else next.set(key, String(value));
    }
    if (categoryId) {
      navigate("/shop?" + next, { replace });
      return;
    }
    setParams(next, { replace });
  }
  return {
    query,
    params,
    change,
    category,
    search,
    includeDescription,
    min,
    max,
    rate,
    stock,
    sortBy,
    ascending,
    limit,
    current,
    pages,
    offset,
    total,
    rows: rows ?? [],
    invalid,
  };
}
