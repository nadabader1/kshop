/*
  MAISON | Product.jsx

  - يحتوي هذا الملف على مكون Auth في النسخة الحالية.
  - التعامل مع نموذج المصادقة حسب العملية المطلوبة.
*/

import { useState } from "react";
import { TextField } from "@mui/material";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { api, getToken } from "../api/client";
import { ErrorMessage, Preferences } from "./Shared";
import { useShopStore, useText } from "./store";

export default function Auth({ kind }) {
  const t = useText();
  const navigate = useNavigate();
  const location = useLocation();
  const cache = useQueryClient();

  const [busy, setBusy] = useState(false);
  const [visible, setVisible] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState("");

  const login = kind === "login";
  const register = kind === "register";
  const reset = kind === "reset";
  const forgot = kind === "forgot";

  const title = login ? "welcome" : register ? "createAccount" : reset ? "reset" : "forgot";
  const submitLabel = login ? "signIn" : register ? "register" : reset ? "savePassword" : "sendCode";

  async function submit(event) {
    event.preventDefault();
    if (busy) return;

    const values = Object.fromEntries(new FormData(event.currentTarget));
    const email = values.email.trim();
    setError(null);
    setMessage("");

    if ((register || reset) && values.password !== values.confirm) {
      setMessage("passwordMismatch");
      return;
    }

    setBusy(true);

    try {
      const base = "auth/Account/";

      if (login) {
        const { data } = await api.post(base + "Login", {
          email,
          password: values.password,
        }, { withCredentials: true });

        const token = getToken(data);
        if (!token) {
          setMessage("missingToken");
          return;
        }

        cache.clear();
        useShopStore.getState().login(token, email, Boolean(values.remember));
        navigate(location.state?.from || "/account", { replace: true });
      } else if (register) {
        await api.post(base + "Register", {
          email,
          password: values.password,
          userName: values.username.trim(),
          fullName: `${values.first.trim()} ${values.last.trim()}`,
          phoneNumber: values.phone.trim(),
        });
        navigate("/login", { state: { email, from: location.state?.from } });
      } else if (reset) {
        await api.patch(base + "ResetPassword", {
          email,
          code: values.code.trim(),
          newPassword: values.password,
        });
        navigate("/login", { state: { email } });
      } else {
        await api.post(base + "SendCode", { email });
        navigate("/reset-password", { state: { email } });
      }
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  function field(name, label, type = "text", options = {}) {
    return (
      <TextField name={name} label={t(label)} type={type}
        required fullWidth size="small" {...options} />
    );
  }

  return (
    <main className="auth-grid">
      <aside className="auth-story">
        <Link className="brand" to="/">MAISON ·</Link>
        <div>
          <small className="eyebrow">MAISON ATELIER</small>
          <h1>{t(register ? "createAccount" : "heroTitle")}</h1>
          <p>{t("authStory")}</p>
          <img src="/maison/atelier.jpg" alt="" />
        </div>
        <small>© MAISON EDITIONS</small>
      </aside>

      <section className="auth-form">
        <div className="tools justify-end"><Preferences /></div>
        <h2>{t(title)}</h2><p>MAISON ATELIER</p>

        <form className="stack" onSubmit={submit}>
          {register && <>
            <div className="two-grid">{field("first", "first")}{field("last", "last")}</div>
            {field("username", "username")}
            {field("phone", "phone", "tel")}
          </>}

          {field("email", "email", "email", {
            defaultValue: location.state?.email || "",
            autoComplete: "email",
          })}

          {reset && field("code", "code", "text", { autoComplete: "one-time-code" })}

          {!forgot && <>
            {field("password", reset ? "newPassword" : "password", visible ? "text" : "password", {
              autoComplete: login ? "current-password" : "new-password",
            })}
            {(register || reset) && field("confirm", "confirm", visible ? "text" : "password", {
              autoComplete: "new-password",
            })}
            <label className="check"><input type="checkbox" checked={visible}
              onChange={(e) => setVisible(e.target.checked)} />{t("showPassword")}</label>
          </>}

          {login && <div className="heading">
            <label className="check"><input type="checkbox" name="remember" />{t("remember")}</label>
            <Link to="/forgot-password">{t("forgot")}</Link>
          </div>}

          <ErrorMessage error={error} />
          {message && <p role="alert">{t(message)}</p>}

          <button className="primary" disabled={busy}>{busy ? t("loading") : t(submitLabel)}</button>
          <Link to={login ? "/register" : "/login"} state={{ from: location.state?.from }}>
            {t(login ? "register" : "backLogin")}
          </Link>
        </form>
      </section>
    </main>
  );
}