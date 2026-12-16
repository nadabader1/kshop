/*
  MAISON | Shopping.jsx

  - تجميع واجهات التسوق والسلة والمفضلة والدفع.
*/

import { useRef, useState } from "react";
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { auth, cartRows, cartTotal, money, imageUrl, unwrap, useCartAction, useData } from "./api.js";
import { useList, useStore } from "./store.js";
import { ErrorText, Field, ProductCard, Status } from "./ui.jsx";

export function Wishlist() {
  const { t } = useTranslation();
  const items = useList("wishlist");
  const session = useStore((s) => s.session);
  const action = useCartAction();
  const nav = useNavigate();
  const [moving, setMoving] = useState(false);

  // ننقل العناصر بالتتابع. إذا فشل أحدها، تبقى العناصر المتبقية بالمفضلة.
  async function moveAll() {
    if (!session) return nav("/login", { state: { from: "/wishlist" } });
    setMoving(true);
    try {
      for (const item of items) {
        await action.mutateAsync({ type: "add", id: item.id });
        useStore.getState().updateList("wishlist", (current) =>
          current.filter((p) => p.id !== item.id));
      }
      nav("/cart");
    } catch {
      // ErrorText يعرض رسالة الطلب الذي فشل.
    } finally {
      setMoving(false);
    }
  }

  return <section className="wrap page">
    <small>MAISON / {t("wishlist")}</small>
    <div className="heading"><h1>{t("wishlist")}</h1>
      {items.length > 0 && <div className="actions">
        <button disabled={moving} onClick={() => useStore.getState().updateList("wishlist", () => [])}>{t("clear")}</button>
        <button className="primary" disabled={moving} onClick={moveAll}>{t("moveAll")}</button>
      </div>}
    </div>
    <ErrorText error={action.error} />
    {items.length ? <div className="four" inert={moving}>
      {items.map((p) => <ProductCard key={p.id} product={p} />)}
    </div> : <div className="empty"><strong>♡</strong><h2>{t("wishlistEmpty")}</h2><Link className="primary" to="/shop">{t("shopNow")}</Link></div>}
  </section>;
}

function EmptyBag() {
  const { t } = useTranslation();
  return <div className="empty"><h2>{t("cartEmpty")}</h2><Link className="primary" to="/shop">{t("continue")}</Link></div>;
}

function BagLines({ rows, action }) {
  const { t } = useTranslation();
  return <div>{rows.map((r) => {
    const src = imageUrl(r.image);
    return <div className="bag-row" key={r.lineId ?? r.id}>
      {src && <img src={src} alt="" />}
      <div className="grow"><Link to={`/products/${r.id}`}>{r.name}</Link><small>{money(r.price)} × {r.count}</small></div>
      {action && <div className="stepper">
        <button disabled={action.isPending || r.count <= 1} onClick={() => action.mutate({ type: "update", id: r.lineId, count: r.count - 1 })}>−</button>
        <span>{r.count}</span>
        <button disabled={action.isPending} onClick={() => action.mutate({ type: "update", id: r.lineId, count: r.count + 1 })}>+</button>
      </div>}
      <div><b>{money(r.price * r.count)}</b>
        {action && <button className="text-button" disabled={action.isPending} onClick={() => action.mutate({ type: "remove", id: r.lineId })}>{t("remove")}</button>}
      </div>
    </div>;
  })}</div>;
}

function Summary({ cart, rows, showItems = false, children }) {
  const { t } = useTranslation();
  return <aside className="panel">
    <h2>{t("summary")}</h2>
    {showItems && <BagLines rows={rows} />}<hr />
    <div className="heading"><strong>{t("total")}</strong><strong>{money(cartTotal(cart, rows))}</strong></div>
    {children}
  </aside>;
}

export function Cart() {
  const { t } = useTranslation();
  const query = useData("Carts", true);
  const action = useCartAction();
  const rows = cartRows(query.data);

  return <section className="wrap page">
    <h1>{t("bag")}</h1><Status query={query} /><ErrorText error={action.error} />
    {query.isSuccess && (rows.length ? <div className="split">
      <div><BagLines rows={rows} action={action} /><div className="actions">
        <Link to="/shop">{t("continue")}</Link>
        <button disabled={action.isPending} onClick={() => action.mutate({ type: "clear" })}>{t("clear")}</button>
      </div></div>
      <Summary cart={query.data} rows={rows}><Link className="primary wide" to="/checkout">{t("checkout")} →</Link></Summary>
    </div> : <EmptyBag />)}
  </section>;
}

