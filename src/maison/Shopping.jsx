/*
  MAISON | Shopping.jsx

  - تجميع واجهات التسوق والسلة والمفضلة والدفع.
*/

import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { authApi, unwrap } from "../api/client";
import { cartItems, imageUrl, money, useCart, useCartAction, useList, useResource } from "./hooks";
import { ErrorMessage, ProductCard, Status } from "./Shared";
import { useSavedList, useShopStore, useText } from "./store";

function getTotal(data, items) {
  return Number(data?.cartTotal ?? data?.totalPrice ?? data?.total ??
    items.reduce((sum, item) => sum + item.price * item.count, 0));
}

function EmptyBag() {
  const t = useText();
  return <div className="empty"><h2>{t("emptyCart")}</h2><Link className="primary" to="/shop">{t("startShopping")}</Link></div>;
}

function CartLine({ item, action }) {
  const t = useText();
  return (
    <div className="cart-line">
      {item.image && <img src={imageUrl(item.image)} alt="" />}
      <div>
        <Link to={`/products/${item.id}`}><strong>{item.name}</strong></Link>
        <small>{money(item.price)} × {item.count}</small>
      </div>

      {action && <div className="stepper">
        <button aria-label={t("decrease")} disabled={action.isPending || item.count <= 1}
          onClick={() => action.mutate({ action: "update", id: item.cartId, count: item.count - 1 })}>−</button>
        {item.count}
        <button aria-label={t("increase")} disabled={action.isPending}
          onClick={() => action.mutate({ action: "update", id: item.cartId, count: item.count + 1 })}>+</button>
      </div>}

      <div>
        <strong>{money(item.count * item.price)}</strong>
        {action && <button className="text-btn" disabled={action.isPending}
          onClick={() => action.mutate({ action: "remove", id: item.cartId })}>{t("remove")}</button>}
      </div>
    </div>
  );
}

export function Wishlist() {
  const t = useText();
  const nav = useNavigate();
  const { items, save } = useSavedList("wishlist");
  const bag = useCartAction();
  const [moving, setMoving] = useState(false);

  async function moveAll() {
    if (!useShopStore.getState().token) {
      nav("/login", { state: { from: "/wishlist" } });
      return;
    }

    setMoving(true);
    let remaining = [...items];
    try {
      for (const p of items) {
        await bag.mutateAsync({ action: "add", id: p.id });
        remaining = remaining.filter((item) => item.id !== p.id);
        save(remaining);
      }
    } catch {
      // The mutation error is displayed below; unprocessed items stay in the list.
    } finally {
      setMoving(false);
    }
  }

  return (
    <div className="wrap page">
      <small className="eyebrow">{t("home")} / {t("wishlist")}</small>
      <div className="heading">
        <div><h1>{t("myWishlist")}</h1><p>{items.length} {t("savedItems")}</p></div>
        {items.length > 0 && <div className="actions">
          <button className="outline" disabled={moving} onClick={() => save([])}>{t("clear")}</button>
          <button className="primary" disabled={moving} onClick={moveAll}>{t("moveAll")}</button>
        </div>}
      </div>

      <ErrorMessage error={bag.error} />
      {items.length ? (
        <div className="four-grid" inert={moving}>
          {items.map((p) => <ProductCard product={p} key={p.id} />)}
        </div>
      ) : (
        <div className="empty"><span className="text-4xl">♡</span>
          <h2>{t("wishlistEmpty")}</h2><Link className="primary" to="/shop">{t("startShopping")}</Link>
        </div>
      )}
    </div>
  );
}

export function Cart() {
  const t = useText();
  const cart = useCart();
  const action = useCartAction();
  const products = useList("Products");
  const items = cartItems(cart.data);

  return (
    <div className="wrap page">
      <small className="eyebrow">{t("shop")} / {t("cart")}</small>
      <h1>{t("yourCart")}</h1>
      <Status query={cart} /><ErrorMessage error={action.error} />

      {cart.isSuccess && (items.length ? (
        <div className="checkout-layout">
          <section>
            {items.map((item) => <CartLine key={item.cartId} item={item} action={action} />)}
            <div className="actions">
              <Link to="/shop">{t("continueShopping")}</Link>
              <button className="outline" disabled={action.isPending}
                onClick={() => action.mutate({ action: "clear" })}>{t("clear")}</button>
            </div>
          </section>

          <aside className="panel stack">
            <h2>{t("summary")}</h2><hr />
            <div className="heading"><strong>{t("total")}</strong><h2>{money(getTotal(cart.data, items))}</h2></div>
            <Link className="primary" to="/checkout">{t("proceed")}</Link>
          </aside>
        </div>
      ) : <EmptyBag />)}

      {items.length > 0 && <section className="band">
        <h2>{t("related")}</h2>
        <div className="four-grid">
          {products.data?.filter((p) => !items.some((item) => item.id === p.id))
            .slice(0, 4).map((p) => <ProductCard key={p.id} product={p} />)}
        </div>
      </section>}
    </div>
  );
}

