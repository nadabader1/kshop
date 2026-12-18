/*
  MAISON | ProductCard.jsx

  - بطاقة قابلة لإعادة الاستخدام لعرض المنتج.
  - عرض صورة المنتج واسمه وسعره وتقييمه.
  - إظهار بيانات الخصم عند توفرها.
  - توفير إمكانية الانتقال إلى تفاصيل المنتج.
*/

import { productPricing } from "../hooks/pricing.js";
import { useState } from "react";
import { Link } from "react-router-dom";
import { IconButton, Rating } from "@mui/material";

import Heart from "@mui/icons-material/FavoriteBorder";
import FullHeart from "@mui/icons-material/Favorite";

import { useProducts } from "../hooks/UseProducts.jsx";
import {
  money,
  picture,
  useCollection,
  useText,
} from "../hooks/catalogApi.js";

// صفحات المتجر الحالية تستخدم هذه البطاقة.
// ندمج بيانات المنتج مع أحدث نسخة متاحة في قائمة المنتجات.
export function ProductCard({ p }) {
  const catalog = useProducts();

  const latest = catalog.data?.find(
    (item) => String(item.id) === String(p.id)
  );

  return <ProductCardView p={{ ...p, ...latest }} />;
}

// الصفحة الرئيسية تستعمل هذا الجزء مباشرة.
// كل ما تحتاجه البطاقة موجود في استجابة Home.
export function ProductCardView({ p: product }) {
  const t = useText();
  const shelf = useCollection("wishlist");
  const [broken, setBroken] = useState(null);

  const editorial = product.kind === "editorial";

  const name = editorial
    ? t(product.name, product.arabicName)
    : product.name;

  // بطاقات المجموعات القديمة تفتح المجموعة.
  // منتجات الـ API تفتح صفحة التفاصيل باستخدام رقم المنتج.
  const url = editorial
    ? "/collections/" + product.group
    : "/products/" + encodeURIComponent(product.id);

  const image = editorial
    ? product.image
    : picture(product.image);

  const saved = shelf.loading
    ? !!product.isInWishlist
    : shelf.items.some(
    (item) => String(item.id) === String(product.id)
  );

  const rate = Number(product.rate);
  const rated = rate > 0 && rate <= 5;

  // توحيد الأسعار في الرئيسية والمتجر
  const {
    price,
    oldPrice: original,
    hasDiscount: sale,
    discount,
  } = productPricing(product);

  const labels = {
    clothing: "Clothing",
    accessories: "Accessories",
    bags: "Bags",
    shoes: "Shoes",
  };

  const category = editorial
    ? t(labels[product.group] ?? "Collections")
    : product.brandName || product.categoryName;

  return (
    <article className="product-card">
      <Link to={url}>
        <div className="card-photo">
          {image && broken !== image ? (
            <img
              src={image}
              alt={name}
              loading="lazy"
              onError={() => setBroken(image)}
            />
          ) : (
            <span>{t("No image")}</span>
          )}

          {/* منتجات Home ترجع نسبة الخصم مباشرة في discount. */}
          {sale && (
            <b className="sale-tag" dir="ltr">
              −{discount}%
            </b>
          )}
        </div>

        <div className="card-info">
          <small>{category || "MAISON"}</small>
          <h3>{name}</h3>

          {price != null && (
            <div className="flex flex-wrap items-baseline gap-2">
              <strong>{money(price)}</strong>
              {sale && <del>{money(original)}</del>}
            </div>
          )}

          {editorial ? (
            <small>{t("Collection preview")}</small>
          ) : (
            <div className="flex flex-wrap items-center gap-1">
              <Rating
                readOnly
                size="small"
                precision={0.1}
                value={rated ? rate : 0}
                aria-label={t("Rating")}
              />

              <small>
                {rated ? rate.toFixed(1) : t("Not rated yet")}
              </small>

              {product.reviewsCount != null && (
                <small>({product.reviewsCount})</small>
              )}
            </div>
          )}
        </div>
      </Link>

      {/* القلب خارج رابط المنتج حتى نقدر نحفظه ونبقى في الصفحة. */}
      <IconButton
        className="heart"
        aria-pressed={saved}
        aria-label={
          t(saved ? "Remove from wishlist" : "Save to wishlist") +
          " · " +
          name
        }
        onClick={() => shelf.toggle(product)}
      >
        {saved ? <FullHeart /> : <Heart />}
      </IconButton>
    </article>
  );
}

export default ProductCard;