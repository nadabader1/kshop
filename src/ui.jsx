/*
  MAISON | ui.jsx

  - تجميع عناصر واجهة المستخدم المشتركة.
  - إعادة استخدام البطاقات والحقول ورسائل الحالة.
*/

import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useStore, useList, toggleFavorite } from "./store.js";
import { cartRows, imageUrl, money, useData } from "./api.js";

// صور التصميم موجودة في public/maison. لو أضفتِ hero@2x.jpg
// أو نسخة @2x لأي صورة، المتصفح بيقدر يختار النسخة الأعلى دقة.
const largePhotos = import.meta.glob("/public/maison/*@2x.jpg");

export function Photo({ name, alt = "", priority = false }) {
  const src = `/maison/${name}.jpg`;
  const large = `/maison/${name}@2x.jpg`;

  return (
    <img
      src={src}
      srcSet={largePhotos[`/public${large}`] ? `${src} 1x, ${large} 2x` : undefined}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
    />
  );
}

export function Field({ label, ...inputProps }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input {...inputProps} />
    </label>
  );
}

export function ErrorText({ error }) {
  const { t } = useTranslation();
  if (!error) return null;

  const data = error.response?.data;
  const validation = Object.values(data?.errors ?? {}).flat().filter(
    (message) => typeof message === "string"
  );
  const message =
    typeof data?.message === "string" ? data.message : validation.join(" ");

  return <p role="alert" className="error">{message || t("error")}</p>;
}

export function Status({ query }) {
  const { t } = useTranslation();
  if (query.isPending) return <p role="status">{t("loading")}</p>;
  if (!query.isError) return null;

  return (
    <div>
      <ErrorText error={query.error} />
      <button className="outline" onClick={() => query.refetch()}>{t("retry")}</button>
    </div>
  );
}

export function Preferences() {
  const { i18n, t } = useTranslation();
  const mode = useStore((s) => s.mode);
  const toggleMode = useStore((s) => s.toggleMode);

  return (
    <>
      <button className="icon" onClick={() => i18n.changeLanguage(i18n.language === "ar" ? "en" : "ar")}>
        {i18n.language === "ar" ? "EN" : "ع"}
      </button>
      <button className="icon" aria-label={t("theme")} onClick={toggleMode}>
        {mode === "dark" ? "☀" : "☾"}
      </button>
    </>
  );
}

export function ProductCard({ product }) {
  const { t } = useTranslation();
  const favorites = useList("wishlist");
  const saved = favorites.some((p) => String(p.id) === String(product.id));
  const src = imageUrl(product.image);

  return (
    <article className="product-card">
      <Link to={`/products/${product.id}`}>
        <div className="product-photo">
          {src && <img src={src} alt={product.name ?? ""} loading="lazy" />}
        </div>
        <div className="card-body">
          <small>MAISON</small>
          <h3>{product.name}</h3>
          <strong>{money(product.price)}</strong>
        </div>
      </Link>
      <button
        className="heart"
        aria-pressed={saved}
        aria-label={t(saved ? "unsave" : "saveItem")}
        onClick={() => toggleFavorite(product)}
      >
        {saved ? "♥" : "♡"}
      </button>
    </article>
  );
}

export function Layout() {
  const { t } = useTranslation();
  const { pathname, hash } = useLocation();
  const [menu, setMenu] = useState(false);
  const cart = useData("Carts", true);
  const count = cartRows(cart.data).reduce((sum, row) => sum + row.count, 0);

  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);

  return (
    <>
      <header>
        <div className="wrap mast">
          <Link className="brand" to="/">MAISON</Link>
          <nav className={menu ? "navigation open" : "navigation"}>
            {[
              ["/", "home"], ["/shop", "shop"], ["/#collections", "collections"],
              ["/about", "about"], ["/contact", "contact"],
            ].map(([url, key]) => (
              <NavLink key={key} end to={url} onClick={() => setMenu(false)}>{t(key)}</NavLink>
            ))}
          </nav>
          <div className="tools">
            <Link className="icon" to="/shop?focus=search" aria-label={t("search")}>⌕</Link>
            <Link className="icon" to="/wishlist" aria-label={t("wishlist")}>♡</Link>
            <Link to="/account" className="tool-link">{t("account")}</Link>
            <Link to="/cart" className="tool-link">{t("bag")}{count > 0 && <b className="badge">{count}</b>}</Link>
            <Preferences />
            <button className="icon mobile" aria-label={t("menu")} aria-expanded={menu} onClick={() => setMenu(!menu)}>☰</button>
          </div>
        </div>
      </header>

      {/* الراوتر بعرض الصفحة الحالية داخل Outlet، والهيدر والفوتر بيضلّوا مشتركين. */}
      <main><Outlet /></main>

      <footer>
        <div className="wrap four footer-grid">
          <div><strong className="brand">MAISON</strong><p>{t("aboutText")}</p></div>
          <div><b>{t("shop")}</b><Link to="/shop">{t("products")}</Link><Link to="/#collections">{t("collections")}</Link></div>
          <div><b>{t("help")}</b><Link to="/account/orders">{t("orders")}</Link><Link to="/contact">{t("care")}</Link></div>
          <div><b>{t("follow")}</b><Link to="/about">{t("about")}</Link><Link to="/wishlist">{t("wishlist")}</Link></div>
        </div>
        <div className="wrap footer-end"><span>© MAISON · {t("rights")}</span><b>VISA</b></div>
      </footer>
    </>
  );
}