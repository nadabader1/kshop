import { useState } from "react";
import { Link } from "react-router-dom";
import { IconButton, Rating } from "@mui/material";
import Heart from "@mui/icons-material/FavoriteBorder";
import FullHeart from "@mui/icons-material/Favorite";
import { useProducts } from "../hooks/UseProducts.jsx";
import { money, picture, useCollection, useText } from "../hooks/catalogApi.js";

export function ProductCard({ p }) {
  const t = useText();
  const shelf = useCollection("wishlist");
  const catalog = useProducts();
  const [broken, setBroken] = useState(null);
  const editorial = p.kind === "editorial";
  const latest = catalog.data?.find((item) => String(item.id) === String(p.id));
  const product = { ...p, ...latest };
  const name = editorial ? t(p.name, p.arabicName) : product.name;
  const url = editorial
    ? "/collections/" + p.group
    : "/products/" + encodeURIComponent(p.id);
  const image = editorial ? p.image : picture(product.image);
  const saved = shelf.items.some((item) => String(item.id) === String(p.id));
  const rate = Number(product.rate);
  const rated = rate > 0 && rate <= 5;
  // لا نحسب خصماً إلا إذا توفر السعران بوضوح.
  const price = product.price;
  const original = Number(product.oldPrice ?? product.originalPrice);
  const sale = price != null && price >= 0 && original > price;
  const labels = {
    clothing: "Clothing",
    accessories: "Accessories",
    bags: "Bags",
    shoes: "Shoes",
  };
  const category = editorial
    ? t(labels[p.group] ?? "Collections")
    : product.categoryName;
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
          {sale && (
            <b className="sale-tag">
              −{Math.round((100 * (original - price)) / original)}%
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
              <small>{rated ? rate.toFixed(1) : t("Not rated yet")}</small>
            </div>
          )}
        </div>
      </Link>
      {/* القلب خارج الرابط ليبقى المستخدم في الصفحة عند الحفظ. */}
      <IconButton
        className="heart"
        aria-pressed={saved}
        aria-label={
          t(saved ? "Remove from wishlist" : "Save to wishlist") + " · " + name
        }
        onClick={() => shelf.toggle(editorial ? p : product)}
      >
        {saved ? <FullHeart /> : <Heart />}
      </IconButton>
    </article>
  );
}
export default ProductCard;
