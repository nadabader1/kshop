/*
  MAISON | ProfileLayout.jsx

  - التخطيط المشترك لصفحات الملف الشخصي.
  - تنظيم القائمة الجانبية والتنقل بين أقسام الحساب.
*/

import {
  Link,
  useParams,
} from "react-router-dom";

import DashboardOutlinedIcon from "@mui/icons-material/DashboardOutlined";
import Inventory2OutlinedIcon from "@mui/icons-material/Inventory2Outlined";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import LocationOnOutlinedIcon from "@mui/icons-material/LocationOnOutlined";
import CreditCardOutlinedIcon from "@mui/icons-material/CreditCardOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import AdminPanelSettingsOutlinedIcon from "@mui/icons-material/AdminPanelSettingsOutlined";

import { useText } from "../../components/hooks/catalogApi.js";

export default function ProfileLayout({
  info,
  tabs,
  logout,
  children,
  orderCount,
  wishlistCount,
  addressCount,
}) {
  const t = useText();

  const { tab = "overview" } = useParams();

  const name =
    info.fullName ||
    info.userName ||
    t("My account", "حسابي");

  // استخراج الأحرف الأولى من اسم المستخدم
  const initials = String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();

  // أيقونات أقسام الحساب
  const icons = {
    overview: DashboardOutlinedIcon,
    orders: Inventory2OutlinedIcon,
    wishlist: FavoriteBorderIcon,
    addresses: LocationOnOutlinedIcon,
    payments: CreditCardOutlinedIcon,
    settings: SettingsOutlinedIcon,
  };

  // التأكد من دور المستخدم لإظهار رابط الإدارة
  const roles = [
    info.role,
    ...(Array.isArray(info.roles) ? info.roles : []),
  ];

  const isAdmin = roles.some(
    (role) => String(role).toLowerCase() === "admin"
  );

  function getPath(id) {
    if (id === "overview") return "/account";

    if (id === "wishlist") return "/wishlist";

    return `/account/${id}`;
  }

  return (
    <main className="account-page">

      {/* القائمة الجانبية */}

      <aside className="account-sidebar">

        <div className="account-user">

          <div className="account-avatar">
            {initials}
          </div>

          <div className="account-user-info">
            <strong>{name}</strong>

            <span dir="ltr">
              {info.email || "—"}
            </span>
          </div>
        </div>

        <nav
          className="account-navigation"
          aria-label={t(
            "Account navigation",
            "قائمة الحساب"
          )}
        >

          {tabs.map(([id, label]) => {
            const Icon = icons[id];

            return (
              <Link
                key={id}
                to={getPath(id)}
                aria-current={
                  tab === id ? "page" : undefined
                }
                className={
                  tab === id
                    ? "account-nav-link active"
                    : "account-nav-link"
                }
              >

                <Icon fontSize="small" />

                <span>{label}</span>

                {id === "orders" &&
                  orderCount !== null && (
                    <small className="account-count">
                      {orderCount}
                    </small>
                  )}

                {id === "wishlist" && (
                  <small className="account-count">
                    {wishlistCount}
                  </small>
                )}

                {id === "addresses" && (
                  <small className="account-nav-note">
                    {addressCount} {t("saved", "محفوظ")}
                  </small>
                )}

                {id === "payments" && (
                  <small className="account-nav-note">
                    VISA
                  </small>
                )}
              </Link>
            );
          })}

          {isAdmin && (
            <Link
              to="/admin/orders"
              className="account-nav-link"
            >
              <AdminPanelSettingsOutlinedIcon
                fontSize="small"
              />

              {t("Manage orders", "إدارة الطلبات")}
            </Link>
          )}
        </nav>

        {/* تسجيل الخروج */}

        <button
          type="button"
          className="account-logout"
          onClick={logout}
        >
          <LogoutOutlinedIcon fontSize="small" />

          {t("Logout", "تسجيل الخروج")}
        </button>
      </aside>

      {/* محتوى الصفحة */}

      {children}
    </main>
  );
}