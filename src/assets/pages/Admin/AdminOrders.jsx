import {toast} from "react-toastify";
/*
  MAISON | AdminOrders.jsx

  - واجهة إدارة الطلبات.
  - عرض الطلبات والتعامل مع حالاتها.
  - توفير عمليات الإدارة حسب صلاحيات المستخدم.
*/

import auth from "../../../api/authAxiosInstance.js";
import { Link } from "react-router-dom";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useResource, useText } from "../../components/hooks/catalogApi.js";
import { Notice, Status } from "../../../layouts/MainLayout.jsx";

export default function AdminOrders() {
  const t = useText();
  const [status, setStatus] = useState("Approved");
  const client = useQueryClient();
  const orders = useResource("admin-orders", "admin/orders?status=" + encodeURIComponent(status), true);
  const update = useMutation({onError:()=>toast.error(t("Action failed","تعذر تنفيذ العملية")),
    mutationFn: ({ id, next }) =>
      auth.patch("admin/orders/" + encodeURIComponent(id) + "/status", { status: next }),
    onSuccess:()=>{toast.success(t("Order updated","تم تحديث الطلب"))},onSettled: () => client.invalidateQueries({ queryKey: ["admin-orders"] }),
  });
  const rows = orders.data?.data ?? orders.data?.orders ?? orders.data;
  return (
    <section className="wrap page">
      <Link to="/admin/users">{t("Manage users and catalog", "إدارة المستخدمين والكتالوج")}</Link>
      <h1>{t("Manage orders", "إدارة الطلبات")}</h1>
      <form className="actions" onSubmit={(event) => {
        event.preventDefault();
        const value = event.currentTarget.elements.status.value.trim();
        if (value) setStatus(value);
      }}>
        <label>{t("Status")} <input name="status" defaultValue={status} required /></label>
        <button className="outline">{t("Filter", "تصفية")}</button>
      </form>
      <Status query={orders} />
      <Notice error={update.error} />
      {orders.isSuccess && !Array.isArray(rows) && <p role="alert">{t("Unexpected order format", "صيغة بيانات الطلبات غير معروفة")}</p>}
      {Array.isArray(rows) && !rows.length && <p>{t("No orders", "لا توجد طلبات")}</p>}
      {Array.isArray(rows) && rows.map(order => {
        const id = order.orderId ?? order.id;
        return (
          <form className="panel actions" key={id} onSubmit={(event) => {
            event.preventDefault();
            const next = event.currentTarget.elements.next.value.trim();
            if (id != null && next && next !== order.status) update.mutate({ id, next });
          }}>
            <strong>#{order.orderNumber ?? id}</strong>
            <span>{order.status}</span>
            <label>{t("New status", "الحالة الجديدة")} <input name="next" required placeholder="Delivered" /></label>
            <button className="primary" disabled={update.isPending || id == null}>{t("Save", "حفظ")}</button>
          </form>
        );
      })}
    </section>
  );
}