export function Checkout() {
  const { t } = useTranslation();
  const nav = useNavigate();
  const { state } = useLocation();
  const cart = useData("Carts", true);
  const rows = cartRows(cart.data);
  const session = useStore((s) => s.session);
  const previous = state?.contact ?? {};

  // عنوان الشحن ينتقل لصفحة المراجعة. عقد Checkouts المرسل يقبل PaymentMethod.
  function continueToPayment(event) {
    event.preventDefault();
    const contact = Object.fromEntries(new FormData(event.currentTarget));
    nav("/payment", { state: { contact } });
  }

  return <section className="wrap page">
    <small>MAISON / {t("checkout")}</small><h1>{t("checkout")}</h1><Status query={cart} />
    {cart.isSuccess && (rows.length ? <div className="split">
      <form className="stack" onSubmit={continueToPayment}>
        <h2>{t("shipping")}</h2>
        {["email", "first", "last", "address", "city", "country", "phone"].map((k) =>
          <Field key={k} name={k} label={t(k)} required type={k === "email" ? "email" : k === "phone" ? "tel" : "text"}
            defaultValue={previous[k] ?? (k === "email" ? session?.owner : "")} />)}
        <small>{t("addressNote")}</small>
        <button className="primary">{t("continuePay")} →</button><Link to="/cart">{t("back")}</Link>
      </form>
      <Summary cart={cart.data} rows={rows} showItems />
    </div> : <EmptyBag />)}
  </section>;
}

export function Payment() {
  const { t } = useTranslation();
  const { state } = useLocation();
  const contact = state?.contact;
  const cart = useData("Carts", true);
  const rows = cartRows(cart.data);
  const locked = useRef(false);
  const [pending, setPending] = useState(false);

  const payment = useMutation({
    retry: false,
    mutationFn: () => auth.post("Checkouts", { PaymentMethod: "Visa" }),
    onSuccess: ({ data }) => {
      const result = unwrap(data);
      const raw = typeof result === "string" ? result :
        result?.checkoutUrl ?? result?.paymentUrl ?? result?.sessionUrl ?? result?.url;

      // إدخال البطاقة يحصل عند مزوّد الدفع. الرد الفارغ يحتاج تحقق من حالة الطلب.
      try {
        const target = new URL(raw);
        if (target.protocol === "https:") {
          window.location.assign(target.href);
          return;
        }
      } catch {
        // بعض ردود الباك إند لا تتضمن رابط تحويل.
      }
      setPending(true);
    },
    onError: (error) => {
      const status = error.response?.status;
      if (!status || status >= 500 || [408, 409].includes(status)) setPending(true);
      else locked.current = false;
    },
  });

  if (!contact?.email) return <Navigate to="/checkout" replace />;

  return <section className="wrap page"><h1>{t("pay")}</h1>
    {pending ? <div className="panel"><p role="status">{t("pending")}</p><Link to="/account/orders">{t("orders")}</Link></div>
      : <><Status query={cart} />{cart.isSuccess && (rows.length ? <div className="split">
        <div className="panel stack">
          <div className="heading"><h2>Visa</h2><Link to="/checkout" state={{ contact }}>{t("edit")}</Link></div>
          <p>{contact.first} {contact.last}<br />{contact.address}، {contact.city}<br />{contact.email}</p>
          <p>{t("paymentNote")}</p><ErrorText error={payment.error} />
          <button className="primary" disabled={payment.isPending} onClick={() => {
            if (locked.current) return;
            locked.current = true;
            payment.mutate();
          }}>{t("payVisa")}</button>
        </div><Summary cart={cart.data} rows={rows} showItems />
      </div> : <EmptyBag />)}</>}
  </section>;
}

export function Receipt() {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const profile = useData("Profile", true);
  const id = params.get("orderId") ?? params.get("orderNumber");
  const orders = profile.data?.orders ?? profile.data?.user?.orders;

  // نعرض الطلب فقط إذا رجع ضمن بيانات الحساب وبنفس الرقم الموجود بالرابط.
  const order = id && Array.isArray(orders) && orders.find((item) =>
    [item.id, item.orderId, item.orderNumber].some((v) => v != null && String(v) === id));

  return <section className="wrap page narrow">
    <h1>{t("receipt")}</h1><Status query={profile} />
    {profile.isSuccess && <div className="panel">{order
      ? <><h2>#{order.orderNumber ?? id}</h2><p>{t("status")} · {order.status}</p><b>{money(order.totalPrice ?? order.total)}</b></>
      : <p>{t("unverified")}</p>}</div>}
    <div className="actions"><Link to="/account/orders">{t("orders")}</Link><Link to="/shop">{t("continue")}</Link></div>
  </section>;
}