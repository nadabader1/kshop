/*
  MAISON | Auth.jsx

  - التعامل مع واجهات المصادقة حسب نوع العملية.
*/

import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { TextField } from "@mui/material";

import { api, getToken } from "../api/client";
import { ErrorMessage, Preferences } from "./Shared";
import { useShopStore, useText } from "./store";

export default function Auth({ kind }) {
  const t = useText();
  const location = useLocation();
  const navigate = useNavigate();
  const cache = useQueryClient();

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState("");
  const [visible, setVisible] = useState(false);

  const login = kind === "login";
  const register = kind === "register";
  const reset = kind === "reset";
  const forgot = kind === "forgot";

  const title = login ? t("Welcome back", "أهلًا بعودتك")
    : register ? t("Create your account", "أنشئي حسابك")
    : reset ? t("Reset your password", "عيّني كلمة مرور جديدة")
    : t("Forgot password?", "نسيت كلمة المرور؟");

  async function submit(e) {
    e.preventDefault();
    if (busy) return;

    const v = Object.fromEntries(new FormData(e.currentTarget));
    setError(null);
    setMessage("");

    if ((register || reset) && v.password !== v.confirm) {
      setMessage(t("Passwords must match.", "كلمتا المرور غير متطابقتين."));
      return;
    }

    setBusy(true);
    try {
      const path = "auth/Account/";

      if (login) {
        const { data } = await api.post(path + "Login", {
          email: v.email.trim(),
          password: v.password,
        }, { withCredentials: true });

        const token = getToken(data);
        if (!token) {
          setMessage(t("No access token was returned.", "لم يرجع الخادم توكن الدخول."));
          return;
        }

        cache.clear();
        useShopStore.getState().login(token, v.email, Boolean(v.remember));
        navigate(location.state?.from || "/account", { replace: true });
      }

      if (register) {
        await api.post(path + "Register", {
          email: v.email.trim(),
          password: v.password,
          userName: v.userName.trim(),
          fullName: `${v.first.trim()} ${v.last.trim()}`,
          phoneNumber: v.phoneNumber.trim(),
        });
        navigate("/login", { state: { email: v.email, from: location.state?.from } });
      }

      if (forgot) {
        await api.post(path + "SendCode", { email: v.email.trim() });
        navigate("/reset-password", { state: { email: v.email } });
      }

      if (reset) {
        await api.patch(path + "ResetPassword", {
          email: v.email.trim(),
          code: v.code.trim(),
          newPassword: v.password,
        });
        navigate("/login", { state: { email: v.email } });
      }
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  function field(name, label, type = "text", extra = {}) {
    return (
      <TextField required fullWidth size="small" name={name}
        label={label} type={type} {...extra} />
    );
  }

  return (
    <main className="auth-grid">
      <aside className="auth-story">
        <Link className="brand" to="/">MAISON ·</Link>
        <div>
          <small className="eyebrow">MAISON ATELIER</small>
          <h1>{register ? t("Join the MAISON Collective", "انضمّي إلى مجتمع ميزون") : t("Crafted for everyday elegance", "أناقة ترافقك كل يوم")}</h1>
          <p>{t("Access your orders, saved pieces and seasonal collections.", "تابعي طلباتك وقطعك المفضلة ومجموعات الموسم.")}</p>
          <img src="/maison/hero.jpg" alt="" />
        </div>
        <small>© MAISON EDITIONS</small>
      </aside>

      <section className="auth-form">
        <div className="tools justify-end"><Preferences /></div>
        <h2>{title}</h2>
        <p>MAISON ATELIER</p>

        <form className="stack" onSubmit={submit}>
          {register && (
            <>
              <div className="two-grid">
                {field("first", t("First name", "الاسم الأول"))}
                {field("last", t("Last name", "اسم العائلة"))}
              </div>
              {field("userName", t("Username", "اسم المستخدم"))}
              {field("phoneNumber", t("Phone number", "رقم الهاتف"), "tel")}
            </>
          )}

          {field("email", t("Email address", "البريد الإلكتروني"), "email", {
            defaultValue: location.state?.email || "",
            autoComplete: "email",
          })}

          {reset && field("code", t("Reset code", "رمز الاسترجاع"))}

          {!forgot && (
            <>
              {field("password", reset ? t("New password", "كلمة المرور الجديدة") : t("Password", "كلمة المرور"),
                visible ? "text" : "password",
                { autoComplete: login ? "current-password" : "new-password" })}
              {(register || reset) && field("confirm", t("Confirm password", "تأكيد كلمة المرور"), visible ? "text" : "password")}
              <label className="check">
                <input type="checkbox" checked={visible} onChange={(e) => setVisible(e.target.checked)} />
                {t("Show password", "إظهار كلمة المرور")}
              </label>
            </>
          )}

          {login && (
            <div className="heading">
              <label className="check">
                <input type="checkbox" name="remember" /> {t("Remember me", "تذكّرني")}
              </label>
              <Link to="/forgot-password">{t("Forgot password?", "نسيت كلمة المرور؟")}</Link>
            </div>
          )}

          <ErrorMessage error={error} />
          {message && <p role="alert">{message}</p>}

          <button className="primary" disabled={busy}>
            {busy ? "…" : login ? t("Sign in", "دخول")
              : register ? t("Create account", "إنشاء حساب")
              : reset ? t("Save password", "حفظ كلمة المرور")
              : t("Send code", "إرسال الرمز")}
          </button>

          <Link to={login ? "/register" : "/login"} state={{ from: location.state?.from }}>
            {login ? t("Create an account", "إنشاء حساب جديد") : t("Back to sign in", "العودة لتسجيل الدخول")}
          </Link>
        </form>
      </section>
    </main>
  );
}