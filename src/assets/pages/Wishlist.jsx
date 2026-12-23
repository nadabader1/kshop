import {toast} from "react-toastify";
import Skeleton from "@mui/material/Skeleton";
/*
  MAISON | Wishlist.jsx

  - صفحة المنتجات المفضلة.
  - عرض المنتجات المحفوظة وصورها وأسعارها.
  - إتاحة إزالة العناصر من المفضلة.
  - عرض حالة خاصة عند عدم وجود منتجات محفوظة.
*/

import { productPricing } from "../components/hooks/pricing.js";
import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { Rating } from "@mui/material";

import FavoriteIcon from "@mui/icons-material/Favorite";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";

import useAddToCart from "../components/hooks/useAddToCart.jsx";

import { useProducts } from "../components/hooks/UseProducts.jsx";

import { useAuthStore } from "../../store/useAuthStore.jsx";

import {
  useCollection,

  useText,
  money,
  picture,
} from "../components/hooks/catalogApi.js";

import "./wishlist.css";

// ==========================================
// أيقونة الحذف بدون الحاجة إلى استيراد مكتبة
// ==========================================

function DeleteIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 6h18" />
      <path d="M9 6V4h6v2" />
      <path d="M5 6l1 14h12l1-14" />
      <path d="M10 10v6" />
      <path d="M14 10v6" />
    </svg>
  );
}

// ==========================================
// تحديد صاحب المفضلة الحالية
// ==========================================

function getOwner() {
  const token = useAuthStore.getState().token;

  if (!token) return "guest";

  return (
    sessionStorage.getItem("maison.owner") ||
    localStorage.getItem("maison.owner") ||
    "member"
  );
}

// ==========================================
// معرفة كمية المنتج المتوفرة
// ==========================================

function getStock(product) {
  const value =
    product.quantity ??
    product.stock ??
    product.stockQuantity;

  if (
    value == null ||
    value === "" ||
    !Number.isFinite(Number(value))
  ) {
    return null;
  }

  return Math.max(0, Number(value));
}

// ==========================================
// بطاقة المنتج داخل المفضلة
// ==========================================

function WishlistCard({
  product,
  onRemove,
  moving,
}) {
  const t = useText();

  const [imageError, setImageError] = useState(false);

  // تحديد نوع المنتج
  const editorial = product.kind === "editorial";

  // رابط تفاصيل المنتج
  const productLink = editorial
    ? `/collections/${encodeURIComponent(product.group)}`
    : `/products/${encodeURIComponent(product.id)}`;

  // تجهيز صورة المنتج
  const image = editorial
    ? product.image
    : picture(product.image);

  const name = editorial
    ? t(product.name, product.arabicName)
    : product.name;

  // السعر الحالي
  // توحيد أسعار المفضلة مع المتجر
  const {
    price,
    validPrice,
    oldPrice,
    hasDiscount,
    discount: discountPercent,
  } = productPricing(product);

  // تقييم المنتج
  const rating = Math.min(
    5,
    Math.max(0, Number(product.rate) || 0)
  );

  // المخزون
  const stock = getStock(product);

  function getStockLabel() {
    if (editorial) {
      return t("Collection", "مجموعة");
    }

    if (stock === 0) {
      return t("Out of stock", "نفدت الكمية");
    }

    if (stock !== null && stock <= 5) {
      return t("Low stock", "كمية محدودة");
    }

    if (hasDiscount) {
      return t("Sale", "خصم");
    }

    if (stock !== null) {
      return t("In stock", "متوفر");
    }

    return "";
  }

  return (
    <article className="wishlist-card">

      {/* رابط تفاصيل المنتج */}

      <Link
        to={productLink}
        className="wishlist-product-link"
      >

        {/* صورة المنتج */}

        <div className="wishlist-image">

          {image && !imageError ? (
            <img
              src={image}
              alt={name || "MAISON"}
              loading="lazy"
              onError={() => setImageError(true)}
            />
          ) : (
            <div className="wishlist-image-placeholder">
              MAISON
            </div>
          )}

          {/* نسبة الخصم */}

          {hasDiscount && (
            <span className="wishlist-discount">
              {discountPercent}% {t("OFF", "خصم")}
            </span>
          )}
        </div>

        {/* معلومات المنتج */}

        <div className="wishlist-card-body">

          <small className="wishlist-category">
            {product.categoryName ||
              product.group ||
              "MAISON"}
          </small>

          <h2>
            {name || t("Product", "منتج")}
          </h2>

          {/* تقييم المنتج بالنجوم */}

          {!editorial && (
            <div className="wishlist-rating">

              <Rating
                value={rating}
                precision={0.1}
                readOnly
                size="small"
              />

              <span>
                {rating > 0
                  ? rating.toFixed(1)
                  : t("Not rated", "غير مقيّم")}
              </span>
            </div>
          )}

          {/* الأسعار وحالة المخزون */}

          <div className="wishlist-price-row">

            <div className="wishlist-prices">

              <strong>
                {validPrice ? money(price) : "—"}
              </strong>

              {hasDiscount && (
                <del>{money(oldPrice)}</del>
              )}
            </div>

            <span
              className={
                stock === 0
                  ? "wishlist-stock unavailable"
                  : hasDiscount
                  ? "wishlist-stock sale"
                  : "wishlist-stock"
              }
            >
              {getStockLabel()}
            </span>
          </div>
        </div>
      </Link>

      {/* إزالة المنتج من المفضلة */}

      <button
        type="button"
        className="wishlist-heart"
        disabled={moving}
        aria-label={`${t(
          "Remove from wishlist",
          "إزالة من المفضلة"
        )} ${name}`}
        title={t(
          "Remove from wishlist",
          "إزالة من المفضلة"
        )}
        onClick={() => onRemove(product)}
      >
        <FavoriteIcon fontSize="small" />
      </button>

    </article>
  );
}

