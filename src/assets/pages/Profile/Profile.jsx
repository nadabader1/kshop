import {toast} from "react-toastify";
/*
  MAISON | Profile.jsx

  - الصفحة الرئيسية لحساب العميل.
  - تنظيم أقسام الحساب وبيانات المستخدم.
  - توفير الوصول إلى الطلبات والمعلومات الشخصية.
*/

import { useState } from "react";

import {
  Link,
  Navigate,
  useNavigate,
  useParams,
} from "react-router-dom";

import {
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";

import auth from "../../../api/authAxiosInstance.js";

import { useAuthStore } from "../../../store/useAuthStore.jsx";

import {
  useCollection,
  useResource,
  useText,
} from "../../components/hooks/catalogApi.js";

import { ProductCard } from "../../components/Products/ProductCard.jsx";

import {
  Notice,
  Status,
} from "../../../layouts/MainLayout.jsx";

import ProfileLayout from "./ProfileLayout.jsx";
import ProfileInfo from "./ProfileInfo.jsx";
import ProfileOrders from "./ProfileOrders.jsx";

import "./profile.css";

export default function Account() {
  const t = useText();

  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const { tab = "overview" } = useParams();

  // جلب بيانات المستخدم باستخدام التوكن
  const profile = useResource(
    "profile",
    "Profile",
    true
  );

  // البيانات المحلية الخاصة بالحساب
  const wishlist = useCollection("wishlist");
  const recent = useCollection("recent");
  const addresses = useCollection("addresses");

  // إدارة إضافة وتعديل العناوين
  const [addressText, setAddressText] = useState("");
  const [editingId, setEditingId] = useState(null);

  const [warning, setWarning] = useState("");

  // استخراج معلومات المستخدم
  const info =
    profile.data?.user ??
    profile.data?.userInfo ??
    profile.data ??
    {};

  const fullName =
    info.fullName ||
    info.userName ||
    t("Member", "عضو");

  const firstName = String(fullName)
    .trim()
    .split(/\s+/)[0];

  // استخراج الطلبات من بيانات الحساب
  const orderResults =
    profile.data?.orders ??
    info.orders;

  const orders = Array.isArray(orderResults)
    ? orderResults
    : [];

  // ترتيب الطلبات من الأحدث إلى الأقدم
  const sortedOrders = [...orders].sort((a, b) => {
    const first =
      Date.parse(a.createdAt ?? a.orderDate) || 0;

    const second =
      Date.parse(b.createdAt ?? b.orderDate) || 0;

    return second - first;
  });

  // ترحيب المستخدم حسب الوقت
  const hour = new Date().getHours();

  const greeting =
    hour < 12
      ? t("Good morning", "صباح الخير")
      : hour < 18
      ? t("Good afternoon", "نهارك سعيد")
      : t("Good evening", "مساء الخير");

  // أقسام الحساب
  const tabs = [
    ["overview", t("Overview", "نظرة عامة")],
    ["orders", t("Orders", "الطلبات")],
    ["wishlist", t("Wishlist", "المفضلة")],
    ["addresses", t("Addresses", "العناوين")],
    ["payments", t("Payment methods", "طرق الدفع")],
    ["settings", t("Settings", "الإعدادات")],
  ];

  // تحديث بيانات المستخدم
  const update = useMutation({onError:()=>toast.error(t("Action failed","تعذر تنفيذ العملية")),
    mutationFn: ({ path, body }) =>
      auth.patch(path, body),

    onSuccess:()=>{toast.success(t("Account updated","تم تحديث الحساب"))},onSettled: () =>
      queryClient.invalidateQueries({
        queryKey: ["profile"],
      }),
  });

  // تسجيل الخروج وتنظيف بيانات الجلسة
  function logout() {
    useAuthStore.getState().save(null);

    queryClient.clear();

    sessionStorage.removeItem("maison.owner");
    localStorage.removeItem("maison.owner");

    sessionStorage.removeItem("maison.receipt");

    navigate("/login", { replace: true });
  }

  // إضافة عنوان جديد أو تعديل عنوان موجود
  function saveAddress(event) {
    event.preventDefault();

    const text = addressText.trim();

    if (!text) return;

    if (editingId !== null) {
      addresses.save(
        addresses.items.map((address) =>
          address.id === editingId
            ? { ...address, text }
            : address
        )
      );
    } else {
      addresses.save([
        ...addresses.items,
        {
          id: crypto.randomUUID(),
          text,
        },
      ]);
    }

    setAddressText("");
    setEditingId(null);
  }

  // حذف عنوان
  function deleteAddress(id) {
    const confirmed = window.confirm(
      t(
        "Delete this address?",
        "هل تريدين حذف هذا العنوان؟"
      )
    );

    if (!confirmed) return;

    addresses.save(
      addresses.items.filter(
        (address) => address.id !== id
      )
    );

    if (editingId === id) {
      setEditingId(null);
      setAddressText("");
    }
  }

  // تحديث البريد أو كلمة المرور
  function submitSettings(event, path) {
    event.preventDefault();

    if (update.isPending) return;

    const form = event.currentTarget;

    const body = Object.fromEntries(
      new FormData(form)
    );

    setWarning("");
    update.reset();

    if (
      path === "Profile/change-password" &&
      body.NewPassword !== body.ConfirmNewPassword
    ) {
      setWarning(
        t(
          "Passwords do not match.",
          "كلمتا المرور غير متطابقتين."
        )
      );

      return;
    }

    update.mutate(
      { path, body },
      {
        onSuccess: () => {
          form.reset();
        },
      }
    );
  }

  // حماية الصفحة من مسارات التبويبات غير المعروفة
  if (!tabs.some(([id]) => id === tab)) {
    return <Navigate to="/account" replace />;
  }

  if (tab === "wishlist") {
    return <Navigate to="/wishlist" replace />;
  }

  return (
    <ProfileLayout
      info={info}
      tabs={tabs}
      logout={logout}
      orderCount={
        Array.isArray(orderResults) ? orders.length : null
      }
      wishlistCount={wishlist.items.length}
      addressCount={addresses.items.length}
    >

      <section className="account-content">

        <Status query={profile} />

        {profile.isSuccess && (
          <>
            {/* رأس صفحة الحساب */}

            <header className="account-header">

              <small>
                {t("ACCOUNT HUB", "مركز الحساب")}
                {" / "}
                {fullName}
              </small>

              <h1>
                {tab === "overview"
                  ? `${greeting}، ${firstName}`
                  : tabs.find(([id]) => id === tab)?.[1]}
              </h1>

              {tab === "overview" && (
                <p>
                  {t(
                    "Here is an overview of your recent activity and orders.",
                    "إليك نظرة عامة على نشاطك الأخير وطلباتك."
                  )}
                </p>
              )}
            </header>

            {/* النظرة العامة */}

            {tab === "overview" && (
              <>
                <ProfileInfo
                  orders={orders}
                  ordersAvailable={Array.isArray(orderResults)}
                  wishlistCount={wishlist.items.length}
                  info={info}
                />

                <ProfileOrders
                  orders={sortedOrders.slice(0, 3)}
                  available={Array.isArray(orderResults)}
                  overview={true}
                />

                {/* المنتجات التي تمت مشاهدتها مؤخرًا */}

                <section className="account-section">

                  <div className="account-section-heading">

                    <h2>
                      {t(
                        "Recently viewed",
                        "شوهدت مؤخرًا"
                      )}
                    </h2>

                    <small>
                      {t(
                        "CURATED FOR YOU",
                        "مختارات لك"
                      )}
                    </small>
                  </div>

                  {recent.items.length > 0 ? (
                    <div className="account-recent-grid">

                      {recent.items
                        .slice(0, 4)
                        .map((product) => (
                          <ProductCard
                            key={product.id}
                            p={product}
                          />
                        ))}
                    </div>
                  ) : (
                    <div className="account-empty">

                      <p>
                        {t(
                          "No recently viewed products.",
                          "لم تشاهدي أي منتجات مؤخرًا."
                        )}
                      </p>

                      <Link
                        to="/shop"
                        className="account-primary"
                      >
                        {t(
                          "Explore products",
                          "استكشاف المنتجات"
                        )}
                      </Link>
                    </div>
                  )}
                </section>
              </>
            )}

            {/* جميع الطلبات */}

            {tab === "orders" && (
              <ProfileOrders
                orders={sortedOrders}
                available={Array.isArray(orderResults)}
              />
            )}

            {/* إدارة العناوين */}

            {tab === "addresses" && (
              <section className="account-settings-grid">

                <div className="account-box">

                  <h2>
                    {t(
                      "Saved addresses",
                      "العناوين المحفوظة"
                    )}
                  </h2>

                  <p className="account-muted">
                    {t(
                      "Addresses are saved on this device.",
                      "العناوين محفوظة على هذا الجهاز."
                    )}
                  </p>

                  {addresses.items.length === 0 && (
                    <p>
                      {t(
                        "No saved addresses.",
                        "لا توجد عناوين محفوظة."
                      )}
                    </p>
                  )}

                  {addresses.items.map((address) => (
                    <article
                      key={address.id}
                      className="account-address"
                    >
                      <p>{address.text}</p>

                      <div className="account-address-actions">

                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(address.id);
                            setAddressText(address.text);
                          }}
                        >
                          {t("Edit", "تعديل")}
                        </button>

                        <button
                          type="button"
                          className="account-delete"
                          onClick={() =>
                            deleteAddress(address.id)
                          }
                        >
                          {t("Delete", "حذف")}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>

                <form
                  className="account-box account-form"
                  onSubmit={saveAddress}
                >

                  <h2>
                    {editingId !== null
                      ? t("Edit address", "تعديل العنوان")
                      : t("Add address", "إضافة عنوان")}
                  </h2>

                  <label htmlFor="address">
                    {t("Full address", "العنوان الكامل")}
                  </label>

                  <textarea
                    id="address"
                    rows={5}
                    required
                    value={addressText}
                    onChange={(event) =>
                      setAddressText(event.target.value)
                    }
                    placeholder={t(
                      "Country, city, street and building",
                      "الدولة والمدينة والشارع ورقم المبنى"
                    )}
                  />

                  <button
                    type="submit"
                    className="account-primary"
                    disabled={!addressText.trim()}
                  >
                    {t("Save address", "حفظ العنوان")}
                  </button>

                  {editingId !== null && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingId(null);
                        setAddressText("");
                      }}
                    >
                      {t("Cancel", "إلغاء")}
                    </button>
                  )}
                </form>
              </section>
            )}

            {/* طرق الدفع */}

            {tab === "payments" && (
              <section className="account-box">

                <h2>Visa</h2>

                <p>
                  {t(
                    "Enter your card details with the payment provider during checkout.",
                    "يتم إدخال معلومات البطاقة عبر بوابة الدفع عند إتمام الطلب."
                  )}
                </p>

                <div className="account-payment-card">
                  VISA
                </div>

                <Link
                  to="/cart"
                  className="account-primary"
                >
                  {t("Open cart", "فتح السلة")}
                </Link>
              </section>
            )}

            {/* إعدادات الحساب */}

            {tab === "settings" && (
              <>
                <div className="account-settings-grid">

                  {/* تغيير البريد الإلكتروني */}

                  <form
                    className="account-box account-form"
                    onSubmit={(event) =>
                      submitSettings(
                        event,
                        "Profile/change-email"
                      )
                    }
                  >

                    <h2>
                      {t(
                        "Change email",
                        "تغيير البريد الإلكتروني"
                      )}
                    </h2>

                    <p className="account-muted">
                      {info.email}
                    </p>

                    <label>
                      {t(
                        "New email",
                        "البريد الإلكتروني الجديد"
                      )}

                      <input
                        type="email"
                        name="NewEmail"
                        autoComplete="email"
                        required
                      />
                    </label>

                    <button
                      type="submit"
                      className="account-primary"
                      disabled={update.isPending}
                    >
                      {t(
                        "Update email",
                        "تحديث البريد الإلكتروني"
                      )}
                    </button>
                  </form>

                  {/* تغيير كلمة المرور */}

                  <form
                    className="account-box account-form"
                    onSubmit={(event) =>
                      submitSettings(
                        event,
                        "Profile/change-password"
                      )
                    }
                  >

                    <h2>
                      {t(
                        "Change password",
                        "تغيير كلمة المرور"
                      )}
                    </h2>

                    {[
                      [
                        "CurrentPassword",
                        t(
                          "Current password",
                          "كلمة المرور الحالية"
                        ),
                      ],
                      [
                        "NewPassword",
                        t(
                          "New password",
                          "كلمة المرور الجديدة"
                        ),
                      ],
                      [
                        "ConfirmNewPassword",
                        t(
                          "Confirm new password",
                          "تأكيد كلمة المرور الجديدة"
                        ),
                      ],
                    ].map(([name, label]) => (
                      <label key={name}>
                        {label}

                        <input
                          type="password"
                          name={name}
                          autoComplete={
                            name === "CurrentPassword"
                              ? "current-password"
                              : "new-password"
                          }
                          required
                        />
                      </label>
                    ))}

                    <button
                      type="submit"
                      className="account-primary"
                      disabled={update.isPending}
                    >
                      {t(
                        "Update password",
                        "تحديث كلمة المرور"
                      )}
                    </button>
                  </form>
                </div>

                <Notice error={update.error} />

                {warning && (
                  <p
                    role="alert"
                    className="account-delete"
                  >
                    {warning}
                  </p>
                )}

                {update.isSuccess && (
                  <p
                    role="status"
                    className="account-success"
                  >
                    {t(
                      "Request completed successfully.",
                      "تم تنفيذ الطلب بنجاح."
                    )}
                  </p>
                )}
              </>
            )}
          </>
        )}
      </section>
    </ProfileLayout>
  );
}