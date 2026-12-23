/*
  MAISON | Home.jsx

  - الصفحة الرئيسية للمتجر.
  - عرض محتوى الصفحة الرئيسية وأقسام التسوق.
  - توفير روابط الانتقال إلى المنتجات والتصنيفات.
*/

import { useState } from "react";
import { Link } from "react-router-dom";

import {
  useResource,
  useText,
} from "../components/hooks/catalogApi.js";

import { ProductCardView } from "../components/Products/ProductCard.jsx";
import { Status } from "../../layouts/MainLayout.jsx";

// هذا هو مسار صفحة منتجات الصنف الموجود أصلًا في router.jsx.
// صفحة المنتجات تقرأ categoryId وترسله إلى Products API.
const categoryPath = (id) =>
  "/categories/" + encodeURIComponent(id) + "/products";

// السلايدر يستقبل البانرات من استجابة Home نفسها.
function BannerSlider({ banners }) {
  const t = useText();
  const [position, setPosition] = useState(0);

  if (!banners.length) return null;

  const index = position % banners.length;
  const banner = banners[index];

  // في بانر الصنف، linkValue يحمل رقم الصنف حتى لو وصل كنص.
  const to =
    banner.linkType === "Category" && banner.linkValue != null
      ? categoryPath(banner.linkValue)
      : "/shop";

  // بعد آخر بانر نرجع للأول، ومن الأول نقدر نرجع للأخير.
  function move(step) {
    setPosition(
      (previous) => (previous + step + banners.length) % banners.length
    );
  }

  return (
    <section className="wrap hero home-hero">
      <div>
        <h1>{banner.title}</h1>
        <p>{banner.subtitle}</p>

        <Link className="primary" to={to}>
          {t("Shop Now", "تسوّق الآن")}
        </Link>

        {banners.length > 1 && (
          <div className="actions">
            <button
              type="button"
              className="outline"
              onClick={() => move(-1)}
            >
              {t("Previous", "السابق")}
            </button>

            <span aria-live="polite">
              {index + 1} / {banners.length}
            </span>

            <button
              type="button"
              className="outline"
              onClick={() => move(1)}
            >
              {t("Next", "التالي")}
            </button>
          </div>
        )}
      </div>

      <figure>
        <Link to={to}>
          <img
            src={banner.image}
            alt={banner.title}
            fetchPriority="high"
          />
        </Link>
      </figure>
    </section>
  );
}

// أقسام المنتجات تحمل نفس الحقول من السيرفر.
// نعيد استخدام نفس العرض للعروض والجديد والأكثر مبيعًا وأقسام الأصناف.
function ProductSection({ title, products, to = "/shop" }) {
  const t = useText();

  // مثلًا، الأعلى تقييمًا ممكن يكون فارغًا قبل وصول تقييمات.
  if (!products?.length) return null;

  return (
    <section className="section">
      <div className="wrap">
        <div className="heading">
          <h2>{title}</h2>

          {to && (
            <Link to={to}>
              {t("View all", "عرض الكل")}
            </Link>
          )}
        </div>

        <Strip>
          {products.map((product) => (
            <ProductCardView key={product.id} p={product} />
          ))}
        </Strip>
      </div>
    </section>
  );
}

