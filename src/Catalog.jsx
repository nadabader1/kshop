/*
  MAISON | Catalog.jsx

  - تجميع واجهات تصفح الكتالوج والمنتجات.
*/

import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import Rating from "@mui/material/Rating";
import { api, auth, unwrap, useCatalog, useData, useCartAction, imageUrl, money } from "./api.js";
import { useStore, useList, toggleFavorite } from "./store.js";
import { ErrorText, Field, Photo, ProductCard, Status } from "./ui.jsx";

const groups = ["clothing", "accessories", "shoes", "bags"];
const featured = [
  ["blazer", "clothing"], ["dress", "clothing"],
  ["tote", "bags"], ["mule", "shoes"],
];

export function Home() {
  const { t, i18n } = useTranslation();
  const products = useCatalog();
  const categories = useCatalog("Categories");
  const [joined, setJoined] = useState(false);

  // إذا التصنيف موجود في الباك إند، افتحي منتجاته الحقيقية.
  // صور المجموعات الأخرى بتفتح صفحة المجموعة من التصميم.
  function categoryLink(key) {
    const titles = [key, t(key), i18n.getFixedT("ar")(key)];
    const found = categories.data?.find((c) =>
      titles.some((title) => title.toLowerCase() === c.name?.toLowerCase())
    );
    return found ? `/categories/${found.id}/products` : `/collections/${key}`;
  }

  return (
    <>
      <section className="wrap hero">
        <div>
          <small>{t("campaign")}</small>
          <h1>{t("heroTitle")}</h1>
          <p>{t("heroText")}</p>
          <div className="actions">
            <Link className="primary" to="/shop">{t("shopNow")}</Link>
            <a className="outline" href="#collections">{t("explore")}</a>
          </div>
        </div>
        <figure>
          <Photo name="hero" alt={t("linen")} priority />
          <figcaption>● {t("linen")}</figcaption>
        </figure>
      </section>

      <section id="collections" className="section">
        <div className="wrap">
          <h2>{t("categories")}</h2>
          <div className="four">
            {groups.map((key) => (
              <Link className="tile" key={key} to={categoryLink(key)}>
                <Photo name={key} alt={t(key)} /><span>{t(key)} ↗</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section"><div className="wrap">
        <div className="heading"><h2>{t("season")}</h2><Link to="/shop">{t("viewAll")} ↗</Link></div>
        <div className="four">
          {featured.map(([piece, group]) => (
            <Link className="tile seasonal" key={piece} to={`/collections/${group}?piece=${piece}`}>
              <Photo name={piece} alt={t(piece)} /><small>{t(group)}</small><span>{t(piece)}</span>
            </Link>
          ))}
        </div>
        <h2 className="subhead">{t("available")}</h2>
        <Status query={products} />
        <div className="four">{products.data?.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} />)}</div>
      </div></section>

      <section className="section"><div className="wrap">
        <h2>{t("testimonials")}</h2>
        <div className="three">
          {[
            ["Elena Vance", "New York", "The linen feels light and the cut is beautiful.", "الكتان خفيف والقصّة جميلة."],
            ["Marcus Lindqvist", "Stockholm", "Beautiful tailoring and thoughtful details.", "خياطة متقنة وتفاصيل مدروسة."],
            ["Chloe Dupuis", "Paris", "The fit was true to size on the first try.", "المقاس مناسب من أول تجربة."],
          ].map(([name, city, en, ar]) => (
            <article className="quote" key={name}>
              <b>★★★★★</b><p>{i18n.language === "ar" ? ar : en}</p><hr /><small>{name} · {city}</small>
            </article>
          ))}
        </div>
      </div></section>

      <section className="newsletter">
        <h2>{t("community")}</h2><p>{t("communityText")}</p>
        <form onSubmit={(e) => {
          e.preventDefault();
          localStorage.setItem("maison.newsletter", e.currentTarget.email.value);
          setJoined(true);
        }}>
          <input name="email" type="email" required aria-label={t("email")} placeholder={t("email")} />
          <button className="primary">{t("join")}</button>
        </form>
        {joined && <p role="status">{t("saved")}</p>}
      </section>
    </>
  );
}

export function Shop() {
  const { t, i18n } = useTranslation();
  const { categoryId } = useParams();
  const [params, setParams] = useSearchParams();
  const nav = useNavigate();
  const list = useCatalog(categoryId ? `Products/category/${encodeURIComponent(categoryId)}` : "Products");
  const cats = useCatalog("Categories");
  const search = (params.get("q") ?? "").trim().toLowerCase();
  const stockOnly = params.get("stock") === "1";

  // وصف المنتج والكمية ممكن يرجعوا من تفاصيل المنتج فقط.
  // بنطلبهم عند البحث أو فلتر المخزون، بستة طلبات كحد أقصى في كل دفعة.
  const details = useQuery({
    queryKey: ["search-details", i18n.language, list.data?.map((p) => p.id)],
    enabled: Boolean((search || stockOnly) && list.data?.length),
    queryFn: async ({ signal }) => {
      const result = {};
      for (let i = 0; i < list.data.length; i += 6) {
        await Promise.all(list.data.slice(i, i + 6).map(async (p) => {
          result[p.id] = unwrap((await api.get(`Products/${p.id}`, { signal })).data);
        }));
      }
      return result;
    },
  });

  function change(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== "page") next.delete("page");
    setParams(next, { replace: true });
  }

  const facets = ["size", "color", "material"];
  function options(p, key) {
    const raw = p[key + "s"] ?? p[key];
    return (Array.isArray(raw) ? raw : [raw]).filter((v) => typeof v === "string");
  }

  const rows = (list.data ?? []).filter((p) => {
    const detail = details.data?.[p.id];
    const text = `${p.name ?? ""} ${p.description ?? ""} ${detail?.description ?? ""}`.toLowerCase();
    return text.includes(search) &&
      (!params.get("min") || p.price >= Number(params.get("min"))) &&
      (!params.get("max") || p.price <= Number(params.get("max"))) &&
      (!params.get("rate") || Number(p.rate) >= Number(params.get("rate"))) &&
      (!stockOnly || Number(p.quantity ?? detail?.quantity) > 0) &&
      facets.every((key) => !params.get(key) || options(p, key).includes(params.get(key)));
  });

  // filter أنشأت مصفوفة جديدة، فترتيبها ما بغيّر نسخة React Query الأصلية.
  switch (params.get("sort")) {
    case "priceAsc": rows.sort((a, b) => a.price - b.price); break;
    case "priceDesc": rows.sort((a, b) => b.price - a.price); break;
    case "rating": rows.sort((a, b) => (b.rate ?? 0) - (a.rate ?? 0)); break;
    case "name": rows.sort((a, b) => (a.name ?? "").localeCompare(b.name ?? "", i18n.language)); break;
  }

  const pages = Math.max(1, Math.ceil(rows.length / 9));
  const page = Math.min(pages, Math.max(1, parseInt(params.get("page")) || 1));

  return <section className="wrap page">
    <small>MAISON / {t("shop")}</small><h1>{t("products")}</h1>
    <div className="shop-layout">
      <aside className="panel stack">
        <div className="heading"><h3>{t("filters")}</h3><Link to="/shop">{t("clear")}</Link></div>
        <label>{t("category")}
          <select value={categoryId ?? ""} onChange={(e) => nav(e.target.value ? `/categories/${e.target.value}/products` : "/shop")}>
            <option value="">{t("all")}</option>
            {cats.data?.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </label>
        {[["min", "minimum"], ["max", "maximum"]].map(([key, label]) =>
          <Field key={key} label={t(label)} type="number" min="0" value={params.get(key) ?? ""} onChange={(e) => change(key, e.target.value)} />)}
        <label>{t("rating")}
          <select value={params.get("rate") ?? ""} onChange={(e) => change("rate", e.target.value)}>
            <option value="">{t("all")}</option>
            {[4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★ +</option>)}
          </select>
        </label>
        {facets.map((key) => {
          const values = [...new Set((list.data ?? []).flatMap((p) => options(p, key)))];
          if (!values.length) return null;
          return <label key={key}>{t(key)}
            <select value={params.get(key) ?? ""} onChange={(e) => change(key, e.target.value)}>
              <option value="">{t("all")}</option>{values.map((v) => <option key={v}>{v}</option>)}
            </select>
          </label>;
        })}
        <label><input type="checkbox" checked={stockOnly} onChange={(e) => change("stock", e.target.checked ? "1" : "")} /> {t("stock")}</label>
      </aside>

      <div>
        <div className="actions">
          <input placeholder={t("search")} aria-label={t("search")} autoFocus={params.has("focus")}
            value={params.get("q") ?? ""} onChange={(e) => change("q", e.target.value)} />
          <select aria-label={t("sort")} value={params.get("sort") ?? "featured"} onChange={(e) => change("sort", e.target.value)}>
            {["featured", "priceAsc", "priceDesc", "rating", "name"].map((k) => <option key={k} value={k}>{t(k)}</option>)}
          </select>
        </div>
        <Status query={list} /><ErrorText error={details.error} />
        <p>{rows.length} {t("results")}</p>
        <div className="three">{rows.slice((page - 1) * 9, page * 9).map((p) => <ProductCard key={p.id} product={p} />)}</div>
        {pages > 1 && <div className="actions">
          <button disabled={page === 1} onClick={() => change("page", String(page - 1))}>{t("previous")}</button>
          <span>{page} / {pages}</span>
          <button disabled={page === pages} onClick={() => change("page", String(page + 1))}>{t("next")}</button>
        </div>}
      </div>
    </div>
  </section>;
}

export function Product() {
  const { id } = useParams();
  // key يرجّع الصورة والكمية لوضع البداية عند فتح منتج مختلف.
  return <ProductDetails key={id} id={id} />;
}

function ProductDetails({ id }) {
  const { t } = useTranslation();
  const query = useData(`Products/${encodeURIComponent(id)}`);
  const catalog = useCatalog();
  const p = query.data;
  const session = useStore((s) => s.session);
  const saved = useList("wishlist").some((x) => String(x.id) === String(id));
  const cart = useCartAction();
  const nav = useNavigate();
  const cache = useQueryClient();
  const [index, setIndex] = useState(0);
  const [count, setCount] = useState(1);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");

  const review = useMutation({
    mutationFn: () => auth.post(`Products/${id}/reviews`, { Rating: rating, Comment: comment.trim() }),
    onSuccess: () => {
      setRating(0); setComment("");
      cache.invalidateQueries({ queryKey: ["data", `Products/${id}`] });
      cache.invalidateQueries({ queryKey: ["catalog"] });
    },
  });

  useEffect(() => {
    if (p) useStore.getState().updateList("recent", (items) =>
      [p, ...items.filter((x) => String(x.id) !== String(p.id))].slice(0, 8)
    );
  }, [p, session?.owner]);

  if (!p) return <section className="wrap page"><Status query={query} />{query.isSuccess && t("empty")}</section>;

  const photos = [p.image, ...(p.subImages ?? []).map((v) =>
    typeof v === "string" ? v : v.image ?? v.url)].map(imageUrl).filter(Boolean);
  const login = () => nav("/login", { state: { from: `/products/${id}` } });

  return <section className="wrap page">
    <Link to="/shop">‹ {t("shop")}</Link>
    <div className="split product-detail">
      <div>
        {photos.length > 0 && <img className="detail-photo" src={photos[index] ?? photos[0]} alt={p.name ?? ""} />}
        <div className="thumbs">{photos.map((src, i) =>
          <button key={src + i} onClick={() => setIndex(i)} aria-label={String(i + 1)}><img src={src} alt="" /></button>)}</div>
      </div>
      <div>
        <small>MAISON</small><h1>{p.name}</h1><p>★ {p.rate ?? "—"}</p><h2>{money(p.price)}</h2><hr />
        <Field label={t("quantity")} type="number" min="1" max={p.quantity} value={count} onChange={(e) => setCount(e.target.value)} />
        <div className="stack">
          <button className="primary" disabled={cart.isPending || !Number.isInteger(+count) || +count < 1 || (p.quantity != null && +count > p.quantity)}
            onClick={() => session ? cart.mutate({ type: "add", id: p.id, count: +count }) : login()}>{t("addBag")}</button>
          <button className="outline" onClick={() => toggleFavorite(p)}>{saved ? "♥" : "♡"} {t(saved ? "unsave" : "saveItem")}</button>
          <ErrorText error={cart.error} />{cart.isSuccess && <Link to="/cart">{t("bag")} →</Link>}
        </div>
        <details open><summary>{t("details")}</summary><p>{p.description}</p></details>
      </div>
    </div>
    <section className="section">
      <h2>{t("reviews")}</h2>
      {(p.reviews ?? []).map((r, i) => <p key={r.id ?? i}>★ {r.rating} · {r.comment}</p>)}
      <form className="stack narrow" onSubmit={(e) => {
        e.preventDefault(); if (session) review.mutate(); else login();
      }}>
        <Rating value={rating} onChange={(_, value) => setRating(value ?? 0)} />
        <textarea required aria-label={t("comment")} placeholder={t("comment")} value={comment} onChange={(e) => setComment(e.target.value)} />
        <button className="primary" disabled={!rating || !comment.trim() || review.isPending}>{t("sendReview")}</button>
        <ErrorText error={review.error} />{review.isSuccess && <p>{t("saved")}</p>}
      </form>
    </section>
    <h2>{t("related")}</h2><div className="four">{catalog.data?.filter((x) => String(x.id) !== String(id)).slice(0, 4).map((x) =>
      <ProductCard key={x.id} product={x} />)}</div>
  </section>;
}

export function Editorial({ kind }) {
  const { t } = useTranslation();
  const { slug } = useParams();
  const [params] = useSearchParams();
  if (kind === "contact") return <section className="wrap page">
    <h1>{t("care")}</h1><div className="actions"><Link to="/account/orders">{t("orders")}</Link><Link to="/forgot-password">{t("forgot")}</Link></div>
  </section>;
  if (kind === "collection" && !groups.includes(slug)) return <section className="wrap page"><h1>{t("missing")}</h1></section>;
  const piece = featured.find(([k, group]) => k === params.get("piece") && group === slug)?.[0];
  const name = piece ?? slug ?? "about";
  return <section className="wrap hero">
    <div><small>MAISON ATELIER</small><h1>{t(name)}</h1><p>{t("aboutText")}</p><Link className="primary" to="/shop">{t("shopNow")}</Link></div>
    <figure><Photo name={piece ?? slug ?? "atelier"} alt={t(name)} /></figure>
  </section>;
}