// ==========================================
// تصميم المفضلة الفارغة
// ==========================================

function EmptyWishlist() {
  const t = useText();

  return (
    <section className="wishlist-empty">

      <div className="wishlist-empty-icon">
        <FavoriteBorderIcon />
      </div>

      <h2>
        {t(
          "Your wishlist is empty",
          "قائمة المفضلة فارغة"
        )}
      </h2>

      <p>
        {t(
          "Explore our new arrivals and save your favorite pieces to revisit anytime.",
          "اكتشفي أحدث المنتجات واحفظي قطعك المفضلة للعودة إليها في أي وقت."
        )}
      </p>

      <Link
        to="/shop"
        className="wishlist-shop-btn"
      >
        {t("Start shopping", "ابدئي التسوق")}

        <ArrowForwardIcon fontSize="small" />
      </Link>

    </section>
  );
}

// ==========================================
// صفحة المفضلة الرئيسية
// ==========================================

export default function Wishlist() {
  const t = useText();

  const navigate = useNavigate();

  // جلب المنتجات المحفوظة في Local Storage
  const wishlist = useCollection("wishlist");

  // جلب أحدث بيانات المنتجات من الباك إند
  const productsQuery = useProducts();

  // إضافة المنتجات إلى السلة
  const addToCart = useAddToCart();

  const [moving, setMoving] = useState(false);

  const [message, saveMessage] = useState(""); function setMessage(m){saveMessage(m);if(m)toast.info(m)}

  const [messageType, setMessageType] =
    useState("success");

  // منع تكرار إرسال الطلب عند الضغط أكثر من مرة
  const movingRef = useRef(false);

  // تحديث بيانات المنتجات المحفوظة
  const products = wishlist.items.map((savedProduct) => {
    if (savedProduct.kind === "editorial") {
      return savedProduct;
    }

    const latestProduct = productsQuery.data?.find(
      (product) =>
        String(product.id) === String(savedProduct.id)
    );

    return {
      ...savedProduct,
      ...latestProduct,
    };
  });

  // المنتجات الممكن إضافتها للسلة
  const purchasable = products.filter(
    (product) =>
      product.kind !== "editorial" &&
      product.id != null &&
      getStock(product) !== 0
  );

  // ==========================================
  // حذف منتج واحد من المفضلة
  // ==========================================

  async function removeProduct(product) {
    if (movingRef.current) return;

    const updatedWishlist = wishlist.items.filter(
      (item) =>
        String(item.id) !== String(product.id)
    );

    // تحديث Local Storage
    if (wishlist.remove) {
      if (!await wishlist.remove(product)) return;
    } else {
      wishlist.save(updatedWishlist);
    }

    setMessageType("success");

    setMessage(
      t(
        "Product removed from your wishlist.",
        "تمت إزالة المنتج من المفضلة."
      )
    );
  }

  // ==========================================
  // حذف جميع المنتجات من المفضلة
  // ==========================================

  async function clearWishlist() {
    if (movingRef.current) return;

    const confirmed = window.confirm(
      t(
        "Are you sure you want to clear your wishlist?",
        "هل أنت متأكدة من حذف جميع المنتجات من المفضلة؟"
      )
    );

    if (!confirmed) return;

    // حفظ مصفوفة فارغة في Local Storage
    if (wishlist.clear) {
      if (!await wishlist.clear()) return;
    } else {
      wishlist.save([]);
    }

    setMessageType("success");

    setMessage(
      t(
        "Your wishlist has been cleared.",
        "تم تفريغ المفضلة بنجاح."
      )
    );
  }

  // ==========================================
  // نقل المنتجات من المفضلة إلى السلة
  // ==========================================

  async function moveAllToCart() {
    if (
      movingRef.current ||
      purchasable.length === 0
    ) {
      return;
    }

    const token = useAuthStore.getState().token;

    // توجيه المستخدم لتسجيل الدخول
    if (!token) {
      navigate("/login", {
        state: {
          from: "/wishlist",
        },
      });

      return;
    }

    const owner = getOwner();

    movingRef.current = true;
    setMoving(true);
    setMessage("");

    let addedCount = 0;
    let failedCount = 0;
    let uncertain = false;

    try {
      for (const product of purchasable) {

        // إيقاف النقل إذا تغير الحساب
        if (
          !useAuthStore.getState().token ||
          getOwner() !== owner
        ) {
          break;
        }

        try {
          // إرسال المنتج إلى السلة في الباك إند
          const response = await addToCart.mutateAsync({
            id: product.id,
            count: 1,silent:true,
          });

          // التأكد من عدم وجود رسالة فشل داخل الرد
          if (
            response?.data?.success === false ||
            response?.data?.isSuccess === false
          ) {
            failedCount++;
            continue;
          }

          // جلب أحدث نسخة من المفضلة
          if (
            getOwner() !== owner ||
            !await wishlist.remove(product)
          ) {
            uncertain = true;
            break;
          }

          addedCount++;

        } catch (error) {
          const status = error.response?.status;

          failedCount++;

          // التوقف إذا لم نتمكن من تأكيد نتيجة العملية
          if (
            !status ||
            status >= 500 ||
            status === 408
          ) {
            uncertain = true;
            break;
          }

          // انتهاء جلسة المستخدم
          if (status === 401 || status === 403) {
            break;
          }
        }
      }

      // عرض نتيجة نقل المنتجات
      if (uncertain) {
        setMessageType("warning");

        setMessage(
          t(
            "Check your cart before trying again.",
            "تحققي من السلة قبل إعادة المحاولة."
          )
        );
      } else if (
        failedCount === 0 &&
        addedCount === products.length
      ) {
        setMessageType("success");

        setMessage(
          t(
            "All products were moved to your cart.",
            "تم نقل جميع المنتجات إلى السلة بنجاح."
          )
        );
      } else if (addedCount > 0) {
        setMessageType("warning");

        setMessage(
          t(
            `${addedCount} products moved. The remaining items are still in your wishlist.`,
            `تم نقل ${addedCount} من المنتجات، وبقيت المنتجات الأخرى في المفضلة.`
          )
        );
      } else {
        setMessageType("error");

        setMessage(
          t(
            "Unable to move products. Please try again.",
            "تعذر نقل المنتجات. حاولي مرة أخرى."
          )
        );
      }

    } finally {
      movingRef.current = false;
      setMoving(false);
    }
  }

  // ==========================================
  // واجهة المفضلة
  // ==========================================

  return (
    <main className="wishlist-page">

      {wishlist.pending > 0 && (
        <p role="status">
          {t(
            "Some items are still on this device. Sign in again to retry.",
            "بعض المنتجات محفوظة محلياً. سجلي الدخول مجدداً لإعادة المحاولة."
          )}
        </p>
      )}

      {/* مسار التنقل */}

      <nav
        className="wishlist-breadcrumb"
        aria-label={t(
          "Breadcrumb",
          "مسار التنقل"
        )}
      >
        <Link to="/">
          {t("Home", "الرئيسية")}
        </Link>

        <span>/</span>

        <strong>
          {t("Wishlist", "المفضلة")}
        </strong>
      </nav>

      {/* عنوان الصفحة */}

      <header className="wishlist-header">

        <div>
          <h1>
            {t("My Wishlist", "قائمة المفضلة")}
          </h1>

          <p aria-live="polite">
            {products.length}{" "}
            {t("saved items", "منتجات محفوظة")}
          </p>
        </div>

        {/* أزرار التحكم بالمفضلة */}

        {products.length > 0 && (
          <div className="wishlist-actions">

            <button
              type="button"
              className="wishlist-clear-btn"
              onClick={clearWishlist}
              disabled={moving}
            >
              <DeleteIcon />

              {t("Clear list", "تفريغ القائمة")}
            </button>

            <span
              className="wishlist-divider"
              aria-hidden="true"
            />

            <button
              type="button"
              className="wishlist-move-btn"
              onClick={moveAllToCart}
              disabled={
                moving ||
                purchasable.length === 0
              }
            >
              {moving
                ? t(
                    "Moving...",
                    "جارٍ نقل المنتجات..."
                  )
                : purchasable.length === products.length
                ? t(
                    "Move all to bag",
                    "نقل الكل إلى السلة"
                  )
                : t(
                    "Move available items to bag",
                    "نقل المنتجات المتاحة للسلة"
                  )}
            </button>

          </div>
        )}
      </header>

      {/* رسائل النجاح والخطأ */}

      {message && (
        <div
          className={`wishlist-message ${messageType}`}
          role="status"
        >
          <span>{message}</span>

          <Link to="/cart">
            {t("View cart", "عرض السلة")}
          </Link>
        </div>
      )}

      {/* معالجة مشكلة تحديث بيانات المنتجات */}

      {productsQuery.isError && products.length > 0 && (
        <div
          className="wishlist-message warning"
          role="alert"
        >
          <span>
            {t(
              "Current prices and availability could not be refreshed.",
              "تعذر تحديث الأسعار والمخزون. يتم عرض البيانات المحفوظة."
            )}
          </span>

          <button
            type="button"
            onClick={() => productsQuery.refetch()}
          >
            {t("Try again", "إعادة المحاولة")}
          </button>
        </div>
      )}

      {/* المنتجات المحفوظة */}

      {products.length > 0 ? (
        <section
          className="wishlist-grid"
          aria-busy={moving}
          aria-label={t(
            "Saved products",
            "المنتجات المحفوظة"
          )}
        >

          {products.map((product) => (
            <WishlistCard
              key={`${product.kind || "product"}-${product.id}`}
              product={product}
              moving={moving}
              onRemove={removeProduct}
            />
          ))}

        </section>
      ) : (
        wishlist.loading ? (
          <div role="status" aria-label={t("Loading…")}><Skeleton variant="rounded" height={140}/><Skeleton width="75%" height={34}/><Skeleton width="45%"/></div>
        ) : wishlist.error ? (
          <button onClick={wishlist.retry}>
            {t(
              "Retry wishlist",
              "إعادة تحميل المفضلة"
            )}
          </button>
        ) : (
          <EmptyWishlist />
        )
      )}

    </main>
  );
}