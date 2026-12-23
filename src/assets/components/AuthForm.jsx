import {toast} from "react-toastify";
/*
  MAISON | AuthForm.jsx

  - نموذج مشترك لعمليات المصادقة.
  - إدارة بيانات النموذج قبل إرسالها للسيرفر.
  - معالجة استجابة تسجيل الدخول ورسائل الخطأ.
  - التعامل مع بيانات المستخدم بعد نجاح المصادقة.
*/

import { useState } from "react";

import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

import { useForm } from "react-hook-form";

import { yupResolver } from "@hookform/resolvers/yup";

import { useQueryClient } from "@tanstack/react-query";

import Eye from "@mui/icons-material/VisibilityOutlined";
import EyeOff from "@mui/icons-material/VisibilityOffOutlined";

import api from "../../api/axiosInstance.js";

import AuthLayout from "../../layouts/AuthLayout.jsx";

import { getAuthSchema } from "../../validations/authSchema.js";

import { useAuthStore } from "../../store/useAuthStore.jsx";

import {
  useText,
  useShelf, syncList,
} from "./hooks/catalogApi.js";

// ==========================================
// استخراج التوكن من استجابة الباك إند
// ==========================================

function extractAccessToken(data) {
  const token =
    data?.accessToken ??
    data?.token ??
    data?.response?.accessToken ??
    data?.response?.token ??
    data?.data?.accessToken ??
    data?.data?.token;

  return typeof token === "string"
    ? token.trim()
    : null;
}

// ==========================================
// دمج مفضلة الزائر مع مفضلة الحساب
// ==========================================

function mergeGuestWishlist(owner) {
  const shelf = useShelf.getState();

  const guestItems =
    shelf.shelves?.guest?.wishlist ?? [];

  const userItems =
    shelf.shelves?.[owner]?.wishlist ?? [];

  if (!Array.isArray(guestItems) || guestItems.length === 0) {
    return;
  }

  // منع تكرار المنتجات
  const mergedItems = new Map();

  const allItems = [
    ...(Array.isArray(userItems) ? userItems : []),
    ...guestItems,
  ];

  allItems.forEach((item) => {
    if (item?.id != null) {
      const key = `${item.kind || "product"}-${item.id}`;

      mergedItems.set(key, item);
    }
  });

  shelf.change(
    owner,
    "wishlist",
    [...mergedItems.values()]
  );

  shelf.change("guest", "wishlist", []);
}

// ==========================================
// معالجة رسائل أخطاء الباك إند
// ==========================================

function getErrorMessage(error, t) {
  const data = error?.response?.data;

  let message = "";

  if (typeof data === "string") {
    message = data;
  } else if (typeof data?.message === "string") {
    message = data.message;
  } else if (typeof data?.title === "string") {
    message = data.title;
  }

  // قراءة أخطاء التحقق من البيانات
  if (data?.errors && typeof data.errors === "object") {
    const validationErrors = Object.values(data.errors)
      .flat()
      .map((item) => {
        if (typeof item === "string") {
          return item;
        }

        return item?.description || "";
      })
      .filter(Boolean);

    if (validationErrors.length > 0) {
      message = validationErrors.join(" ");
    }
  }

  const normalizedMessage = message.toLowerCase();

  // الحساب بحاجة إلى تفعيل البريد الإلكتروني
  if (
    normalizedMessage.includes("confirm your email") ||
    normalizedMessage.includes("email not confirmed")
  ) {
    return t(
      "Please confirm your email before signing in.",
      "يرجى تفعيل حسابك من خلال الرابط المرسل إلى بريدك الإلكتروني."
    );
  }

  // بيانات تسجيل الدخول غير صحيحة
  if (
    normalizedMessage.includes("invalid login") ||
    normalizedMessage.includes("invalid credentials")
  ) {
    return t(
      "Incorrect email or password.",
      "البريد الإلكتروني أو كلمة المرور غير صحيحة."
    );
  }

  // البريد الإلكتروني مستخدم مسبقًا
  if (
    normalizedMessage.includes("email already") ||
    normalizedMessage.includes("email is already")
  ) {
    return t(
      "This email address is already registered.",
      "البريد الإلكتروني مستخدم مسبقًا."
    );
  }

  // رمز الاسترجاع غير صحيح
  if (
    normalizedMessage.includes("invalid code") ||
    normalizedMessage.includes("expired code")
  ) {
    return t(
      "The reset code is invalid or expired.",
      "رمز الاسترجاع غير صحيح أو انتهت صلاحيته."
    );
  }

  if (message) {
    return message;
  }

  // مشكلة في الاتصال
  if (error?.code === "ERR_NETWORK") {
    return t(
      "Unable to connect to the server.",
      "تعذر الاتصال بالسيرفر."
    );
  }

  // انتهاء مهلة الاتصال
  if (error?.code === "ECONNABORTED") {
    return t(
      "The request timed out. Please try again.",
      "انتهت مهلة الاتصال. حاولي مرة أخرى."
    );
  }

  if (error?.response?.status >= 500) {
    return t(
      "The server is temporarily unavailable.",
      "السيرفر غير متوفر حاليًا. حاولي لاحقًا."
    );
  }

  return t(
    "The request could not be completed. Please try again.",
    "تعذر تنفيذ الطلب. حاولي مرة أخرى."
  );
}

