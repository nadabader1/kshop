/*
  MAISON | Auth.jsx

  - التعامل مع واجهات المصادقة حسب نوع العملية.
*/

import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { api, tokenOf } from "./api.js";
import { useStore } from "./store.js";
import { ErrorText, Field, Photo, Preferences } from "./ui.jsx";

export default function Auth({ kind }) {
  const { t } = useTranslation();
  const nav = useNavigate();
  const location = useLocation();
  const cache = useQueryClient();
  const [visible, setVisible] = useState(false);
  const [warning, setWarning] = useState("");

  // نفس التصميم يخدم أربع شاشات، والراوتر يحدد أي نموذج نعرض.
  const login = kind === "login";
  const register = kind === "register";
  const reset = kind === "reset";
  const title = login ? "welcome" : register ? "register" : reset ? "reset" : "forgot";

  const request = useMutation({
    mutationFn: async (v) => {
      const path = "auth/Account/";

      if (login) {
        const { data } = await api.post(path + "Login", {
          email: v.email, password: v.password,
        }, { withCredentials: true });

        const token = tokenOf(data);
        if (!token) throw new Error("Login response has no token");
        cache.clear();
        useStore.getState().startSession(token, v.email, Boolean(v.remember));
        nav(location.state?.from || "/account", { replace: true });
        return;
      }

      if (register) {
        await api.post(path + "Register", {
          email: v.email, password: v.password, userName: v.userName,
          fullName: `${v.first} ${v.last}`.trim(), phoneNumber: v.phone,
        });
        nav("/login", { state: { email: v.email, from: location.state?.from } });
        return;
      }

      if (reset) {
        await api.patch(path + "ResetPassword", {
          email: v.email, code: v.code, newPassword: v.password,
        });
        nav("/login", { state: { email: v.email } });
        return;
      }

      await api.post(path + "SendCode", { email: v.email });
      nav("/reset-password", { state: { email: v.email } });
    },
  });

  function submit(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    if ((register || reset) && values.password !== values.confirm) {
      setWarning(t("mismatch"));
      return;
    }
    setWarning("");
    request.mutate(values);
  }

  return <main className="auth-layout">
    <section className="auth-art">
      <Link className="brand" to="/">MAISON ·</Link>
      <div><small>MAISON ATELIER</small><h1>{t("heroTitle")}</h1><p>{t("heroText")}</p>
        <div className="atelier"><Photo name="atelier" alt="MAISON Atelier" /></div></div>
      <small>© MAISON</small>
    </section>
    <section className="auth-form">
      <div className="actions"><Preferences /></div><h2>{t(title)}</h2>
      <form className="stack" onSubmit={submit}>
        {register && ["first", "last", "userName", "phone"].map((k) =>
          <Field key={k} label={t(k)} name={k} type={k === "phone" ? "tel" : "text"} required />)}
        <Field label={t("email")} name="email" type="email" autoComplete="email" defaultValue={location.state?.email ?? ""} required />
        {reset && <Field label={t("code")} name="code" autoComplete="one-time-code" required />}
        {(login || register || reset) && <>
          <Field label={t(reset ? "newPassword" : "password")} name="password" type={visible ? "text" : "password"}
            autoComplete={login ? "current-password" : "new-password"} required />
          <button type="button" className="text-button" onClick={() => setVisible(!visible)}>{t(visible ? "hidePassword" : "showPassword")}</button>
        </>}
        {(register || reset) && <Field label={t("confirm")} name="confirm" type={visible ? "text" : "password"} autoComplete="new-password" required />}
        {login && <div className="heading">
          <label><input type="checkbox" name="remember" /> {t("remember")}</label><Link to="/forgot-password">{t("forgot")}</Link>
        </div>}
        {warning && <p role="alert">{warning}</p>}<ErrorText error={request.error} />
        <button className="primary" disabled={request.isPending}>{t(login ? "login" : register ? "register" : reset ? "reset" : "sendCode")}</button>
      </form>
      <Link to={login ? "/register" : "/login"} state={location.state}>{t(login ? "register" : "login")}</Link>
    </section>
  </main>;
}