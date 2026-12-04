import HomeHero from "./HomeHero.jsx";
import Categories from "../components/Categories/Categories.jsx";
import { Link } from "react-router-dom";
import { useState } from "react";
import { useText } from "../components/hooks/catalogApi.js";
import { ProductCard } from "../components/Products/ProductCard.jsx";
import { Status } from "../../layouts/MainLayout.jsx";
import { useProducts } from "../components/hooks/UseProducts.jsx";

export default function Home() {
  const t = useText(),
    products = useProducts();
  const [subscribed, setSubscribed] = useState(() =>
    Boolean(localStorage.getItem("maison.newsletter")),
  );
  return (
    <>
      <HomeHero />
      <Categories />
      <section className="section">
        <div className="wrap">
          <small className="eyebrow">{t("Selected works")}</small>
          <div className="heading">
            <h2>{t("Featured this season")}</h2>
            <Link to="/shop">{t("View all →")}</Link>
          </div>
          <div className="grid-four">
            {[
              [
                "blazer",
                "clothing",
                "Linen Relaxed Blazer",
                "بليزر الكتان",
                285,
                380,
              ],
              [
                "dress",
                "clothing",
                "Silk Drape Midi Dress",
                "فستان الحرير",
                320,
              ],
              [
                "tote",
                "bags",
                "Woven Leather Tote",
                "حقيبة الجلد المنسوج",
                410,
              ],
              ["mule", "shoes", "Sculpted Heel Mule", "حذاء بكعب منحوت", 240],
            ].map(([image, group, en, ar, price, oldPrice]) => (
              <ProductCard
                key={image}
                p={{
                  id: "maison:" + image,
                  kind: "editorial",
                  price,
                  oldPrice,
                  group,
                  name: en,
                  arabicName: ar,
                  image: "/maison/" + image + ".jpg",
                }}
              />
            ))}
          </div>
          <h2 className="mt-10">
            {t("Available in store", "متوفر في المتجر")}
          </h2>
          <Status query={products} />
          {products.isSuccess && !products.data.length && (
            <p>{t("No matching products.")}</p>
          )}
          <div className="grid-four">
            {products.data?.slice(0, 4).map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="wrap">
          <small className="eyebrow">{t("Patron testimonials")}</small>
          <div className="heading">
            <h2>{t("What our customers say")}</h2>
            <p className="muted max-w-sm">{t("Stories from our community")}</p>
          </div>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              [
                "Elena Vance",
                "New York",
                t(
                  "The quality of the linen blazer exceeded every expectation. The cut is impeccable.",
                ),
              ],
              [
                "Marcus Lindqvist",
                "Stockholm",
                t(
                  "Understated luxury. No loud logos, just extraordinary tailoring and craftsmanship.",
                ),
              ],
              [
                "Chloe Dupuis",
                "Paris",
                t(
                  "The packaging was recyclable and refined, and the fit was true to size on first try.",
                ),
              ],
            ].map(([name, city, quote]) => (
              <div key={name}>
                <article className="quote h-full">
                  <b>★★★★★</b>
                  <p>“{quote}”</p>
                  <hr />
                  <small>
                    {name} · {t(city)}
                  </small>
                </article>
              </div>
            ))}
          </div>
        </div>
      </section>
      <section id="community" className="newsletter">
        <small className="eyebrow">{t("Editorial dispatch")}</small>
        <h2>{t("Join the community")}</h2>
        <p>
          {t(
            "Save your interest in private collection previews on this device.",
          )}
        </p>
        {!subscribed && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              localStorage.setItem(
                "maison.newsletter",
                e.currentTarget.email.value,
              );
              setSubscribed(true);
            }}
          >
            <input
              name="email"
              required
              type="email"
              aria-label={t("Email")}
              placeholder={t("Enter your email address")}
            />
            <button className="primary">{t("Save preference")}</button>
          </form>
        )}
        {subscribed && (
          <div>
            <p role="status">{t("Preference saved on this device.")}</p>
            <button
              className="outline"
              onClick={() => {
                localStorage.removeItem("maison.newsletter");
                setSubscribed(false);
              }}
            >
              {t("Remove")}
            </button>
          </div>
        )}
      </section>
    </>
  );
}
