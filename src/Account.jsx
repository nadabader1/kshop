/*
  MAISON | Account.jsx

  - عرض واجهة حساب العميل ومعلومات الطلبات.
*/

import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { auth, money, useData } from "./api.js";
import { useStore, useList } from "./store.js";
import { ErrorText, Field, ProductCard, Status } from "./ui.jsx";

export default function Account() {
  const { t } = useTranslation();
  const { tab = "overview" } = useParams();
  const profile = useData("Profile", true);
  const cache = useQueryClient();
  const nav = useNavigate();
  const info = profile.data?.user ?? profile.data?.userInfo ?? profile.data ?? {};
  const orders = profile.data?.orders ?? info.orders;
  const recent = useList("recent");
  const saved = useList("wishlist");
  const addresses = useList("addresses");
  const [warning, setWarning] = useState("");

  const roles = [info.role, ...(Array.isArray(info.roles) ? info.roles : [])];
  const admin = roles.some((role) => String(role).toLowerCase() === "admin");

  const update = useMutation({
    mutationFn: ({ path, body }) => auth.patch(path, body),
    onSuccess: () => cache.invalidateQueries({ queryKey: ["data", "Profile"] }),
  });

  function submit(event, path) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    if (body.NewPassword !== body.ConfirmNewPassword) {
      setWarning(t("mismatch"));
      return;
    }
    setWarning("");
    update.mutate({ path, body }, { onSuccess: () => form.reset() });
  }

  function logout() {
    useStore.getState().logout();
    cache.clear();
    nav("/login", { replace: true });
  }

  return <section className="wrap page account-layout">
    <aside className="panel stack">
      <h3>{info.fullName ?? info.userName ?? t("account")}</h3><p>{info.email}</p>
      {["overview", "orders", "wishlist", "addresses", "pay", "settings"].map((key) =>
        <Link key={key} to={key === "wishlist" ? "/wishlist" : key === "overview" ? "/account" : `/account/${key}`}>{t(key)}</Link>)}
      {admin && <Link to="/admin/orders">{t("admin")}</Link>}
      <button onClick={logout}>{t("logout")}</button>
    </aside>

    <div><small>MAISON / {t("account")}</small><h1>{t(tab)}</h1><Status query={profile} />

      {tab === "overview" && <>
        <div className="three">
          {[
            ["orders", Array.isArray(orders) ? orders.length : "—"],
            ["spent", Array.isArray(orders) ? money(orders.reduce((n, o) => n + Number(o.totalPrice ?? o.total ?? 0), 0)) : "—"],
            ["wishlist", saved.length],
          ].map(([key, value]) => <div className="panel" key={key}><small>{t(key)}</small><h2>{value}</h2></div>)}
        </div>
        <h2 className="subhead">{t("recent")}</h2>
        <div className="four">{recent.map((p) => <ProductCard key={p.id} product={p} />)}</div>
      </>}

      {(tab === "orders" || tab === "overview") && <section className="section">
        <h2>{t("orders")}</h2>
        {Array.isArray(orders) && orders.length ? orders.map((o) => {
          const id = o.orderId ?? o.id ?? o.orderNumber;
          return <div className="bag-row" key={id}>
            <Link to={`/order-success?orderId=${encodeURIComponent(id)}`}>#{o.orderNumber ?? id}</Link>
            <span>{o.status}</span><b>{money(o.totalPrice ?? o.total)}</b>
          </div>;
        }) : <p>{Array.isArray(orders) ? t("empty") : "—"}</p>}
      </section>}

      {/* العناوين تُحفظ على هذا الجهاز ضمن قائمة المستخدم الحالي. */}
      {tab === "addresses" && <div className="stack">
        {addresses.map((a) => <div className="panel heading" key={a.id}>
          {a.text}<button onClick={() => useStore.getState().updateList("addresses", (all) => all.filter((x) => x.id !== a.id))}>{t("remove")}</button>
        </div>)}
        <form className="stack" onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const text = form.address.value.trim();
          if (text) useStore.getState().updateList("addresses", (all) => [...all, { id: crypto.randomUUID(), text }]);
          form.reset();
        }}>
          <Field name="address" label={t("address")} required /><button className="primary">{t("save")}</button>
        </form>
      </div>}

      {tab === "pay" && <div className="panel"><h2>Visa</h2><p>{t("paymentNote")}</p><Link to="/cart">{t("bag")}</Link></div>}

      {tab === "settings" && <div className="stack">
        <form className="panel stack" onSubmit={(e) => submit(e, "Profile/change-email")}>
          <Field name="NewEmail" type="email" label={t("newEmail")} required />
          <button disabled={update.isPending}>{t("updateEmail")}</button>
        </form>
        <form className="panel stack" onSubmit={(e) => submit(e, "Profile/change-password")}>
          {[["CurrentPassword", "currentPassword"], ["NewPassword", "newPassword"], ["ConfirmNewPassword", "confirm"]].map(([name, key]) =>
            <Field key={name} type="password" name={name} label={t(key)} required />)}
          <button disabled={update.isPending}>{t("updatePassword")}</button>
        </form>
        <ErrorText error={update.error} />{warning && <p role="alert">{warning}</p>}{update.isSuccess && <p>{t("saved")}</p>}
      </div>}
    </div>
  </section>;
}