export function Checkout() {
  const t = useText();
  const nav = useNavigate();
  const cache = useQueryClient();
  const cart = useCart();
  const profile = useResource("profile", "Profile", true);
  const items = cartItems(cart.data);

  const [step, setStep] = useState("address");
  const [address, setAddress] = useState({});
  const [method, setMethod] = useState("Visa");
  const [received, setReceived] = useState(false);

  const order = useMutation({
    retry: false,
    mutationFn: () => authApi.post("Checkouts", { PaymentMethod: method }),
    onSuccess: ({ data }) => {
      const result = unwrap(data);
      sessionStorage.removeItem("maison.receipt");
      cache.invalidateQueries({ queryKey: ["profile"] });

      const url = typeof result === "string" ? result :
        result?.url ?? result?.sessionUrl ?? result?.checkoutUrl ?? result?.paymentUrl;

      if (typeof url === "string" && /^https:\/\//i.test(url)) {
        window.location.assign(url);
        return;
      }

      const id = result?.orderNumber ?? result?.orderId;
      if (method === "Cash" && id != null) {
        sessionStorage.setItem("maison.receipt", JSON.stringify({
          id, items, total: getTotal(cart.data, items), method,
        }));
        cache.invalidateQueries({ queryKey: ["cart"] });
        nav("/order-success", { replace: true });
        return;
      }

      setReceived(true);
    },
  });

  return (
    <div className="wrap page">
      <small className="eyebrow">MAISON / {t("checkout")}</small>
      <h1>{t("checkout")}</h1><Status query={cart} />

      {cart.isSuccess && (items.length ? (
        <div className="checkout-layout">
          <section>
            {step === "address" ? (
              <form className="stack" onSubmit={(e) => {
                e.preventDefault();
                setAddress(Object.fromEntries(new FormData(e.currentTarget)));
                setStep("payment");
              }}>
                <h2>{t("contactInfo")}</h2>
                <label>{t("email")}
                  <input required name="email" type="email" defaultValue={address.email ?? profile.data?.email ?? ""} />
                </label>
                <h2>{t("shippingAddress")}</h2>

                <div className="two-grid">
                  {["first", "last", "address", "city", "country", "phone"].map((key) => (
                    <label key={key}>{t(key)}
                      <input required name={key} type={key === "phone" ? "tel" : "text"} defaultValue={address[key] ?? ""} />
                    </label>
                  ))}
                </div>

                <small>{t("addressPreview")}</small>
                <button className="primary">{t("continuePayment")}</button>
              </form>
            ) : (
              <div className="stack">
                <h2>{t("payment")}</h2><p>{address.first} {address.last} · {address.city}</p>
                <select aria-label={t("payment")} value={method} disabled={received || order.isPending}
                  onChange={(e) => setMethod(e.target.value)}>
                  <option value="Visa">Visa</option>
                  <option value="Cash">{t("cash")}</option>
                </select>
                <ErrorMessage error={order.error} />

                {received ? <>
                  <p role="status">{t("requestReceived")}</p><Link to="/account/orders">{t("orders")}</Link>
                </> : <>
                  <button className="primary" disabled={order.isPending} onClick={() => order.mutate()}>{t("placeOrder")}</button>
                  <button className="outline" disabled={order.isPending} onClick={() => setStep("address")}>{t("edit")}</button>
                </>}
              </div>
            )}
          </section>

          <aside className="panel">
            <div className="heading"><h2>{t("inBag")}</h2><Link to="/cart">{t("edit")}</Link></div>
            {items.map((item) => <CartLine item={item} key={item.cartId} />)}
            <div className="heading mt-4"><strong>{t("total")}</strong><h2>{money(getTotal(cart.data, items))}</h2></div>
          </aside>
        </div>
      ) : <EmptyBag />)}
    </div>
  );
}

export function Receipt() {
  const t = useText();
  const [params] = useSearchParams();
  const profile = useResource("profile", "Profile", true);
  const id = params.get("orderId") ?? params.get("orderNumber");
  const orders = profile.data?.orders ?? profile.data?.user?.orders ?? [];
  const order = id && Array.isArray(orders) &&
    orders.find((o) => String(o.id ?? o.orderId ?? o.orderNumber) === id);

  let stored;
  try {
    stored = JSON.parse(sessionStorage.getItem("maison.receipt") || "null");
  } catch {
    stored = null;
  }

  const receipt = order ? {
    id, items: cartItems(order), status: order.status,
    method: order.paymentMethod, total: order.totalPrice ?? order.total,
  } : !id ? stored : null;

  return (
    <div className="wrap page narrow">
      <small className="eyebrow">MAISON / RECEIPT</small>
      <h1>{t(receipt && !order ? "orderConfirmed" : "orderStatus")}</h1>
      {receipt ? (
        <div className="panel">
          <h3>#{receipt.id}</h3>{receipt.status && <p>{receipt.status}</p>}
          {receipt.items.map((item) => <CartLine item={item} key={item.cartId} />)}
          <p>{receipt.method} {receipt.total != null && `· ${money(receipt.total)}`}</p>
        </div>
      ) : <p>{t("noReceipt")}</p>}
      <div className="actions">
        <Link className="primary" to="/account/orders">{t("orders")}</Link>
        <Link className="outline" to="/shop">{t("continueShopping")}</Link>
      </div>
    </div>
  );
}