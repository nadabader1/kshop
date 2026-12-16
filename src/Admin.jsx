/*
  MAISON | Admin.jsx

  - تجميع أدوات الإدارة الخاصة بالمتجر.
*/

import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { auth, useData } from "./api.js";
import { ErrorText, Field, Status } from "./ui.jsx";

export default function Admin({ section }) {
  const { t } = useTranslation();
  const { id } = useParams();
  const [status, setStatus] = useState("Approved");
  const cache = useQueryClient();

  // السيرفر يتحقق من صلاحية الأدمن عند كل طلب.
  const paths = {
    orders: `admin/orders?status=${encodeURIComponent(status)}`,
    users: "admin/Manages/users" + (id ? `/${encodeURIComponent(id)}` : ""),
    products: "admin/Products",
    categories: "admin/Categories",
  };
  const titles = { orders: "manageOrders", users: "users", products: "catalog", categories: "adminCats" };
  const query = useData(paths[section], true);
  const rows = query.data?.data ?? query.data?.[section] ?? query.data;

  const change = useMutation({
    mutationFn: ({ method, url, data }) => auth.request({ method, url, data }),
    onSuccess: () => {
      cache.invalidateQueries({ queryKey: ["data"] });
      cache.invalidateQueries({ queryKey: ["catalog"] });
    },
  });

  return <section className="wrap page">
    <small>MAISON / {t("admin")}</small><h1>{t(titles[section])}</h1>
    <div className="actions">{Object.entries(titles).map(([key, label]) =>
      <Link key={key} to={`/admin/${key}`}>{t(label)}</Link>)}</div>

    {section === "orders" && <form className="actions" onSubmit={(e) => {
      e.preventDefault(); setStatus(e.currentTarget.elements.status.value.trim());
    }}>
      <Field name="status" label={t("status")} defaultValue={status} required /><button>{t("filters")}</button>
    </form>}

    <Status query={query} /><ErrorText error={change.error} />{change.isSuccess && <p>{t("saved")}</p>}
    {Array.isArray(rows) && !rows.length && <p>{t("empty")}</p>}

    {Array.isArray(rows) && rows.map((r) => {
      const key = r.orderId ?? r.id ?? r.userId;
      const name = r.fullName ?? r.name ?? r.userName ?? r.translations?.[0]?.name ?? `#${key}`;
      return <div className="panel heading" key={key}>
        {section === "users" ? <Link to={`/admin/users/${key}`}>{name}</Link> : <strong>{name}</strong>}
        {section === "orders" && <form className="actions" onSubmit={(e) => {
          e.preventDefault();
          const next = e.currentTarget.elements.next.value.trim();
          if (next && next !== r.status) change.mutate({
            method: "patch", url: `admin/orders/${key}/status`, data: { status: next },
          });
        }}>
          <span>{r.status}</span><input name="next" required aria-label={t("newStatus")} placeholder="Delivered" />
          <button disabled={change.isPending}>{t("save")}</button>
        </form>}
      </div>;
    })}

    {section === "users" && id && query.isSuccess && <div className="panel stack">
      <h2>{rows?.fullName ?? rows?.userName}</h2><p>{rows?.email}</p>
      {["block", "unblock"].map((kind) => <button key={kind} disabled={change.isPending} onClick={() => {
        if (window.confirm(t("confirmAction"))) change.mutate({ method: "patch", url: `admin/Manages/${kind}/${id}` });
      }}>{t(kind)}</button>)}
      <form className="stack" onSubmit={(e) => {
        e.preventDefault();
        const role = e.currentTarget.elements.roleName.value.trim();
        if (role && window.confirm(t("confirmAction"))) change.mutate({
          method: "post", url: "admin/Manages/change-role", data: { UserId: id, Role: role },
        });
      }}><Field name="roleName" label={t("role")} required /><button disabled={change.isPending}>{t("save")}</button></form>
    </div>}

    {section === "categories" && query.isSuccess && <form className="panel stack" onSubmit={(e) => {
      e.preventDefault();
      const form = e.currentTarget;
      const translations = ["en", "ar"].map((language) => ({ language, name: form.elements[language].value.trim() }));
      if (translations.every((x) => x.name)) change.mutate({
        method: "post", url: "admin/Categories", data: { translations },
      }, { onSuccess: () => form.reset() });
    }}>
      <h2>{t("newCategory")}</h2><Field name="en" label="English" required /><Field name="ar" label="العربية" required />
      <button disabled={change.isPending}>{t("save")}</button>
    </form>}
  </section>;
}