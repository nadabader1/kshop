/*
  MAISON | Shop.jsx

  - تنظيم عرض المنتجات وأدوات التحكم بالنتائج.
*/

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { api, unwrap } from "../api/client";
import { useList } from "./hooks";
import { ProductCard, Status } from "./Shared";
import { useShopStore, useText } from "./store";

function choices(product, field) {
  const value = product[`${field}s`] ?? product[field];
  return (Array.isArray(value) ? value : [value]).filter((v) => typeof v === "string");
}

export default function Shop() {
  const t = useText();
  const language = useShopStore((s) => s.language);
  const { categoryId } = useParams();
  const [params, setParams] = useSearchParams();
  const [columns, setColumns] = useState(3);

  const category = categoryId || params.get("categoryId") || "";
  const search = (params.get("q") || "").trim().toLowerCase();
  const min = params.get("minPrice") || "";
  const max = params.get("maxPrice") || "";
  const rate = params.get("rate") || "";
  const stockOnly = params.get("stock") === "1";
  const sort = params.get("sort") || "featured";

  const cats = useList("Categories");
  const products = useList(category ? `Products/category/${encodeURIComponent(category)}` : "Products");
  const rows = products.data || [];

  const details = useQuery({
    queryKey: ["catalog-details", language, category, rows.map((p) => p.id)],
    enabled: Boolean((search || stockOnly) && rows.length),
    queryFn: async ({ signal }) => {
      const result = {};
      for (let start = 0; start < rows.length; start += 6) {
        await Promise.all(rows.slice(start, start + 6).map(async (p) => {
          const { data } = await api.get(`Products/${p.id}`, { signal });
          const item = unwrap(data);
          result[p.id] = { description: item?.description, quantity: item?.quantity };
        }));
      }
      return result;
    },
  });

  function change(key, value) {
    const next = new URLSearchParams(params);
    if (value === "") next.delete(key);
    else next.set(key, String(value));
    if (key !== "page") next.delete("page");
    setParams(next, { replace: key === "q" });
  }

  const facets = ["size", "color", "material"];

  const filtered = rows.filter((p) => {
    const description = p.description || details.data?.[p.id]?.description || "";
    return (
      (!search || `${p.name || ""} ${description}`.toLowerCase().includes(search)) &&
      (!min || Number(p.price) >= Number(min)) &&
      (!max || Number(p.price) <= Number(max)) &&
      (!rate || Number(p.rate) >= Number(rate)) &&
      (!stockOnly || Number(p.quantity ?? details.data?.[p.id]?.quantity) > 0) &&
      facets.every((key) => !params.get(key) || choices(p, key).includes(params.get(key)))
    );
  });

  if (sort !== "featured") {
    const [key, direction] = sort.split("-");
    filtered.sort((a, b) => {
      const value = key === "name"
        ? String(a.name).localeCompare(String(b.name), language)
        : Number(a[key]) - Number(b[key]);
      return direction === "desc" ? -value : value;
    });
  }

  const size = 9;
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const current = Math.min(pages, Math.max(1, parseInt(params.get("page"), 10) || 1));

  return (
    <div className="wrap page">
      <small className="eyebrow">{t("home")} / {t("shop")}</small>
      <h1>{t("allProducts")}</h1>

      <div className="shop-layout">
        <aside className="panel stack">
          <div className="heading"><h3>{t("filters")}</h3><Link to="/shop">{t("clear")}</Link></div>

          <label>{t("category")}
            <select value={category} disabled={Boolean(categoryId)} onChange={(e) => change("categoryId", e.target.value)}>
              <option value="">{t("all")}</option>
              {cats.data?.map((c) => <option value={c.id} key={c.id}>{c.name}</option>)}
            </select>
          </label>

          <label>{t("minPrice")}<input type="number" min="0" value={min} onChange={(e) => change("minPrice", e.target.value)} /></label>
          <label>{t("maxPrice")}<input type="number" min="0" value={max} onChange={(e) => change("maxPrice", e.target.value)} /></label>
          {min && max && Number(min) > Number(max) && <p role="alert">{t("priceError")}</p>}

          <label>{t("rating")}
            <select value={rate} onChange={(e) => change("rate", e.target.value)}>
              <option value="">{t("all")}</option>
              {[5, 4, 3, 2, 1].map((n) => <option value={n} key={n}>{n} ★ +</option>)}
            </select>
          </label>

          {facets.map((key) => {
            const values = [...new Set(rows.flatMap((p) => choices(p, key)))];
            if (!values.length) return null;

            return (
              <label key={key}>{t(key)}
                <select value={params.get(key) || ""} onChange={(e) => change(key, e.target.value)}>
                  <option value="">{t("all")}</option>
                  {values.map((v) => <option key={v}>{v}</option>)}
                </select>
              </label>
            );
          })}

          <label className="check">
            <input type="checkbox" checked={stockOnly} onChange={(e) => change("stock", e.target.checked ? "1" : "")} />
            {t("stockOnly")}
          </label>
        </aside>

        <section>
          <div className="toolbar">
            <input autoFocus={params.get("focus") === "search"} aria-label={t("search")}
              placeholder={t("searchPlaceholder")} value={params.get("q") || ""}
              onChange={(e) => change("q", e.target.value)} />

            <select aria-label={t("sort")} value={sort} onChange={(e) => change("sort", e.target.value)}>
              {[
                ["featured", "defaultSort"], ["name-asc", "nameAsc"], ["name-desc", "nameDesc"],
                ["price-asc", "priceAsc"], ["price-desc", "priceDesc"],
                ["rate-desc", "rateDesc"], ["rate-asc", "rateAsc"],
              ].map(([v, label]) => <option key={v} value={v}>{t(label)}</option>)}
            </select>

            <button className="outline" aria-label={t("grid")} onClick={() => setColumns(columns === 3 ? 2 : 3)}>▦</button>
          </div>

          <Status query={products} />
          {Boolean(search || stockOnly) && rows.length > 0 && <Status query={details} />}
          {products.isSuccess && <p>{filtered.length} {t("results")}</p>}

          <div className={columns === 3 ? "three-grid catalog" : "two-grid"}>
            {filtered.slice((current - 1) * size, current * size).map((p) => <ProductCard key={p.id} product={p} />)}
          </div>

          {products.isSuccess && !filtered.length && <p>{t("noProducts")}</p>}
          {pages > 1 && <div className="actions">
            <button className="outline" disabled={current === 1} onClick={() => change("page", current - 1)}>{t("previous")}</button>
            <span>{current} / {pages}</span>
            <button className="outline" disabled={current === pages} onClick={() => change("page", current + 1)}>{t("next")}</button>
          </div>}
        </section>
      </div>
    </div>
  );
}