export default function Home() {
  const t = useText();

  // baseURL في Axios ينتهي بـ /api/، لهذا نمرّر Home فقط.
  // useResource يضع اللغة في مفتاح React Query.
  // عند تغيير اللغة يرسل Axios قيمة Accept-Language المناسبة.
  // جلب العلامات التجارية من السيرفر
  const brands = useResource(
    "brands",
    "Brands"
  );

  // التحكم بعرض أول ثماني علامات أو جميع العلامات
  const [allBrands, showBrands] = useState(false);

  const query = useResource("home", "Home");

  const [subscribed, setSubscribed] = useState(() =>
    Boolean(localStorage.getItem("maison.newsletter"))
  );

  // Status الموجود في المشروع يعرض التحميل أو الخطأ وزر إعادة المحاولة.
  if (!query.isSuccess) {
    return (
      <div className="wrap section">
        <Status query={query} />
      </div>
    );
  }

  const home = query.data;

  return (
    <>
      {/* 1. بانرات الصفحة الرئيسية */}
      <BannerSlider banners={home.banners ?? []} />

      {/* 2. جميع الأصناف بصورها وأعداد منتجاتها من السيرفر */}
      <section id="collections" className="section">
        <div className="wrap">
          <div className="heading">
            <h2>{t("Shop by category", "تسوّق حسب الصنف")}</h2><Link to="/shop">{t("View all","عرض الكل")}</Link>
          </div>

          <Strip>
            {(home.categories ?? []).map((category) => (
              <Link
                key={category.id}
                className="category"
                to={categoryPath(category.id)}
              >
                {/* image رابط كامل ويمكن عرضه مباشرة. */}
                {category.image && (
                  <img
                    src={category.image}
                    alt=""
                    loading="lazy"
                  />
                )}

                <span>{category.name}</span>

                <small>
                  {t("Products", "المنتجات")} · {category.productsCount}
                </small>
              </Link>
            ))}
          </Strip>
        </div>
      </section>

      {/* قسم العلامات التجارية */}
      <section className="section">

        <div className="wrap">

          <div className="heading">

            <h2>
              {t(
                "Shop by brand",
                "تسوّقي حسب العلامة التجارية"
              )}
            </h2>

            {(brands.data?.length ?? 0) > 8 && (
              <button
                onClick={() =>
                  showBrands(!allBrands)
                }

                aria-expanded={allBrands}
              >
                {allBrands
                  ? t("Show less", "عرض أقل")
                  : t("View all", "عرض الكل")}
              </button>
            )}

          </div>

          <Status query={brands} />

          <div className="grid-four">

            {(brands.data ?? [])
              .slice(
                0,
                allBrands ? undefined : 8
              )
              .map((brand) => (

                <Link
                  key={brand.id}
                  to={"/shop?brandId=" + brand.id}
                  className="category"
                >

                  {brand.image && (
                    <img
                      loading="lazy"
                      style={{
                        objectFit: "contain",
                        height: 104,
                        background: "white",
                      }}
                      src={brand.image}
                      alt=""
                    />
                  )}

                  <span>{brand.name}</span>

                  <small>
                    {t("Products", "المنتجات")}
                    {" · "}
                    {brand.productsCount}
                  </small>

                </Link>
              ))}

          </div>
        </div>
      </section>

      {/* 3–6. نحافظ على ترتيب الأقسام المطلوب */}
      <ProductSection
        title={t("Deals", "العروض")}
        products={home.deals}
      />

      <ProductSection
        title={t("New arrivals", "وصل حديثًا")}
        products={home.newArrivals}
      />

      <ProductSection
        title={t("Best sellers", "الأكثر مبيعًا")}
        products={home.bestSellers}
      />

      <ProductSection
        title={t("Top rated", "الأعلى تقييمًا")}
        products={home.topRated}
      />

      {/* 7. لكل صنف قسم مستقل وزر عرض الكل مرتبط برقم الصنف */}
      {(home.categorySections ?? []).map((section) => (
        <ProductSection
          key={section.categoryId}
          title={section.categoryName}
          products={section.products}
          to={categoryPath(section.categoryId)}
        />
      ))}

      {/* آراء الزبائن الموجودة في تصميم MAISON */}
      <section className="section">
        <div className="wrap">
          <small className="eyebrow">
            {t("Patron testimonials")}
          </small>

          <div className="heading">
            <h2>{t("What our customers say")}</h2>
            <p className="muted max-w-sm">
              {t("Stories from our community")}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {[
              [
                "Elena Vance",
                "New York",
                t(
                  "The quality of the linen blazer exceeded every expectation. The cut is impeccable."
                ),
              ],
              [
                "Marcus Lindqvist",
                "Stockholm",
                t(
                  "Understated luxury. No loud logos, just extraordinary tailoring and enduring details."
                ),
              ],
              [
                "Chloe Dupuis",
                "Paris",
                t(
                  "The packaging was recyclable and refined, and the fit was true to size and fast shipping."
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

      {/* حفظ تفضيل الاشتراك على نفس الجهاز كما في النسخة الحالية */}
      <section id="community" className="newsletter">
        <small className="eyebrow">{t("Editorial dispatch")}</small>
        <h2>{t("Join the community")}</h2>

        <p>
          {t(
            "Save your interest in private collection previews on this device."
          )}
        </p>

        {!subscribed && (
          <form
            onSubmit={(event) => {
              event.preventDefault();

              localStorage.setItem(
                "maison.newsletter",
                event.currentTarget.email.value
              );

              setSubscribed(true);
            }}
          >
            <input
              name="email"
              type="email"
              required
              aria-label={t("Email")}
              placeholder={t("Enter your email address")}
            />

            <button className="primary">
              {t("Save preference")}
            </button>
          </form>
        )}

        {subscribed && (
          <div>
            <p role="status">
              {t("Preference saved on this device.")}
            </p>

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
function Strip({children}){
 const t=useText()

 function move(e,n){
 const row=e.currentTarget.parentElement.previousElementSibling

 row.scrollBy({
 left:n*(document.documentElement.dir==="rtl"?-1:1)*
 (row.firstElementChild.offsetWidth+16),
 behavior:"smooth"
 })
 }

 return <>
 <div className="shopStrip" tabIndex={0}>
 {children}
 </div>

 {children.length>1&&
 <div className="stripNav">

 <button onClick={e=>move(e,-1)}>
 {t("Previous","السابق")}
 </button>

 <button onClick={e=>move(e,1)}>
 {t("Next","التالي")}
 </button>

 </div>}
 </>
}
