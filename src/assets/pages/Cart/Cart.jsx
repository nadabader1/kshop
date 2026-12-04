import { Link } from "react-router-dom";

import useCart from "../../components/hooks/useCart.jsx";
import useAddToCart from "../../components/hooks/useAddToCart.jsx";
import useUpdateCartItem from "../../components/hooks/useUpdateCartItem.jsx";
import useRemoveItemCart from "../../components/hooks/useRemoveItemCart.jsx";
import useClearCart from "../../components/hooks/useClearCart.jsx";

import { useProducts } from "../../components/hooks/UseProducts.jsx";

import {
  cartRows,
  money,
  picture,
  useText,
} from "../../components/hooks/catalogApi.js";

import CartItem from "./CartItem.jsx";
import EmptyCart from "./EmptyCart.jsx";
import CartSummary from "../../components/Cart/CartSummary.jsx";

import {
  Status,
  Notice,
} from "../../../layouts/MainLayout.jsx";

import "./cart.css";

export function Cart() {
  const t = useText();

  // جلب بيانات السلة والمنتجات من الباك إند
  const cart = useCart();
  const products = useProducts();

  // العمليات الخاصة بالسلة
  const add = useAddToCart();
  const update = useUpdateCartItem();
  const remove = useRemoveItemCart();
  const clear = useClearCart();

  // توحيد شكل البيانات القادمة من السيرفر
  const rows = cartRows(cart.data);

  // حساب العدد الإجمالي للقطع
  const totalItems = rows.reduce(
    (sum, item) => sum + item.count,
    0
  );

  // منع تنفيذ أكثر من عملية في الوقت نفسه
  const busy =
    add.isPending ||
    update.isPending ||
    remove.isPending ||
    clear.isPending ||
    cart.isFetching;

  // اقتراح منتجات غير موجودة بالسلة
  const suggestedProducts = (products.data ?? [])
    .filter(
      (product) =>
        !rows.some(
          (item) => String(item.id) === String(product.id)
        )
    )
    .slice(0, 3);

  // تنظيف رسائل العمليات السابقة
  function resetErrors() {
    add.reset();
    update.reset();
    remove.reset();
    clear.reset();
  }

  // تعديل كمية منتج
  function handleUpdate(row, newCount) {
    if (busy || newCount < 1) return;

    resetErrors();

    update.mutate({
      productId: row.cartId,
      count: newCount,
    });
  }

  // حذف منتج بعد تأكيد المستخدم
  function handleRemove(row) {
    if (busy) return;

    const confirmed = window.confirm(
      t(
        `Remove ${row.name} from your cart?`,
        `هل تريدين حذف ${row.name} من السلة؟`
      )
    );

    if (!confirmed) return;

    resetErrors();
    remove.mutate(row.cartId);
  }

  // تفريغ السلة بالكامل
  function handleClear() {
    if (busy) return;

    const confirmed = window.confirm(
      t(
        "Remove all products from your cart?",
        "هل تريدين حذف جميع المنتجات من السلة؟"
      )
    );

    if (!confirmed) return;

    resetErrors();
    clear.mutate();
  }

  // إضافة منتج مقترح
  function handleAdd(product) {
    if (busy) return;

    resetErrors();

    add.mutate({
      id: product.id,
      count: 1,
    });
  }

  return (
    <main className="maison-cart">

      {/* عنوان الصفحة */}
      <div className="cart-breadcrumb">
        <Link to="/shop">{t("Shop", "المتجر")}</Link>
        <span>/</span>
        <span>{t("Bag", "السلة")}</span>

        <span className="cart-step">
          {t("STEP 1 OF 3", "الخطوة ١ من ٣")}
        </span>
      </div>

      <div className="cart-page-heading">
        <h1>
          {t("Your cart", "سلة المشتريات")}

          <span>
            ({totalItems} {t("items", "قطعة")})
          </span>
        </h1>

        {busy && (
          <small role="status">
            {t("Updating cart...", "جارٍ تحديث السلة...")}
          </small>
        )}
      </div>

      {/* حالات التحميل والأخطاء */}
      <Status query={cart} />

      <Notice
        error={
          add.error ||
          update.error ||
          remove.error ||
          clear.error
        }
      />

      {/* حالة السلة الفارغة */}
      {cart.isSuccess && rows.length === 0 && (
        <EmptyCart />
      )}

      {/* محتويات السلة */}
      {cart.isSuccess && rows.length > 0 && (
        <div className="cart-main-grid">

          <section className="cart-products-section">

            {/* المنتجات الموجودة بالسلة */}
            <div aria-busy={busy}>
              {rows.map((row) => (
                <CartItem
                  key={row.cartId}
                  row={row}
                  busy={busy}
                  onUpdate={handleUpdate}
                  onRemove={handleRemove}
                />
              ))}
            </div>

            {/* أزرار إدارة السلة */}
            <div className="cart-bottom-actions">
              <Link to="/shop" className="cart-back-link">
                <span aria-hidden="true">←</span>

                {t("Continue shopping", "متابعة التسوق")}
              </Link>

              <button
                type="button"
                className="cart-clear-btn"
                onClick={handleClear}
                disabled={busy}
              >
                {t("Clear cart", "تفريغ السلة")}
              </button>
            </div>

            {/* المنتجات المقترحة */}
            {suggestedProducts.length > 0 && (
              <section className="cart-suggestions">

                <div className="suggestions-heading">
                  <h2>
                    {t(
                      "Pairs well with your selection",
                      "منتجات قد تعجبك"
                    )}
                  </h2>

                  <small>MAISON ESSENTIALS</small>
                </div>

                <div className="suggestions-grid">
                  {suggestedProducts.map((product) => (
                    <article
                      className="suggestion-card"
                      key={product.id}
                    >
                      <Link
                        to={`/products/${encodeURIComponent(product.id)}`}
                      >
                        <div className="suggestion-image">
                          {product.image ? (
                            <img
                              src={picture(product.image)}
                              alt={product.name}
                              loading="lazy"
                            />
                          ) : (
                            <span>MAISON</span>
                          )}
                        </div>

                        <h3>{product.name}</h3>

                        <p>
                          {product.price != null
                            ? money(product.price)
                            : t(
                                "Price unavailable",
                                "السعر غير متوفر"
                              )}
                        </p>
                      </Link>

                      <button
                        type="button"
                        onClick={() => handleAdd(product)}
                        disabled={busy || product.stock === 0}
                      >
                        {product.stock === 0
                          ? t("Out of stock", "نفدت الكمية")
                          : t("+ ADD TO BAG", "+ إضافة للسلة")}
                      </button>
                    </article>
                  ))}
                </div>
              </section>
            )}
          </section>

          {/* ملخص الطلب */}
          <CartSummary
            data={cart.data}
            rows={rows}
            busy={busy}
          />
        </div>
      )}
    </main>
  );
}

export default Cart;