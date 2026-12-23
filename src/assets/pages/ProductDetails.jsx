import {toast} from "react-toastify";
/*
  MAISON | ProductDetails.jsx

  - عرض التفاصيل الخاصة بالمنتج المحدد.
  - عرض الصور والوصف والأسعار والتقييمات.
  - السماح للمستخدم بتحديد الكمية المطلوبة.
  - توفير خيارات الإضافة للسلة والمفضلة.
*/

import { productPricing } from "../components/hooks/pricing.js";
import { useEffect, useRef, useState } from "react";

import {
  Link,
  useLocation,
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import { Rating } from "@mui/material";

import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import FavoriteIcon from "@mui/icons-material/Favorite";
import ShoppingBagOutlinedIcon from "@mui/icons-material/ShoppingBagOutlined";
import OpenInFullIcon from "@mui/icons-material/OpenInFull";
import CloseIcon from "@mui/icons-material/Close";

import auth from "../../api/authAxiosInstance.js";

import useProduct from "../components/hooks/UseProduct.jsx";
import useAddToCart from "../components/hooks/useAddToCart.jsx";

import { useProducts } from "../components/hooks/UseProducts.jsx";

import { useAuthStore } from "../../store/useAuthStore.jsx";

import {
  useText,
  useCollection,
  money,
  picture,
} from "../components/hooks/catalogApi.js";

import { ProductCard } from "../components/Products/ProductCard.jsx";

import ReviewItem from "../components/ReviewItem.jsx";

import {
  Notice,
  Status,
} from "../../layouts/MainLayout.jsx";

import "./productDetails.css";

// إعادة ضبط الكمية والصورة عند الانتقال إلى منتج آخر
export default function ProductDetails() {
  const { id } = useParams();

  return <ProductPage key={id} id={id} />;
}

function ProductPage({ id }) {
  const t = useText();

  const navigate = useNavigate();
  const location = useLocation();

  const queryClient = useQueryClient();

  // جلب المنتج وجميع المنتجات المقترحة
  const productQuery = useProduct(id);
  const productsQuery = useProducts();

  const product = productQuery.data;

  // معرفة حالة تسجيل الدخول
  const token = useAuthStore((state) => state.token);

  // إدارة السلة والمفضلة وآخر المنتجات المشاهدة
  const addToCart = useAddToCart();
  const wishlist = useCollection("wishlist");
  const recent = useCollection("recent");

  // حالات واجهة المستخدم
  const [imageIndex, setImageIndex] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [failedImages, setFailedImages] = useState([]);

  const dialogRef = useRef(null);

  // حفظ آخر المنتجات التي شاهدها المستخدم
  useEffect(() => {
    if (!product?.id) return;

    if (
      String(recent.items[0]?.id) === String(product.id)
    ) {
      return;
    }

    const currentProduct = {
      id: product.id,
      name: product.name,
      image: product.image,
      price: product.price,
      finalPrice: product.finalPrice,
      discount: product.discount,
    };

    const remainingProducts = recent.items.filter(
      (item) => String(item.id) !== String(product.id)
    );

    recent.save(
      [currentProduct, ...remainingProducts].slice(0, 8)
    );
  }, [product, recent]);

  // إرسال مراجعة المنتج باستخدام المسار الموجود بمشروعك
  const reviewMutation = useMutation({onError:()=>toast.error(t("Action failed","تعذر تنفيذ العملية")),
    mutationFn: async ({ rating, text }) => {
      const response = await auth.post(
        `Products/${encodeURIComponent(id)}/reviews`,
        {
          Rating: rating,
          Comment: text,
        }
      );

      return response.data;
    },

    // تحديث بيانات المنتج والتقييمات بعد نجاح العملية
    onSuccess: async () => {toast.success(t("Review submitted","تم إرسال التقييم"));
      setStars(0);
      setComment("");

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["product"],
        }),

        queryClient.invalidateQueries({
          queryKey: ["catalog"],
        }),
      ]);
    },
  });

  // معالجة حالة التحميل أو عدم وجود المنتج
  if (!product) {
    return (
      <div className="wrap page">
        <Status query={productQuery} />

        {productQuery.isSuccess && (
          <div className="pd-empty">
            <h2>
              {t(
                "Product unavailable",
                "المنتج غير متوفر"
              )}
            </h2>

            <Link to="/shop">
              {t("Return to shop", "العودة للمتجر")}
            </Link>
          </div>
        )}
      </div>
    );
  }

  // التوجيه لتسجيل الدخول
  const goToLogin = () => {
    navigate("/login", {
      state: {
        from: location.pathname,
      },
    });
  };

  // تجهيز الصور القادمة من السيرفر
  const extraImages = Array.isArray(product.subImages)
    ? product.subImages
    : [];

  const images = [
    ...new Set(
      [
        product.image,
        ...extraImages.map((image) =>
          typeof image === "string"
            ? image
            : image?.image ?? image?.url
        ),
      ]
        .map(picture)
        .filter(
          (image) =>
            image && !failedImages.includes(image)
        )
    ),
  ];

  const activeImage = images[imageIndex] || images[0];

  // التعامل مع الصور غير الصالحة
  function handleImageError(image) {
    setFailedImages((previous) => [
      ...previous,
      image,
    ]);

    setImageIndex(0);
  }

  // معلومات السعر
  // السعر الأصلي والسعر النهائي ونسبة الخصم
  const {
    price,
    validPrice,
    oldPrice,
    hasDiscount,
    discount,
  } = productPricing(product);

  // التحقق من المخزون
  const rawStock = product.quantity ?? product.stock;

  const stock =
    rawStock != null && Number.isFinite(Number(rawStock))
      ? Math.max(0, Math.floor(Number(rawStock)))
      : null;

  const outOfStock = stock === 0;

  const validQuantity =
    quantity >= 1 &&
    Number.isInteger(quantity) &&
    (stock === null || quantity <= stock);

  // التقييمات
  const reviews = Array.isArray(product.reviews)
    ? product.reviews
    : [];

  const rating = Math.min(
    5,
    Math.max(0, Number(product.rate) || 0)
  );

  const reviewCount =
    product.reviewsCount ??
    product.reviewCount ??
    reviews.length;

  // التحقق من حالة المفضلة
  const isFavorite = wishlist.loading
    ? !!product.isInWishlist
    : wishlist.items.some(
    (item) => String(item.id) === String(product.id)
  );

  function toggleFavorite() {
    wishlist.toggle({
      id: product.id,
      name: product.name,
      image: product.image,
      price: product.price,
      finalPrice: product.finalPrice,
      discount: product.discount,
      rate: product.rate,
      categoryName: product.categoryName,
    });
  }

  // إضافة للسلة
  function handleAddToCart() {
    if (!token) {
      goToLogin();
      return;
    }

    if (
      addToCart.isPending ||
      outOfStock ||
      !validQuantity ||
      !validPrice
    ) {
      return;
    }

    addToCart.mutate({
      id: product.id,
      count: quantity,
    });
  }

  // إرسال التقييم
  function handleReview(event) {
    event.preventDefault();

    if (!token) {
      goToLogin();
      return;
    }

    if (
      stars < 1 ||
      stars > 5 ||
      !comment.trim() ||
      reviewMutation.isPending
    ) {
      return;
    }

    reviewMutation.mutate({
      rating: stars,
      text: comment.trim(),
    });
  }

  // اختيار منتجات مقترحة مع إعطاء الأولوية لنفس التصنيف
  const relatedProducts = (productsQuery.data ?? [])
    .filter(
      (item) => String(item.id) !== String(product.id)
    )
    .sort(
      (a, b) =>
        Number(b.categoryId === product.categoryId) -
        Number(a.categoryId === product.categoryId)
    )
    .slice(0, 4);

  const categoryLink =
    product.categoryId != null
      ? `/categories/${encodeURIComponent(product.categoryId)}/products`
      : "/shop";

  return (
    <main className="pd-page">

      {/* مسار التنقل */}
      <nav
        className="pd-breadcrumb"
        aria-label={t("Breadcrumb", "مسار التنقل")}
      >
        <Link to="/">{t("Home", "الرئيسية")}</Link>

        <span>/</span>

        <Link to="/shop">{t("Shop", "المتجر")}</Link>

        {product.categoryName && (
          <>
            <span>/</span>

            <Link to={categoryLink}>
              {product.categoryName}
            </Link>
          </>
        )}

        <span>/</span>

        <strong>{product.name}</strong>
      </nav>

      <section className="pd-layout">

        {/* معرض صور المنتج */}
        <div className="pd-gallery">

          <div className="pd-main-image">

            {activeImage ? (
              <img
                src={activeImage}
                alt={product.name}
                onError={() =>
                  handleImageError(activeImage)
                }
              />
            ) : (
              <div className="pd-placeholder">
                MAISON
              </div>
            )}

            {hasDiscount && (
              <span className="pd-discount-badge">
                {discount}% {t("OFF", "خصم")}
              </span>
            )}

            {activeImage && (
              <button
                type="button"
                className="pd-zoom"
                aria-label={t(
                  "Enlarge image",
                  "تكبير الصورة"
                )}
                onClick={() =>
                  dialogRef.current?.showModal()
                }
              >
                <OpenInFullIcon fontSize="small" />
              </button>
            )}
          </div>

          {/* الصور المصغرة */}
          {images.length > 1 && (
            <div className="pd-thumbnails">
              {images.map((image, index) => (
                <button
                  key={image}
                  type="button"
                  aria-pressed={image === activeImage}
                  className={
                    image === activeImage
                      ? "pd-thumb active"
                      : "pd-thumb"
                  }
                  onClick={() => setImageIndex(index)}
                >
                  <img
                    src={image}
                    alt={`${product.name} ${index + 1}`}
                    loading="lazy"
                    onError={() =>
                      handleImageError(image)
                    }
                  />
                </button>
              ))}
            </div>
          )}

          {/* نافذة تكبير الصورة */}
          <dialog
            ref={dialogRef}
            className="pd-dialog"
            aria-label={product.name}
          >
            <button
              type="button"
              aria-label={t("Close", "إغلاق")}
              onClick={() => dialogRef.current?.close()}
            >
              <CloseIcon />
            </button>

            {activeImage && (
              <img
                src={activeImage}
                alt={product.name}
              />
            )}
          </dialog>
        </div>

        {/* معلومات المنتج */}
        <div className="pd-information">

          <small className="pd-category">
            {product.categoryName || "MAISON"}
          </small>

          <h1>{product.name}</h1>

          {/* عرض العلامة التجارية والانتقال إلى منتجاتها */}
          {product.brandName && (
            <p>
              {t("Brand", "العلامة التجارية")}
              {" · "}

              <Link
                to={"/shop?brandId=" + product.brandId}
              >
                {product.brandName}
              </Link>
            </p>
          )}

          {/* عرض القسم الفرعي الخاص بالمنتج */}
          {product.subCategoryName && (
            <p>
              {t("Subcategory", "القسم الفرعي")}
              {" · "}

              <Link
                to={
                  "/shop?categoryId=" +
                  product.categoryId +
                  "&subCategoryId=" +
                  product.subCategoryId
                }
              >
                {product.subCategoryName}
              </Link>
            </p>
          )}

          {/* متوسط التقييم */}
          <a href="#reviews" className="pd-rating">
            <Rating
              value={rating}
              precision={0.1}
              readOnly
              size="small"
            />

            <strong>{rating.toFixed(1)}</strong>

            <span>
              ({reviewCount} {t("reviews", "مراجعة")})
            </span>
          </a>

          {/* السعر والخصم */}
          <div className="pd-price">
            <strong>
              {validPrice
                ? money(price)
                : t("Unavailable", "غير متوفر")}
            </strong>

            {hasDiscount && (
              <>
                <del>{money(oldPrice)}</del>

                <span>
                  {discount}% {t("OFF", "خصم")}
                </span>
              </>
            )}
          </div>

          {/* عرض معلومات اللون والمقاس عند توفرها */}
          {typeof product.color === "string" &&
            product.color && (
              <div className="pd-attribute">
                <strong>{t("Color", "اللون")}</strong>

                <span>{product.color}</span>
              </div>
            )}

          {typeof product.size === "string" &&
            product.size && (
              <div className="pd-attribute">
                <strong>{t("Size", "المقاس")}</strong>

                <span>{product.size}</span>
              </div>
            )}

          {/* التحكم بالكمية */}
          <div className="pd-quantity-row">
            <div className="pd-quantity">

              <button
                type="button"
                aria-label={t(
                  "Decrease quantity",
                  "تقليل الكمية"
                )}
                disabled={
                  quantity <= 1 || addToCart.isPending
                }
                onClick={() =>
                  setQuantity((value) =>
                    Math.max(1, value - 1)
                  )
                }
              >
                −
              </button>

              <span aria-live="polite">
                {quantity}
              </span>

              <button
                type="button"
                aria-label={t(
                  "Increase quantity",
                  "زيادة الكمية"
                )}
                disabled={
                  addToCart.isPending ||
                  (stock !== null && quantity >= stock)
                }
                onClick={() =>
                  setQuantity((value) => value + 1)
                }
              >
                +
              </button>
            </div>

            <span
              className={
                outOfStock
                  ? "pd-stock unavailable"
                  : "pd-stock"
              }
            >
              {outOfStock
                ? t("Out of stock", "نفدت الكمية")
                : stock === null
                  ? t(
                      "Availability checked at checkout",
                      "يتم التحقق من التوفر عند الطلب"
                    )
                  : t(
                      `In stock · ${stock} available`,
                      `متوفر · ${stock} قطعة`
                    )}
            </span>
          </div>

          {/* إضافة المنتج للسلة */}
          <button
            type="button"
            className="pd-add-cart"
            onClick={handleAddToCart}
            disabled={
              outOfStock ||
              !validQuantity ||
              !validPrice ||
              addToCart.isPending
            }
          >
            <ShoppingBagOutlinedIcon />

            {addToCart.isPending
              ? t("Adding...", "جارٍ الإضافة...")
              : outOfStock
                ? t("Out of stock", "نفدت الكمية")
                : `${t("Add to cart", "إضافة للسلة")} ${
                    validPrice
                      ? `— ${money(price * quantity)}`
                      : ""
                  }`}
          </button>

          {/* إضافة وإزالة المفضلة */}
          <button
            type="button"
            className={
              isFavorite
                ? "pd-wishlist saved"
                : "pd-wishlist"
            }
            aria-pressed={isFavorite}
            onClick={toggleFavorite}
          >
            {isFavorite ? (
              <FavoriteIcon />
            ) : (
              <FavoriteBorderIcon />
            )}

            {isFavorite
              ? t(
                  "Remove from wishlist",
                  "إزالة من المفضلة"
                )
              : t(
                  "Save to wishlist",
                  "إضافة للمفضلة"
                )}
          </button>

          <Notice error={addToCart.error} />

          {addToCart.isSuccess && (
            <Link className="pd-success" to="/cart">
              {t(
                "Added successfully · View cart",
                "تمت الإضافة بنجاح · عرض السلة"
              )}
            </Link>
          )}

          {/* وصف المنتج */}
          <p className="pd-description">
            {product.description ||
              t(
                "No description available.",
                "لا يوجد وصف متوفر لهذا المنتج."
              )}
          </p>

          {/* التفاصيل القابلة للفتح والإغلاق */}
          <div className="pd-accordions">

            <details open>
              <summary>
                {t("DETAILS & FIT", "تفاصيل المنتج")}
              </summary>

              <div className="pd-spec">
                <span>
                  {t("Product number", "رقم المنتج")}
                </span>

                <strong>{product.id}</strong>
              </div>

              {product.categoryName && (
                <div className="pd-spec">
                  <span>
                    {t("Category", "التصنيف")}
                  </span>

                  <strong>
                    {product.categoryName}
                  </strong>
                </div>
              )}

              {stock !== null && (
                <div className="pd-spec">
                  <span>
                    {t(
                      "Available quantity",
                      "الكمية المتوفرة"
                    )}
                  </span>

                  <strong>{stock}</strong>
                </div>
              )}
            </details>

            <details>
              <summary>
                {t(
                  "MATERIALS & CARE",
                  "الخامات والعناية"
                )}
              </summary>

              <p>
                {typeof product.material === "string" &&
                product.material
                  ? product.material
                  : t(
                      "Material information is unavailable.",
                      "معلومات الخامات غير متوفرة."
                    )}
              </p>
            </details>

            <details>
              <summary>
                {t(
                  "SHIPPING & RETURNS",
                  "الشحن والاسترجاع"
                )}
              </summary>

              <p>
                {t(
                  "Review shipping options at checkout.",
                  "يمكنك مراجعة خيارات الشحن عند إتمام الطلب."
                )}
              </p>
            </details>
          </div>
        </div>
      </section>

      {/* تقييمات المنتج */}
      <section id="reviews" className="pd-reviews">

        <h2>
          {t("Customer reviews", "تقييمات العملاء")}
        </h2>

        <div className="pd-review-layout">

          <form
            className="pd-review-form"
            onSubmit={handleReview}
          >
            <h3>
              {t("Write a review", "أضيفي تقييمًا")}
            </h3>

            <Rating
              name="product-rating"
              value={stars}
              disabled={reviewMutation.isPending}
              onChange={(_, value) =>
                setStars(value || 0)
              }
            />

            <textarea
              required
              rows={5}
              aria-label={t(
                "Your review",
                "تعليقك"
              )}
              placeholder={t(
                "Share your experience with this product...",
                "شاركينا تجربتك مع هذا المنتج..."
              )}
              value={comment}
              disabled={reviewMutation.isPending}
              onChange={(event) =>
                setComment(event.target.value)
              }
            />

            <button
              type="submit"
              disabled={
                !stars ||
                !comment.trim() ||
                reviewMutation.isPending
              }
            >
              {reviewMutation.isPending
                ? t("Submitting...", "جارٍ الإرسال...")
                : t("Submit review", "إرسال التقييم")}
            </button>

            {!token && (
              <Link to="/login">
                {t(
                  "Sign in to submit a review",
                  "سجلي الدخول لإرسال تقييمك"
                )}
              </Link>
            )}

            <Notice error={reviewMutation.error} />

            {reviewMutation.isSuccess && (
              <p className="pd-success" role="status">
                {t(
                  "Review submitted successfully.",
                  "تم إرسال تقييمك بنجاح."
                )}
              </p>
            )}
          </form>

          {/* عرض مراجعات العملاء */}
          <div className="pd-review-list">
            {reviews.length > 0 ? (
              reviews.map((review, index) => (
                <ReviewItem
                  key={review.id ?? index}
                  review={review}
                />
              ))
            ) : (
              <p>
                {t(
                  "No reviews yet. Be the first to review this product.",
                  "لا توجد مراجعات حتى الآن. كوني أول من يقيّم المنتج."
                )}
              </p>
            )}
          </div>
        </div>
      </section>

      {/* منتجات مقترحة */}
      {relatedProducts.length > 0 && (
        <section className="pd-related">

          <div className="pd-related-heading">
            <h2>
              {t(
                "You might also like",
                "منتجات قد تعجبك"
              )}
            </h2>

            <Link to="/shop">
              {t(
                "View curated capsule",
                "عرض جميع المنتجات"
              )}{" "}
              →
            </Link>
          </div>

          <div className="pd-related-grid">
            {relatedProducts.map((item) => (
              <ProductCard
                key={item.id}
                p={item}
              />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}