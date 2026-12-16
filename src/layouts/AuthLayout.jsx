/*
  MAISON | AuthLayout.jsx

  - التخطيط المشترك لصفحات المصادقة.
  - توحيد تصميم صفحات تسجيل الدخول واستعادة الحساب.
*/

import { Link } from "react-router-dom";
import VerifiedOutlined from "@mui/icons-material/VerifiedOutlined";
import { useText } from "../assets/components/hooks/catalogApi.js";
import { Preferences } from "../assets/components/Navbar.jsx";
import "./auth.css";

export default function AuthLayout({ register, children }) {
  const t = useText();
  return (
    <main className="auth-grid maison-auth">
      <aside className="auth-story">
        <div className="heading">
          <Link className="brand" to="/">
            MAISON<span> ·</span>
          </Link>
          <small>ATELIER NO. 06</small>
        </div>
        <div className="story-content">
          <small className="eyebrow">
            {t("Private gateway", "بوابة الأعضاء")}
          </small>
          <h1>
            {register
              ? t("Join the MAISON Collective")
              : t("Crafted for everyday elegance")}
          </h1>
          <p>
            {t(
              "Discover considered essentials, keep your favorite pieces and manage your orders.",
            )}
          </p>
          <Link className="archive" to="/#collections">
            <img src="/maison/atelier.jpg" alt="" />
            <div>
              <small className="eyebrow">
                ● {t("Curated archive", "مختارات ميزون")}
              </small>
              <p>
                {t(
                  "Explore seasonal collections and save your favorite pieces for your next visit.",
                  "اكتشفي مجموعات الموسم واحفظي قطعك المفضلة لزيارتك القادمة.",
                )}
              </p>
              <small>
                <VerifiedOutlined fontSize="small" /> {t("Explore Collections")}
              </small>
            </div>
          </Link>
        </div>
        <div className="story-bottom">
          <small>© {new Date().getFullYear()} MAISON EDITIONS</small>
          <Link to="/about">{t("Our story")}</Link>
          <Link to="/contact">{t("Customer care")}</Link>
        </div>
      </aside>
      <section className="auth-form">
        <div className="tools">
          <Preferences />
        </div>
        {children}
      </section>
    </main>
  );
}
