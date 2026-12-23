import {toast} from "react-toastify";
/*
  MAISON | AdminDirectory.jsx

  - تنظيم أقسام الإدارة.
  - اختيار مسار API حسب القسم المطلوب.
  - التعامل مع بيانات المستخدمين والمنتجات والتصنيفات.
*/

import auth from "../../../api/authAxiosInstance.js";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useResource, useText } from "../../components/hooks/catalogApi.js";
import { Notice, Status } from "../../../layouts/MainLayout.jsx";

const paths = {
  users: "admin/Manages/users",
  products: "admin/Products",
  categories: "admin/Categories",
};

export default function AdminDirectory({ section }) {
  const t = useText();
  const { id } = useParams();
  const client = useQueryClient();
  const path = paths[section] + (id ? "/" + encodeURIComponent(id) : "");
  const query = useResource("admin-directory", path, true);
  const action = useMutation({onError:()=>toast.error(t("Action failed","تعذر تنفيذ العملية")),
    mutationFn: ({ kind, role, translations }) => {
      if (kind === "category") return auth.post(paths.categories, { translations });
      if (kind === "role") return auth.post("admin/Manages/change-role", { UserId: id, Role: role });
      return auth.patch("admin/Manages/" + kind + "/" + encodeURIComponent(id));
    },
    onSuccess:()=>{toast.success(t("Changes saved","تم الحفظ"))},onSettled: () => Promise.all([
      client.invalidateQueries({ queryKey: ["admin-directory"] }),
      client.invalidateQueries({ queryKey: ["catalog"] }),
    ]),
  });
  const data = query.data?.data ?? query.data?.[section] ?? query.data;
  const titles = {
    users: t("Users", "المستخدمون"),
    products: t("Products", "المنتجات"),
    categories: t("Categories", "التصنيفات"),
  };
  return (
    <section className="wrap page">
      <nav className="actions">
        <Link to="/admin/orders">{t("Orders")}</Link>
        {Object.entries(titles).map(([key, title]) => <Link key={key} to={"/admin/" + key}>{title}</Link>)}
      </nav>
      <h1>{titles[section]}</h1>
      <Status query={query} />
      <Notice error={action.error} />
      {action.isSuccess && <p role="status">{t("Saved")}</p>}
      {Array.isArray(data) && <ul className="stack">{data.map(row => {
        const key = row.id ?? row.userId;
        const name = row.fullName ?? row.name ?? row.userName ?? row.translations?.[0]?.name ?? key;
        return <li key={key} className="panel">{section === "users" ? <Link to={"/admin/users/" + encodeURIComponent(key)}>{name}</Link> : name}</li>;
      })}</ul>}
      {id && data && <div className="panel stack">
        <h2>{data.fullName ?? data.userName}</h2><p>{data.email}</p>
        <form className="actions" onSubmit={event => {
          event.preventDefault();
          const role = event.currentTarget.elements.role.value.trim();
          if (role && window.confirm(t("Apply this role change?", "تأكيد تغيير الصلاحية؟"))) action.mutate({ kind: "role", role });
        }}>
          <label>{t("Role", "الصلاحية")} <input required name="role" defaultValue={data.role ?? ""} /></label>
          <button className="outline" disabled={action.isPending}>{t("Save", "حفظ")}</button>
        </form>
        {["block", "unblock"].map(kind => {
          const label = kind === "block" ? t("Block user", "حظر المستخدم") : t("Unblock user", "إلغاء حظر المستخدم");
          return <button key={kind} className="outline" disabled={action.isPending} onClick={() => {
            if (window.confirm(label + "؟")) action.mutate({ kind });
          }}>{label}</button>;
        })}
      </div>}
      {section === "categories" && query.isSuccess && <form className="panel stack" onSubmit={event => {
        event.preventDefault();
        const form = event.currentTarget;
        const translations = ["en", "ar"].map(language => ({ language, name: form.elements[language].value.trim() }));
        if (translations.every(entry => entry.name)) action.mutate({ kind: "category", translations }, { onSuccess: () => form.reset() });
      }}>
        <h2>{t("New category", "تصنيف جديد")}</h2>
        <label>English <input required name="en" /></label>
        <label>العربية <input required name="ar" /></label>
        <button className="primary" disabled={action.isPending}>{t("Save", "حفظ")}</button>
      </form>}
    </section>
  );
}