/*
  MAISON | Home.jsx

  - الصفحة الرئيسية للمتجر.
  - عرض محتوى الصفحة الرئيسية وأقسام التسوق.
  - توفير روابط الانتقال إلى المنتجات والتصنيفات.
*/

import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useList } from "./hooks";
import { ProductCard, Status } from "./Shared";
import { useText } from "./store";

const categories = [
  ["clothing", ["clothes", "clothing", "ملابس", "الملابس"]],
  ["accessories", ["accessories", "إكسسوارات", "الإكسسوارات"]],
  ["shoes", ["shoes", "footwear", "أحذية", "الأحذية"]],
  ["bags", ["bags", "handbags", "حقائب", "الحقائب"]],
];

const seasonal = [
  ["blazer", "clothing"],
  ["dress", "clothing"],
  ["tote", "bags"],
  ["mule", "shoes"],
];

export default function Home() {
  const t = useText();
  const products = useList("Products");
  const apiCategories = useList("Categories");
  const [joined, setJoined] = useState(() => Boolean(localStorage.getItem("maison.newsletter")));

  return (
    <>
      <section className="wrap hero">
        <div>
          <small className="eyebrow">{t("newArrival")}</small>
          <h1>{t("heroTitle")}</h1>
          <p>{t("heroText")}</p>
          <div className="actions">
            <Link className="primary" to="/shop">{t("shopNow")}</Link>
            <a className="outline" href="#collections">{t("explore")}</a>
          </div>
        </div>

        <figure className="hero-frame">
          <img src="/maison/hero.jpg" alt={t("heroAlt")} fetchPriority="high" />
          <figcaption>● {t("heroCaption")}</figcaption>
        </figure>
      </section>

      <section className="band" id="collections">
        <div className="wrap">
          <small className="eyebrow">{t("curated")}</small>
          <div className="heading"><h2>{t("shopCategory")}</h2><small>{t("fourCategories")}</small></div>

          <div className="four-grid">
            {categories.map(([slug, aliases]) => {
              const match = apiCategories.data?.find((c) =>
                aliases.includes(String(c.name || "").trim().toLowerCase())
              );
              const path = match ? `/categories/${match.id}/products` : `/collections/${slug}`;

              return (
                <Link className="category-card" key={slug} to={path}>
                  <img src={`/maison/${slug}.jpg`} alt="" loading="lazy" />
                  <div className="heading mt-3"><span>{t(slug)}</span><span>↗</span></div>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <small className="eyebrow">{t("selectedWorks")}</small>
          <div className="heading"><h2>{t("featured")}</h2><Link to="/shop">{t("viewAll")}</Link></div>

          <div className="four-grid">
            {seasonal.map(([piece, category]) => (
              <article className="product-card" key={piece}>
                <Link to={`/collections/${category}?piece=${piece}`}>
                  <div className="product-photo">
                    <img src={`/maison/${piece}.jpg`} alt={t(piece)} loading="lazy" />
                  </div>
                  <div className="p-4">
                    <small className="eyebrow">{t(category)}</small><h3>{t(piece)}</h3>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <div className="heading"><h2>{t("available")}</h2><Link to="/shop">{t("viewAll")}</Link></div>
          <Status query={products} />
          <div className="four-grid">
            {products.data?.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      </section>

      <section className="band">
        <div className="wrap">
          <small className="eyebrow">{t("testimonials")}</small>
          <h2>{t("customerSays")}</h2>
          <div className="three-grid">
            {[
              ["Elena Vance", "New York", "quote1"],
              ["Marcus Lindqvist", "Stockholm", "quote2"],
              ["Chloe Dupuis", "Paris", "quote3"],
            ].map(([name, city, key]) => (
              <article className="quote" key={name}>
                <strong className="purple">★★★★★</strong><p>“{t(key)}”</p><hr />
                <div className="heading"><small>{name}</small><small>{city}</small></div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="newsletter" id="community">
        <small className="eyebrow">MAISON EDITORIAL</small>
        <h2>{t("community")}</h2><p>{t("communityText")}</p>
        <form onSubmit={(e) => {
          e.preventDefault();
          localStorage.setItem("maison.newsletter", e.currentTarget.email.value.trim());
          setJoined(true);
        }}>
          <input name="email" type="email" required autoComplete="email" dir="ltr"
            placeholder={t("email")} aria-label={t("email")} />
          <button className="primary">{t("join")}</button>
        </form>
        {joined && <p role="status">{t("saved")}</p>}
      </section>
    </>
  );
}

export function Editorial({ page }) {
  const t = useText();
  const { slug } = useParams();
  const [params] = useSearchParams();
  const category = categories.find(([name]) => name === slug);
  const piece = seasonal.find(([name, group]) => name === params.get("piece") && group === slug);

  if (category) {
    const key = piece?.[0] || slug;
    return (
      <section className="wrap hero">
        <div>
          <small className="eyebrow">MAISON ATELIER</small>
          <h1>{t(key)}</h1><p>{t("storyText")}</p>
          <Link className="primary" to="/shop">{t("shopNow")}</Link>
        </div>
        <figure className="hero-frame"><img src={`/maison/${key}.jpg`} alt={t(key)} /></figure>
      </section>
    );
  }

  return (
    <section className="wrap page narrow">
      <small className="eyebrow">MAISON ATELIER</small>
      <h1>{t(page === "about" ? "ourStory" : "customerCare")}</h1>
      {page === "about" ? <p>{t("storyText")}</p> : (
        <div className="stack">
          <Link to="/forgot-password">{t("forgot")}</Link>
          <Link to="/account/orders">{t("orders")}</Link>
        </div>
      )}
    </section>
  );
}