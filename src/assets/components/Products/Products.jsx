/*
  MAISON | Products.jsx

  - صفحة عرض المنتجات الرئيسية.
  - ربط البحث والفلاتر والترتيب بقائمة المنتجات.
  - التحكم بطريقة العرض وعدد المنتجات في كل صفحة.
  - عرض النتائج المناسبة لاختيارات المستخدم.
*/

import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Pagination, Switch, Rating } from "@mui/material";
import { ViewList, GridView, ViewColumn, Tune } from "@mui/icons-material";
import { useText, useResource } from "../hooks/catalogApi.js";
import { useCategories } from "../hooks/useCategories.jsx";
import { useProducts } from "../hooks/UseProducts.jsx";
import useShop, { optionsFor } from "../hooks/useShop.js";
import { ProductCard } from "./ProductCard.jsx";
import { Status } from "../../../layouts/MainLayout.jsx";
import "./shop.css";

export default function Products() {
  const t = useText();
  const shop = useShop();
  const [expanded, setExpanded] = useState(false);
  const categories = useCategories();
  const catalog = useProducts();
  const navigate = useNavigate();

  const {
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
    total,
    offset,
    rows,
    query,
    invalid,
  } = shop;
  const view = params.get("view") || "grid";
  const reset = () => navigate("/shop");
  const groups = [
    ["size", t("Size")],
    ["color", t("Color")],
    ["material", t("Material")],
  ];
  const categoryName =
    categories.data?.find((c) => String(c.id) === category)?.name ?? category;
  // جلب البراندات حسب التصنيف المختار
  const suffix = category
    ? "?categoryId=" + encodeURIComponent(category)
    : "";

  const brands = useResource(
    "brands",
    "Brands" + suffix
  );

  // جلب الأقسام الفرعية عند اختيار تصنيف
  const subs = useResource(
    "subs",
    "SubCategories" + suffix,
    false,
    !!category
  );

  const extra = [
    [
      "brandId",
      t("Brand", "العلامة التجارية"),
      brands,
    ],

    ...(category
      ? [[
          "subCategoryId",
          t("Subcategory", "القسم الفرعي"),
          subs,
        ]]
      : []),
  ];

  const chips = [

    ...extra.map(([key, label, query]) => [
      key,

      params.get(key) &&
        (
          query.data?.find(
            (item) =>
              String(item.id) === params.get(key)
          )?.name || label
        ),
    ]),
    ["search", search],
    ["categoryId", categoryName],
    ["minPrice", min && t("Minimum price") + " " + min],
    ["maxPrice", max && t("Maximum price") + " " + max],
    ["rate", rate ? rate + " ★ +" : ""],
    ["stock", stock ? t("In stock only") : ""],
    ...groups.map(([key, label]) => [
      key,
      params.get(key) && label + " · " + params.get(key),
    ]),
  ].filter(([, label]) => label);
  const ceiling = (catalog.data ?? []).reduce(
    (value, p) => Math.max(value, Number(p.price) || 0),
    Math.max(Number(max) || 0, Number(min) || 0, 1),
  );
  const sorts = [
    ["", t("Featured")],
    ["price-true", t("Price ↑")],
    ["price-false", t("Price ↓")],
    ["name-true", t("Name A–Z")],
    ["name-false", t("Name Z–A")],
    ["rate-false", t("Rating ↓")],
    ["rate-true", t("Rating ↑")],
  ];
  return (
    <div className="shop-page">
      <div className="shop-title">
        <div className="wrap">
          <Link to="/">{t("Home")}</Link> / {t("Shop")}
          <small className="eyebrow">
            {t("Collection edition", "مختارات المتجر")}
          </small>
          <div className="heading">
            <h1>{t("All Products")}</h1>
            {query.isSuccess && !invalid && (
              <span>
                ● {total} {t("results")}
              </span>
            )}
          </div>
        </div>
      </div>
      <div className="wrap shop-layout">
        <button
          className="outline shop-toggle"
          aria-expanded={expanded}
          aria-controls="shop-filters"
          onClick={() => setExpanded(!expanded)}
        >
          <Tune /> {t("Filters")} {expanded ? "−" : "+"}
        </button>
        <aside
          id="shop-filters"
          className={expanded ? "shop-filters expanded" : "shop-filters"}
        >
          <div className="heading">
            <strong>
              <Tune fontSize="small" /> {t("Filters")}
            </strong>
            <button onClick={reset}>{t("Clear all")}</button>
          </div>
          <details open>
            <summary>{t("Category")}</summary>
            <Status query={categories} />
            {categories.data?.map((c) => (
              <label className="check" key={c.id}>
                <input
                  type="checkbox"
                  checked={category === String(c.id)}
                  onChange={(e) =>
                    change({ categoryId: e.target.checked ? c.id : "" })
                  }
                />
                {c.name}
                {c.productCount != null && <small>{c.productCount}</small>}
              </label>
            ))}
          </details>
          {/* فلاتر البراند والقسم الفرعي */}
          {extra.map(([key, label, query]) => (
            <label
              key={key}
              style={{
                display: "grid",
                gap: 6,
                marginBlock: 14,
              }}
            >
              {label}

              <select
                style={{
                  width: "100%",
                  minWidth: 0,
                }}

                value={params.get(key) || ""}

                onChange={(event) =>
                  change({
                    [key]: event.target.value,
                  })
                }
              >

                <option value="">
                  {t("All", "الكل")}
                </option>

                {(query.data ?? []).map((item) => (
                  <option
                    value={item.id}
                    key={item.id}
                  >
                    {item.name} ({item.productsCount})
                  </option>
                ))}

              </select>

              {query.isError && (
                <span role="alert">
                  {t(
                    "Could not load options",
                    "تعذر تحميل الخيارات"
                  )}
                </span>
              )}

            </label>
          ))}

          <details open>
            <summary>{t("Price range", "نطاق السعر")}</summary>
            <input
              type="range"
              aria-label={t("Maximum price") + " USD"}
              min="0"
              max={ceiling}
              step="0.01"
              value={max || ceiling}
              onChange={(e) => change({ maxPrice: e.target.value }, true)}
            />
            <div className="twocol">
              {[
                ["minPrice", min, t("Minimum price")],
                ["maxPrice", max, t("Maximum price")],
              ].map(([key, value, label]) => (
                <label key={key}>
                  {label}
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="$"
                    value={value}
                    onChange={(e) => change({ [key]: e.target.value }, true)}
                  />
                </label>
              ))}
            </div>
          </details>
          {/* إظهار خصائص المنتج المتوفرة فقط، مثل المقاس واللون والخامة. */}
          {groups.map(([key, label]) => {
            const choices = [
              ...new Set(
                (catalog.data ?? []).flatMap((p) => optionsFor(p, key)),
              ),
            ];
            return choices.length ? (
              <details open key={key}>
                <summary>{label}</summary>
                <div className="shop-options">
                  {choices.map((value) => (
                    <button
                      key={value}
                      aria-pressed={params.get(key) === value}
                      onClick={() =>
                        change({
                          [key]: params.get(key) === value ? "" : value,
                        })
                      }
                    >
                      {value}
                    </button>
                  ))}
                </div>
              </details>
            ) : null;
          })}
          <details open>
            <summary>{t("Rating")}</summary>
            {[5, 4, 3, 2, 1].map((n) => (
              <button
                className="shop-rate"
                key={n}
                aria-pressed={rate === n}
                aria-label={n + " " + t("and up", "فأعلى")}
                onClick={() => change({ rate: rate === n ? "" : n })}
              >
                <Rating size="small" readOnly value={n} />
                {t("and up", "فأعلى")}
              </button>
            ))}
          </details>
          <label className="check">
            {t("In stock only")}
            <Switch
              checked={stock}
              onChange={(e) => change({ stock: e.target.checked ? "1" : "" })}
            />
          </label>
        </aside>
        <section>
          <input
            type="search"
            autoFocus={params.get("focus") === "search"}
            aria-label={t("Search")}
            placeholder={includeDescription
              ? t("Search names or descriptions")
              : t("Search by name", "ابحثي باسم المنتج")}
            value={search}
            onChange={(e) => change({ search: e.target.value }, true)}
          />
          {/* البحث داخل وصف المنتج بشكل اختياري */}
          <label className="check">
            <input
              type="checkbox"
              checked={includeDescription}
              onChange={(event) =>
                change({
                  description: event.target.checked ? "1" : ""
                })
              }
            />

            {t(
              "Include descriptions",
              "البحث في الوصف أيضًا"
            )}
          </label>
          {chips.length > 0 && (
            <div className="filter-chips">
              {chips.map(([key, label]) => (
                <button
                  key={key}
                  onClick={() => change({ [key]: "" })}
                  aria-label={t("Remove") + " " + label}
                >
                  {label} ×
                </button>
              ))}
              <button onClick={reset}>{t("Clear all")}</button>
            </div>
          )}
          <div className="shop-tools">
            <span role="status">
              {query.isSuccess && !invalid && total > 0 && (
                <>
                  <bdi>
                    {offset + 1}–{offset + rows.length} / {total}
                  </bdi>{" "}
                  {t("results")}
                </>
              )}
            </span>
            <label>
              {t("Sort by")}
              <select
                value={sortBy ? sortBy + "-" + ascending : ""}
                onChange={(e) => {
                  const [field, direction] = e.target.value.split("-");
                  change({ sortBy: field, ascending: direction });
                }}
              >
                {sorts.map(([key, label]) => (
                  <option key={key} value={key}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {t("Per page", "لكل صفحة")}
              <select
                value={limit}
                onChange={(e) => change({ limit: e.target.value })}
              >
                {[2, 9, 18, 36].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
            <div className="shop-options">
              {[
                ["two", ViewColumn, t("Two columns", "عمودان")],
                ["grid", GridView, t("Grid", "شبكة")],
                ["list", ViewList, t("List", "قائمة")],
              ].map(([key, Icon, label]) => (
                <button
                  key={key}
                  aria-label={label}
                  aria-pressed={view === key}
                  onClick={() => change({ view: key, page: current })}
                >
                  <Icon fontSize="small" />
                </button>
              ))}
            </div>
          </div>
          {invalid ? (
            <p role="alert">
              {t(
                "Check both prices. The minimum must be between zero and the maximum.",
                "راجعي السعرين. الحد الأدنى يبدأ من صفر ولا يتجاوز الحد الأعلى.",
              )}
            </p>
          ) : (
            <>
              <Status query={query} />
              {query.isSuccess && !total && (
                <div className="empty">
                  <h2>{t("No matching products.")}</h2>
                  <button className="primary" onClick={reset}>
                    {t("Clear all")}
                  </button>
                </div>
              )}
              <div className={"catalog-grid shop-" + view}>
                {rows.map((p) => (
                  <ProductCard key={p.id} p={p} />
                ))}
              </div>
              {pages > 1 && (
                <Pagination
                  count={pages}
                  page={current}
                  shape="rounded"
                  color="primary"
                  onChange={(_, page) => {
                    change({ page });
                    window.scrollTo(0, 0);
                  }}
                />
              )}
            </>
          )}
        </section>
      </div>
    </div>
  );
}
