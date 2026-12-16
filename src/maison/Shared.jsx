/*
  MAISON | Shared.jsx

  - تجميع المكونات المشتركة القابلة لإعادة الاستخدام.
*/

import { useEffect, useState } from "react";
import { Link, Navigate, Outlet, useLocation } from "react-router-dom";
import { Alert, IconButton } from "@mui/material";
import Search from "@mui/icons-material/SearchOutlined";
import Heart from "@mui/icons-material/FavoriteBorder";
import FullHeart from "@mui/icons-material/Favorite";
import Bag from "@mui/icons-material/ShoppingBagOutlined";
import Person from "@mui/icons-material/PersonOutlined";
import Moon from "@mui/icons-material/DarkModeOutlined";
import Sun from "@mui/icons-material/LightModeOutlined";
import Menu from "@mui/icons-material/Menu";

import { cartItems, imageUrl, money, useCart } from "./hooks";
import { useSavedList, useShopStore, useText } from "./store";

export function Preferences() {
  const { language, mode, toggleLanguage, toggleTheme } = useShopStore();
  const t = useText();

  return (
    <>
      <button className="language-btn" onClick={toggleLanguage}
        aria-label={language === "ar" ? "English" : "العربية"}>
        {language === "ar" ? "EN" : "ع"}
      </button>
      <IconButton color="inherit" aria-label={t("theme")} onClick={toggleTheme}>
        {mode === "dark" ? <Sun /> : <Moon />}
      </IconButton>
    </>
  );
}

export function Private({ children }) {
  const token = useShopStore((s) => s.token);
  const location = useLocation();

  return token ? children : (
    <Navigate replace to="/login" state={{ from: location.pathname + location.search }} />
  );
}

export function ErrorMessage({ error }) {
  const t = useText();
  if (!error) return null;

  const body = error.response?.data;
  const details = Object.values(body?.errors ?? {}).flat()
    .filter((value) => typeof value === "string");

  const message =
    (typeof body?.message === "string" && body.message) ||
    details.join(" ") ||
    t("requestError");

  return <Alert severity="error">{message}</Alert>;
}

export function Status({ query }) {
  const t = useText();
  if (query.isPending) return <p role="status">{t("loading")}</p>;

  if (query.isError) {
    return (
      <div className="stack">
        <ErrorMessage error={query.error} />
        <button className="outline" onClick={() => query.refetch()}>{t("retry")}</button>
      </div>
    );
  }

  return null;
}

export function ProductCard({ product }) {
  const t = useText();
  const wishlist = useSavedList("wishlist");
  const saved = wishlist.items.some((p) => p.id === product.id);

  return (
    <article className="product-card">
      <Link to={`/products/${product.id}`}>
        <div className="product-photo">
          {product.image && <img src={imageUrl(product.image)} alt={product.name || ""} loading="lazy" />}
        </div>
        <div className="p-4">
          <small className="eyebrow">MAISON</small>
          <h3>{product.name}</h3>
          <strong>{money(product.price)}</strong>
        </div>
      </Link>

      <IconButton className="heart-btn" aria-pressed={saved}
        aria-label={t(saved ? "removeFavorite" : "saveFavorite")}
        onClick={() => wishlist.toggle(product)}>
        {saved ? <FullHeart /> : <Heart />}
      </IconButton>
    </article>
  );
}

export function Layout() {
  const t = useText();
  const location = useLocation();
  const [menu, setMenu] = useState(false);
  const cart = useCart();
  const count = cartItems(cart.data).reduce((sum, item) => sum + item.count, 0);

  useEffect(() => {
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [location.pathname, location.hash]);

  const links = [
    ["/", "home"], ["/shop", "shop"], ["/#collections", "collections"],
    ["/about", "about"], ["/contact", "contact"],
  ];

  return (
    <>
      <header className="mast">
        <div className="wrap mast-row">
          <Link className="brand" to="/">MAISON</Link>

          <nav className={`navlinks ${menu ? "open" : ""}`}>
            {links.map(([url, key]) => (
              <Link key={url} to={url} onClick={() => setMenu(false)}
                className={location.pathname + location.hash === url ? "active" : ""}>
                {t(key)}
              </Link>
            ))}
          </nav>

          <div className="tools">
            <IconButton component={Link} to="/shop?focus=search" aria-label={t("search")}><Search /></IconButton>
            <IconButton component={Link} to="/wishlist" aria-label={t("wishlist")}><Heart /></IconButton>
            <IconButton component={Link} to="/account" aria-label={t("account")}><Person /></IconButton>
            <IconButton component={Link} to="/cart" aria-label={t("cart")}>
              <Bag />{count > 0 && <b className="bag-count">{count}</b>}
            </IconButton>
            <Preferences />
            <button className="menu-btn" aria-label={t("menu")} aria-expanded={menu}
              onClick={() => setMenu(!menu)}><Menu /></button>
          </div>
        </div>
      </header>

      <main><Outlet /></main>

      <footer>
        <div className="wrap">
          <div className="footer-grid">
            <div><Link className="brand" to="/">MAISON</Link><p>{t("heroTitle")}</p></div>
            <div>
              <strong>{t("shop")}</strong>
              <Link to="/shop">{t("allProducts")}</Link>
              <Link to="/#collections">{t("collections")}</Link>
              <Link to="/wishlist">{t("wishlist")}</Link>
            </div>
            <div>
              <strong>{t("help")}</strong>
              <Link to="/account">{t("account")}</Link>
              <Link to="/account/orders">{t("orders")}</Link>
              <Link to="/contact">{t("contact")}</Link>
            </div>
            <div>
              <strong>MAISON</strong>
              <Link to="/about">{t("ourStory")}</Link>
              <Link to="/#community">{t("community")}</Link>
            </div>
          </div>
          <div className="heading"><small>© MAISON</small><small>VISA</small></div>
        </div>
      </footer>
    </>
  );
}