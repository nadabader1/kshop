/*
  MAISON | Account.jsx

  - عرض واجهة حساب العميل ومعلومات الطلبات.
*/

import { useState } from "react";
import { Link, NavLink, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { authApi } from "../api/client";
import { money, useResource } from "./hooks";
import { ErrorMessage, ProductCard, Status } from "./Shared";
import { useSavedList, useShopStore, useText } from "./store";

export default function Account() {
  const t = useText();
  const { tab = "overview" } = useParams();
  const navigate = useNavigate();
  const cache = useQueryClient();
  const profile = useResource("profile", "Profile", true);
  const user = profile.data?.user ?? profile.data?.userInfo ?? profile.data ?? {};
  const returned = profile.data?.orders ?? user.orders;
  const orders = Array.isArray(returned) ? returned : [];

  const wishlist = useSavedList("wishlist");
  const addresses = useSavedList("addresses");
  const recent = useSavedList("recent");
  const [message, setMessage] = useState("");

  const update = useMutation({
    mutationFn: ({ path, body }) => authApi.patch(path, body),
    onSuccess: () => cache.invalidateQueries({ queryKey: ["profile"] }),
  });

  function submit(e, path) {
    e.preventDefault();
    const form = e.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    setMessage("");
    update.reset();

    if (body.NewPassword !== body.ConfirmNewPassword) {
      setMessage("passwordMismatch");
      return;
    }

    update.mutate({ path, body }, { onSuccess: () => form.reset() });
  }

  function logout() {
    useShopStore.getState().logout();
    cache.clear();
    navigate("/login", { replace: true });
  }

  const tabs = ["overview", "orders", "wishlist", "addresses", "payments", "settings"];

  return (
    <div className="wrap page account-layout">
      <aside className="panel">
        <h3>{user.fullName ?? user.userName ?? t("account")}</h3>
        <p>{user.email}</p><hr />
        {tabs.map((key) => (
          <NavLink key={key} end className="side-link"
            to={key === "wishlist" ? "/wishlist" : key === "overview" ? "/account" : `/account/${key}`}>
            {t(key)}
          </NavLink>
        ))}
        <hr /><button className="text-btn" onClick={logout}>{t("logout")}</button>
      </aside>

      <section className="stack">
        <small className="eyebrow">MAISON / {t("account")}</small>
        <h1>{tab === "overview" ? `${t("welcome")} ${user.fullName || ""}` : t(tab)}</h1>
        <Status query={profile} />

        {tab === "overview" && <div className="three-grid">
          {[
            ["orderCount", Array.isArray(returned) ? orders.length : "—"],
            ["spent", Array.isArray(returned) ? money(orders.reduce((sum, o) => sum + Number(o.totalPrice ?? o.total ?? 0), 0)) : "—"],
            ["wishlist", wishlist.items.length],
          ].map(([key, value]) => <div className="panel" key={key}><small>{t(key)}</small><h2>{value}</h2></div>)}
        </div>}

        {(tab === "overview" || tab === "orders") && <>
          <h2>{t("recentOrders")}</h2>
          {orders.length ? (
            <div className="overflow-x-auto"><table>
              <thead><tr>{["order", "date", "status", "total"].map((k) => <th key={k}>{t(k)}</th>)}</tr></thead>
              <tbody>{orders.map((o) => {
                const id = o.id ?? o.orderId ?? o.orderNumber;
                return <tr key={id}>
                  <td><Link to={`/order-success?orderId=${encodeURIComponent(id)}`}>#{id}</Link></td>
                  <td>{o.createdAt?.slice(0, 10) || "—"}</td><td>{o.status}</td>
                  <td>{o.totalPrice != null || o.total != null ? money(o.totalPrice ?? o.total) : "—"}</td>
                </tr>;
              })}</tbody>
            </table></div>
          ) : profile.isSuccess && <p>{t("noOrders")}</p>}
        </>}

        {tab === "overview" && recent.items.length > 0 && <>
          <h2>{t("recentViews")}</h2>
          <div className="four-grid">{recent.items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </>}

        {tab === "addresses" && <>
          <p>{t("localAddresses")}</p>
          {addresses.items.map((a) => <div className="heading panel" key={a.id}>
            <span>{a.text}</span><button className="outline"
              onClick={() => addresses.save(addresses.items.filter((x) => x.id !== a.id))}>{t("remove")}</button>
          </div>)}
          <form className="stack" onSubmit={(e) => {
            e.preventDefault();
            const text = e.currentTarget.address.value.trim();
            if (!text) return;
            addresses.save([...addresses.items, { id: crypto.randomUUID(), text }]);
            e.currentTarget.reset();
          }}>
            <label>{t("address")}<input name="address" required /></label>
            <button className="primary">{t("saveAddress")}</button>
          </form>
        </>}

        {tab === "payments" && <div className="panel"><h2>Visa</h2><p>{t("paymentInfo")}</p></div>}

        {tab === "settings" && <>
          <form className="panel stack" onSubmit={(e) => submit(e, "Profile/change-email")}>
            <label>{t("newEmail")}<input name="NewEmail" type="email" required /></label>
            <button className="primary" disabled={update.isPending}>{t("changeEmail")}</button>
          </form>

          <form className="panel stack" onSubmit={(e) => submit(e, "Profile/change-password")}>
            {[
              ["CurrentPassword", "currentPassword"], ["NewPassword", "newPassword"], ["ConfirmNewPassword", "confirm"],
            ].map(([name, key]) => <label key={name}>{t(key)}<input required name={name} type="password" /></label>)}
            <button className="primary" disabled={update.isPending}>{t("changePassword")}</button>
          </form>

          <ErrorMessage error={update.error} />
          {message && <p role="alert">{t(message)}</p>}
          {update.isSuccess && <p role="status">{t("saved")}</p>}
        </>}
      </section>
    </div>
  );
}