// ==========================================
// مكون المصادقة الرئيسي
// ==========================================

export default function AuthForm({ kind }) {
  const t = useText();

  const navigate = useNavigate();

  const location = useLocation();

  const queryClient = useQueryClient();

  // تحديد الصفحة الحالية
  const login = kind === "login";

  const registerPage = kind === "register";

  const reset = kind === "reset";

  // إدارة رسائل الأخطاء
  const [error, saveError] = useState(""); function setError(m){saveError(m);if(m)toast.error(m);else toast.dismiss()}

  // إظهار وإخفاء كلمة المرور
  const [visible, setVisible] = useState(false);

  const [confirmVisible, setConfirmVisible] =
    useState(false);

  // ==========================================
  // تحديد وجهة المستخدم بعد تسجيل الدخول
  // ==========================================

  const from = location.state?.from;

  const destination =
    typeof from === "string" &&
    /^\/(?![/\\])/.test(from)
      ? from
      : "/account";

  // ==========================================
  // إعداد React Hook Form و Yup
  // ==========================================

  const {
    register: bind,
    handleSubmit,
    getValues,

    formState: {
      errors,
      isSubmitting,
    },
  } = useForm({
    mode: "onBlur",

    resolver: yupResolver(
      getAuthSchema(kind, t)
    ),

    defaultValues: {
      email: location.state?.email || "",
      password: "",
      confirm: "",
      remember: false,
      code: "",
    },
  });

  // ==========================================
  // عنوان الصفحة حسب نوع النموذج
  // ==========================================

  const title = login
    ? t("Welcome back", "مرحبًا بعودتك")
    : registerPage
    ? t("Create your account", "إنشاء حساب جديد")
    : reset
    ? t("Reset your password", "إعادة تعيين كلمة المرور")
    : t("Forgot password?", "نسيت كلمة المرور؟");

  // ==========================================
  // إرسال بيانات النموذج
  // ==========================================

  async function submit(values) {
    setError("");

    const email = values.email.trim();

    const path = "auth/Account/";

    try {
      // ======================================
      // تسجيل الدخول
      // ======================================

      if (login) {
        const response = await api.post(
          `${path}Login`,
          {
            email,
            password: values.password,
          },
          {
            withCredentials: true,
          }
        );

        const data = response.data;

        // قراءة accessToken من رد السيرفر
        const accessToken = extractAccessToken(data);

        if (!accessToken) {
          setError(
            t(
              "The server did not return a valid access token.",
              "لم يرجع السيرفر توكن صالحًا."
            )
          );

          return;
        }

        const rememberMe = Boolean(values.remember);

        const owner = email.toLowerCase();

        // ====================================
        // التأكد من وجود دالة الحفظ في Zustand
        // ====================================

        const authState = useAuthStore.getState();

        if (typeof authState.save !== "function") {
          setError(
            t(
              "The save function is missing in useAuthStore.",
              "دالة save غير موجودة داخل ملف useAuthStore.jsx."
            )
          );

          return;
        }

        // ====================================
        // حفظ بيانات الجلسة
        // ====================================

        try {
          // إزالة هوية الجلسة السابقة
          sessionStorage.removeItem("maison.owner");

          localStorage.removeItem("maison.owner");

          sessionStorage.removeItem("maison.receipt");

          // حفظ هوية الحساب حسب Remember me
          if (rememberMe) {
            localStorage.setItem(
              "maison.owner",
              owner
            );
          } else {
            sessionStorage.setItem(
              "maison.owner",
              owner
            );
          }

          // حفظ التوكن وتحديث Zustand
          authState.save(
            accessToken,
            rememberMe
          );

        } catch (storageError) {
          // تحديد نوع الخطأ بدون عرض بيانات المستخدم
          const errorType =
            storageError?.name || "UnknownError";

          if (errorType === "SecurityError") {
            setError(
              t(
                "Browser storage is blocked. Please check your browser settings.",
                "المتصفح يمنع حفظ البيانات. تحققي من إعدادات التخزين في المتصفح."
              )
            );

            return;
          }

          if (errorType === "QuotaExceededError") {
            setError(
              t(
                "Browser storage is full.",
                "مساحة التخزين في المتصفح ممتلئة."
              )
            );

            return;
          }

          setError(
            t(
              `Unable to save the session (${errorType}).`,
              `تعذر حفظ جلسة المستخدم (${errorType}).`
            )
          );

          return;
        }

        // ====================================
        // التأكد من تحديث حالة تسجيل الدخول
        // ====================================

        if (
          useAuthStore.getState().token !== accessToken
        ) {
          setError(
            t(
              "The authentication state was not updated.",
              "لم يتم تحديث حالة تسجيل الدخول داخل Zustand."
            )
          );

          return;
        }

        // تنظيف بيانات الحساب السابق من React Query
        queryClient.clear();

        // ====================================
        // دمج المفضلة دون تعطيل تسجيل الدخول
        // ====================================

        try {
          mergeGuestWishlist(owner);

          // نقل مفضلة الزائر إلى حسابه على السيرفر
          void syncList(owner)
            .catch(() =>
              console.warn("Wishlist sync pending")
            )
            .finally(() =>
              queryClient.invalidateQueries({
                queryKey: ["wishlist", owner],
              })
            );
        } catch {
          console.warn(
            "Wishlist synchronization was not completed."
          );
        }

        // الانتقال إلى الحساب الشخصي
        toast.success(t("Signed in successfully","تم تسجيل الدخول بنجاح"));navigate(destination, {
          replace: true,
        });

        return;
      }

      // ======================================
      // إنشاء حساب جديد
      // ======================================

      if (registerPage) {
        if (values.password !== values.confirm) {
          setError(
            t(
              "Passwords do not match.",
              "كلمتا المرور غير متطابقتين."
            )
          );

          return;
        }

        await api.post(
          `${path}Register`,
          {
            email,

            password: values.password,

            userName: values.userName,

            phoneNumber: values.phoneNumber,

            fullName:
              `${values.first} ${values.last}`.trim(),
          }
        );

        toast.success(t("Account created","تم إنشاء الحساب"));navigate("/login", {
          replace: true,

          state: {
            email,
            registered: true,
            from: destination,
          },
        });

        return;
      }

      // ======================================
      // إعادة تعيين كلمة المرور
      // ======================================

      if (reset) {
        if (values.password !== values.confirm) {
          setError(
            t(
              "Passwords do not match.",
              "كلمتا المرور غير متطابقتين."
            )
          );

          return;
        }

        await api.patch(
          `${path}ResetPassword`,
          {
            email,

            code: values.code.trim(),

            newPassword: values.password,
          }
        );

        toast.success(t("Password reset","تم تغيير كلمة المرور"));navigate("/login", {
          replace: true,

          state: {
            email,
            passwordReset: true,
            from: destination,
          },
        });

        return;
      }

      // ======================================
      // إرسال كود استرجاع كلمة المرور بالإيميل
      // ======================================

      await api.post(
        `${path}SendCode`,
        {
          email,
        }
      );

      toast.success(t("Code sent","تم إرسال الرمز"));navigate("/reset-password", {
        state: {
          email,
          codeSent: true,
          from: destination,
        },
      });

    } catch (requestError) {
      // معالجة أخطاء الطلب
      setError(
        getErrorMessage(requestError, t)
      );
    }
  }

  // ==========================================
  // إنشاء حقول الإدخال
  // ==========================================

  function field(
    name,
    label,
    type = "text",
    autoComplete
  ) {
    const isPassword = type === "password";

    const message = errors[name]?.message;

    const isVisible =
      name === "confirm"
        ? confirmVisible
        : visible;

    // إظهار وإخفاء كلمة المرور
    function toggleVisibility() {
      if (name === "confirm") {
        setConfirmVisible(
          (previous) => !previous
        );
      } else {
        setVisible(
          (previous) => !previous
        );
      }
    }

    return (
      <div className="auth-field">

        <label htmlFor={name}>
          {label}
        </label>

        <div className="auth-input">

          <input
            id={name}

            {...bind(name)}

            type={
              isPassword && isVisible
                ? "text"
                : type
            }

            required

            dir={
              type === "email" ||
              type === "tel" ||
              name === "code"
                ? "ltr"
                : undefined
            }

            autoComplete={autoComplete}

            placeholder={
              type === "email"
                ? "name@example.com"
                : isPassword
                ? "••••••••••"
                : ""
            }

            aria-invalid={Boolean(message)}

            aria-describedby={
              message
                ? `${name}-error`
                : undefined
            }
          />

          {/* زر إظهار كلمة المرور */}

          {isPassword && (
            <button
              type="button"
              className="eye"

              aria-label={
                isVisible
                  ? t(
                      "Hide password",
                      "إخفاء كلمة المرور"
                    )
                  : t(
                      "Show password",
                      "إظهار كلمة المرور"
                    )
              }

              onClick={toggleVisibility}
            >
              {isVisible ? (
                <EyeOff fontSize="small" />
              ) : (
                <Eye fontSize="small" />
              )}
            </button>
          )}

        </div>

        {/* عرض أخطاء التحقق */}

        {message && (
          <small
            role="alert"
            id={`${name}-error`}
          >
            {message}
          </small>
        )}

      </div>
    );
  }

  // ==========================================
  // واجهة المستخدم
  // ==========================================

  return (
    <AuthLayout register={registerPage}>

      <h2>{title}</h2>

      <p>
        {login
          ? t(
              "Sign in to your MAISON account",
              "سجّلي الدخول إلى حسابك في ميزون"
            )
          : reset
          ? t(
              "Enter your email code and choose a new password.",
              "أدخلي الرمز المرسل إلى بريدك واختاري كلمة مرور جديدة."
            )
          : registerPage
          ? t(
              "Join the MAISON Collective",
              "انضمي إلى مجتمع ميزون"
            )
          : t(
              "Enter your account email to request a reset code.",
              "أدخلي بريدك الإلكتروني لاسترجاع كلمة المرور."
            )}
      </p>

      {/* رسالة نجاح التسجيل */}

      {login &&
        location.state?.registered &&
        !error && (
          <div
            role="status"
            className="my-4 rounded-lg border border-green-300
                       bg-green-50 p-4 text-sm text-green-800
                       dark:border-green-800 dark:bg-green-950
                       dark:text-green-200"
          >
            {t(
              "Account created successfully. Please check your email and confirm your account before signing in.",
              "تم إنشاء الحساب بنجاح. افتحي بريدك الإلكتروني وفعّلي الحساب قبل تسجيل الدخول."
            )}
          </div>
        )}

      {/* رسالة نجاح تغيير كلمة المرور */}

      {login &&
        location.state?.passwordReset &&
        !error && (
          <div
            role="status"
            className="my-4 rounded-lg border border-green-300
                       bg-green-50 p-4 text-sm text-green-800"
          >
            {t(
              "Your password has been reset successfully.",
              "تم تغيير كلمة المرور بنجاح."
            )}
          </div>
        )}

      {/* رسالة إرسال كود الاسترجاع */}

      {reset && location.state?.codeSent && (
        <div
          role="status"
          className="my-4 rounded-lg border border-green-300
                     bg-green-50 p-4 text-sm text-green-800"
        >
          {t(
            "Please check your email for the reset code.",
            "راجعي بريدك الإلكتروني للحصول على رمز الاسترجاع."
          )}
        </div>
      )}

      {/* نموذج المصادقة */}

      <form
        noValidate
        onSubmit={handleSubmit(submit)}
      >

        {/* حقول إنشاء الحساب */}

        {registerPage && (
          <>
            <div className="twocol">

              {field(
                "first",
                t("First name", "الاسم الأول"),
                "text",
                "given-name"
              )}

              {field(
                "last",
                t("Last name", "اسم العائلة"),
                "text",
                "family-name"
              )}

            </div>

            {field(
              "userName",
              t("Username", "اسم المستخدم"),
              "text",
              "username"
            )}

            {field(
              "phoneNumber",
              t("Phone number", "رقم الهاتف"),
              "tel",
              "tel"
            )}
          </>
        )}

        {/* البريد الإلكتروني */}

        {field(
          "email",
          t("Email address", "البريد الإلكتروني"),
          "email",
          "email"
        )}

        {/* رمز استرجاع كلمة المرور */}

        {reset &&
          field(
            "code",
            t("Reset code", "رمز الاسترجاع"),
            "text",
            "one-time-code"
          )}

        {/* كلمة المرور */}

        {(login || registerPage || reset) &&
          field(
            "password",

            reset
              ? t(
                  "New password",
                  "كلمة المرور الجديدة"
                )
              : t(
                  "Password",
                  "كلمة المرور"
                ),

            "password",

            login
              ? "current-password"
              : "new-password"
          )}

        {/* تأكيد كلمة المرور */}

        {(registerPage || reset) &&
          field(
            "confirm",

            t(
              "Confirm password",
              "تأكيد كلمة المرور"
            ),

            "password",

            "new-password"
          )}

        {/* تذكرني ونسيت كلمة المرور */}

        {login && (
          <div className="heading">

            <label className="check">

              <input
                type="checkbox"
                {...bind("remember")}
              />

              {t(
                "Remember me",
                "تذكرني"
              )}

            </label>

            <button
              className="forgot"
              type="button"

              onClick={() =>
                navigate("/forgot-password", {
                  state: {
                    email: getValues("email"),
                    from: destination,
                  },
                })
              }
            >
              {t(
                "Forgot password?",
                "نسيت كلمة المرور؟"
              )}
            </button>

          </div>
        )}

        {/* عرض رسالة الخطأ */}

        {error && (
          <div
            role="alert"
            className="rounded-lg border border-red-200
                       bg-red-50 p-4 text-sm text-red-800
                       dark:border-red-800 dark:bg-red-950
                       dark:text-red-200"
          >
            {error}
          </div>
        )}

        {/* زر إرسال النموذج */}

        <button
          type="submit"
          className="primary"
          disabled={isSubmitting}
        >
          {isSubmitting
            ? t(
                "Loading…",
                "جارٍ التحميل..."
              )
            : login
            ? t(
                "Sign in",
                "تسجيل الدخول"
              )
            : registerPage
            ? t(
                "Create account",
                "إنشاء حساب"
              )
            : reset
            ? t(
                "Save new password",
                "حفظ كلمة المرور الجديدة"
              )
            : t(
                "Send reset code",
                "إرسال رمز الاسترجاع"
              )}
        </button>

      </form>

      {/* خيارات تسجيل الدخول الخارجية */}

      {login && (
        <>
          <div className="auth-divider">
            {t(
              "Other sign-in options",
              "خيارات تسجيل دخول أخرى"
            )}
          </div>

          <div className="twocol">

            <button
              type="button"
              disabled
              className="outline"
              lang="en"
            >
              Google
            </button>

            <button
              type="button"
              disabled
              className="outline"
              lang="en"
            >
              Apple
            </button>

          </div>

          <small className="auth-note">
            {t(
              "Google and Apple sign-in are currently unavailable.",
              "تسجيل الدخول عبر Google وApple غير متاح حاليًا."
            )}
          </small>
        </>
      )}

      {/* التنقل بين التسجيل وتسجيل الدخول */}

      <p className="auth-switch">

        {login &&
          t(
            "Don’t have an account?",
            "ليس لديك حساب؟"
          )}{" "}

        <Link
          to={login ? "/register" : "/login"}
          state={{ from: destination }}
        >
          {login
            ? t(
                "Create an account",
                "إنشاء حساب جديد"
              )
            : t(
                "Back to sign in",
                "العودة لتسجيل الدخول"
              )}
        </Link>

      </p>

    </AuthLayout>
  );
}