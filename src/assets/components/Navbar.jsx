/*
  MAISON | Navbar.jsx

  - شريط التنقل الرئيسي للموقع.
  - توفير روابط الوصول إلى صفحات المتجر.
  - عرض أدوات الحساب والسلة والمفضلة وتفضيلات الواجهة.
*/

import useCart from "./hooks/useCart.jsx";
import Search from "@mui/icons-material/SearchOutlined";
import Heart from "@mui/icons-material/FavoriteBorder";
import Bag from "@mui/icons-material/ShoppingBagOutlined";
import User from "@mui/icons-material/PersonOutlined";
import Moon from "@mui/icons-material/DarkModeOutlined";
import Sun from "@mui/icons-material/LightModeOutlined";
import Menu from "@mui/icons-material/Menu";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { IconButton } from "@mui/material";
import { useLanguageStore } from "../../store/languageStore.js";
import { useThemeStore } from "../../store/themeStore.js";
import { cartRows, useText } from "./hooks/catalogApi.js";

// أزرار اللغة والمظهر والسلة تقرأ نفس الحالة المستخدمة في بقية الصفحات.
export function Preferences() {
  const { language, toggleLanguage } = useLanguageStore();
  const { mode, toggleMode } = useThemeStore();
  const t = useText();
  return (
    <>
      <button
        className="lang"
        aria-label={language === "ar" ? "English" : "العربية"}
        onClick={toggleLanguage}
      >
        {language === "ar" ? "EN" : "ع"}
      </button>
      <IconButton onClick={toggleMode} aria-label={t("Switch theme")}>
        {mode === "dark" ? <Sun /> : <Moon />}
      </IconButton>
    </>
  );
}
export default function Navbar() {
  const t = useText();
  const [menu, setMenu] = useState(false);
  const { pathname, hash } = useLocation();
  const cart = useCart();
  const count = cartRows(cart.data).reduce((sum, i) => sum + i.count, 0);
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  // التمييز يشمل صفحة التفاصيل وروابط الأقسام داخل الرئيسية.
  let active = pathname;
  if (
    pathname.startsWith("/collections/") ||
    (pathname === "/" && hash === "#collections")
  )
    active = "/#collections";
  if (/^\/(products?|categories)(\/|$)/.test(pathname)) active = "/shop";
  const links = [
    ["/", t("Home")],
    ["/shop", t("Shop")],
    ["/#collections", t("Collections")],
    ["/about", t("About")],
    ["/contact", t("Contact")],
  ];
  return (
    <>
      <header
        className="mast"
        onKeyDown={(event) => {
          if (event.key === "Escape") setMenu(false);
        }}
        onClick={(event) => {
          if (event.target.closest("a")) setMenu(false);
        }}
      >
        <div className="wrap mast-inner">
          <Link className="brand" to="/">
            MAISON
          </Link>
          <nav
            id="main-navigation"
            className={menu ? "navlinks opened" : "navlinks"}
          >
            {links.map(([url, label]) => (
              <Link
                key={url}
                to={url}
                className={active === url ? "active" : ""}
                aria-current={active === url ? "page" : undefined}
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="tools">
            <IconButton
              component={Link}
              to="/shop?focus=search"
              aria-label={t("Search")}
            >
              <Search />
            </IconButton>
            <IconButton
              component={Link}
              to="/wishlist"
              aria-label={t("Wishlist")}
            >
              <Heart />
            </IconButton>
            <IconButton
              component={Link}
              to="/account"
              aria-label={t("Account")}
            >
              <User />
            </IconButton>
            <IconButton component={Link} to="/cart" aria-label={t("Cart")}>
              <Bag />
              {count > 0 && <b className="badge-count">{count}</b>}
            </IconButton>
            <Preferences />
            <button
              className="mobile-menu"
              aria-label={t("Menu")}
              aria-expanded={menu}
              aria-controls="main-navigation"
              onClick={() => setMenu(!menu)}
            >
              <Menu />
            </button>
          </div>
        </div>
      </header>
    </>
  );
}
