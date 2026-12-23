import Skeleton from "@mui/material/Skeleton";
/*
  MAISON | MainLayout.jsx

  - التخطيط الرئيسي لصفحات المتجر.
  - عرض العناصر المشتركة بين الصفحات.
  - تخصيص مساحة لعرض محتوى الصفحة الحالية.
*/

import Navbar from "../assets/components/Navbar.jsx";
import { Link, Outlet } from "react-router-dom";
import { Alert } from "@mui/material";
import { useText } from "../assets/components/hooks/catalogApi.js";

export function Layout() {
  const t = useText();
  return (
    <>
      <Navbar />
      <main>
        <Outlet />
      </main>
      <footer>
        <div className="wrap">
          <div className="footer-grid">
            <div>
              <Link className="brand" to="/">
                MAISON
              </Link>
              <p>
                {t(
                  "Crafted for everyday elegance. Thoughtful silhouettes, tactile textures and enduring details.",
                )}
              </p>
            </div>
            {[
              [
                t("Shop"),
                [
                  ...[
                    ["clothing", "Clothing"],
                    ["accessories", "Accessories"],
                    ["shoes", "Shoes"],
                    ["bags", "Bags"],
                  ].map(([slug, label]) => [t(label), "/collections/" + slug]),
                  [t("All products"), "/shop"],
                  [t("Collections"), "/#collections"],
                  [t("Wishlist"), "/wishlist"],
                ],
              ],
              [
                t("Help"),
                [
                  [t("My orders"), "/account/orders"],
                  [t("Account access"), "/forgot-password"],
                  [t("My account"), "/account"],
                  [t("Shopping bag"), "/cart"],
                  [t("Contact us"), "/contact"],
                ],
              ],
              [
                t("Maison"),
                [
                  [t("Our story"), "/about"],
                  [t("The community"), "/#community"],
                ],
              ],
            ].map(([heading, items]) => (
              <div key={heading}>
                <b className="eyebrow">{heading}</b>
                {items.map(([label, url]) => (
                  <Link key={url} to={url}>
                    {label}
                  </Link>
                ))}
              </div>
            ))}
          </div>
          <div className="footer-bottom">
            <span>
              © {new Date().getFullYear()} MAISON · {t("All rights reserved")}
            </span>
            <span className="visa-mark">VISA</span>
          </div>
        </div>
      </footer>
    </>
  );
}
export function Notice({ error }) {
  const t = useText();
  const body = error?.response?.data;
  const detail =
    typeof body?.message === "string"
      ? body.message
      : Object.values(body?.errors ?? {})
          .flat()
          .filter((v) => typeof v === "string")
          .join(" ");
  return error ? (
    <Alert severity="error">
      {detail || t("The request could not be completed. Please try again.")}
    </Alert>
  ) : null;
}
export function Status({ query }) {
  const t = useText();
  if (query.isPending) return <div role="status" aria-label={t("Loading…")}><Skeleton variant="rounded" height={140}/><Skeleton width="75%" height={34}/><Skeleton width="45%"/></div>;
  if (query.isError)
    return (
      <div>
        <Notice error={query.error} />
        <button className="outline" onClick={() => query.refetch()}>
          {t("Retry")}
        </button>
      </div>
    );
  return null;
}
