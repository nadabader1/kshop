/*
  MAISON | Register.jsx

  - صفحة إنشاء حساب جديد.
  - التحقق من صحة البيانات المدخلة.
  - فحص قوة كلمة المرور.
  - إرسال بيانات التسجيل ومعالجة رسائل الخطأ.
*/

import { useState } from "react";

import {
  Link,
  useLocation,
  useNavigate,
} from "react-router-dom";

import { useForm, useWatch } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";

import * as yup from "yup";

import VisibilityOutlinedIcon from "@mui/icons-material/VisibilityOutlined";
import VisibilityOffOutlinedIcon from "@mui/icons-material/VisibilityOffOutlined";
import CheckIcon from "@mui/icons-material/Check";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";

import api from "../../api/axiosInstance.js";

import { useText } from "../components/hooks/catalogApi.js";

import { Preferences } from "../components/Navbar.jsx";

import "./register.css";

// ==========================================
// حساب قوة كلمة المرور أثناء الكتابة
// ==========================================

function getPasswordStrength(password = "") {
  let score = 0;

  if (password.length >= 8) score++;

  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) {
    score++;
  }

  if (/[0-9]/.test(password)) score++;

  if (/[^A-Za-z0-9\s]/.test(password)) score++;

  if (password.length < 8) {
    return Math.min(score, 1);
  }

  return score;
}

// ==========================================
// التحقق من بيانات التسجيل
// ==========================================

function createRegisterSchema(t) {
  return yup.object({
    firstName: yup
      .string()
      .trim()
      .required(
        t("First name is required", "الاسم الأول مطلوب")
      ),

    lastName: yup
      .string()
      .trim()
      .required(
        t("Last name is required", "اسم العائلة مطلوب")
      ),

    userName: yup
      .string()
      .trim()
      .required(
        t("Username is required", "اسم المستخدم مطلوب")
      )
      .matches(
        /^\S+$/,
        t(
          "Username cannot contain spaces",
          "اسم المستخدم لا يمكن أن يحتوي على مسافات"
        )
      ),

    email: yup
      .string()
      .trim()
      .email(
        t(
          "Enter a valid email address",
          "أدخلي بريدًا إلكترونيًا صحيحًا"
        )
      )
      .required(
        t("Email is required", "البريد الإلكتروني مطلوب")
      ),

    phoneNumber: yup
      .string()
      .trim()
      .transform((value) =>
        value ? value.replace(/[\s()-]/g, "") : value
      )
      .matches(
        /^\+?[0-9]{7,15}$/,
        t(
          "Enter a valid phone number",
          "أدخلي رقم هاتف صحيحًا"
        )
      )
      .required(
        t("Phone number is required", "رقم الهاتف مطلوب")
      ),

    password: yup
      .string()
      .required(
        t("Password is required", "كلمة المرور مطلوبة")
      )
      .min(
        8,
        t(
          "Use at least 8 characters",
          "كلمة المرور يجب أن تحتوي على 8 أحرف على الأقل"
        )
      )
      .matches(
        /[A-Z]/,
        t(
          "Add an uppercase letter",
          "أضيفي حرفًا إنجليزيًا كبيرًا"
        )
      )
      .matches(
        /[a-z]/,
        t(
          "Add a lowercase letter",
          "أضيفي حرفًا إنجليزيًا صغيرًا"
        )
      )
      .matches(
        /[0-9]/,
        t("Add a number", "أضيفي رقمًا")
      )
      .matches(
        /[^A-Za-z0-9\s]/,
        t("Add a special character", "أضيفي رمزًا خاصًا")
      ),

    confirmPassword: yup
      .string()
      .required(
        t(
          "Confirm your password",
          "أكدي كلمة المرور"
        )
      )
      .oneOf(
        [yup.ref("password")],
        t(
          "Passwords do not match",
          "كلمتا المرور غير متطابقتين"
        )
      ),

    terms: yup
      .boolean()
      .oneOf(
        [true],
        t(
          "Please accept the terms",
          "يرجى الموافقة على الشروط"
        )
      ),
  });
}

// ==========================================
// الصفحة الرئيسية للتسجيل
// ==========================================

export default function Register() {
  const t = useText();

  const navigate = useNavigate();
  const location = useLocation();

  const [showPassword, setShowPassword] = useState(false);

  const [showConfirmPassword, setShowConfirmPassword] =
    useState(false);

  const [serverErrors, setServerErrors] = useState([]);

  const schema = createRegisterSchema(t);

  // إدارة النموذج والتحقق من البيانات
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: yupResolver(schema),
    mode: "onTouched",

    defaultValues: {
      firstName: "",
      lastName: "",
      email: location.state?.email || "",
      userName: "",
      phoneNumber: "",
      password: "",
      confirmPassword: "",
      terms: false,
    },
  });

  // مراقبة كلمة المرور وتحديث مؤشر القوة
  const password = useWatch({
    control,
    name: "password",
    defaultValue: "",
  });

  const strength = getPasswordStrength(password);

  const strengthLabels = [
    t("Enter a password", "أدخلي كلمة المرور"),
    t("Weak password", "كلمة مرور ضعيفة"),
    t("Fair password", "كلمة مرور مقبولة"),
    t("Good password", "كلمة مرور جيدة"),
    t("Strong password", "كلمة مرور قوية"),
  ];

  // مميزات حساب MAISON
  const benefits = [
    {
      title: t(
        "Explore seasonal collections",
        "اكتشفي مجموعات الموسم"
      ),

      description: t(
        "Discover carefully selected pieces and new arrivals.",
        "اكتشفي القطع المختارة بعناية وأحدث المنتجات."
      ),
    },

    {
      title: t(
        "Your personal wishlist",
        "قائمة مفضلاتك الشخصية"
      ),

      description: t(
        "Save your favorite pieces and revisit them anytime.",
        "احفظي قطعك المفضلة وعودي إليها في أي وقت."
      ),
    },

    {
      title: t(
        "Personal account and order history",
        "حسابك الشخصي وسجل الطلبات"
      ),

      description: t(
        "Manage your account and follow your recent orders.",
        "أديري حسابك وتابعي طلباتك الأخيرة."
      ),
    },
  ];

  // ==========================================
  // إرسال البيانات إلى الباك إند
  // ==========================================

  async function onSubmit(values) {
    if (isSubmitting) return;

    setServerErrors([]);

    try {
      // دمج الاسم الأول والأخير حسب شكل الطلب الحالي
      const payload = {
        fullName: `${values.firstName} ${values.lastName}`,

        userName: values.userName,

        email: values.email,

        phoneNumber: values.phoneNumber,

        password: values.password,
      };

      const response = await api.post(
        "auth/Account/Register",
        payload
      );

      // التعامل مع السيرفر إذا أعاد فشلًا داخل الاستجابة
      if (
        response.data?.success === false ||
        response.data?.isSuccess === false
      ) {
        setServerErrors([
          response.data?.message ||
            t(
              "Registration failed",
              "تعذر إنشاء الحساب"
            ),
        ]);

        return;
      }

      // بعد نجاح التسجيل ننتقل إلى تسجيل الدخول
      // لا نحفظ كلمة المرور في Local Storage

      navigate("/login", {
        replace: true,

        state: {
          email: values.email,
          registered: true,
          from: location.state?.from,
        },
      });
    } catch (error) {
      const data = error.response?.data;

      const validationErrors = [];

      // دعم أخطاء التحقق القادمة من الباك إند
      if (data?.errors && typeof data.errors === "object") {
        Object.values(data.errors)
          .flat()
          .forEach((item) => {
            if (typeof item === "string") {
              validationErrors.push(item);
            } else if (typeof item?.description === "string") {
              validationErrors.push(item.description);
            }
          });
      }

      if (validationErrors.length > 0) {
        setServerErrors(validationErrors);

        return;
      }

      if (!error.response) {
        setServerErrors([
          t(
            "Unable to connect to the server. Please try again.",
            "تعذر الاتصال بالسيرفر. حاولي مرة أخرى."
          ),
        ]);

        return;
      }

      const message =
        typeof data === "string"
          ? data
          : data?.message || data?.title;

      setServerErrors([
        typeof message === "string"
          ? message
          : t(
              "Unable to create your account. Please try again.",
              "تعذر إنشاء الحساب. حاولي مرة أخرى."
            ),
      ]);
    }
  }

  return (
    <main className="register-page">

      {/* ==================================
          القسم التعريفي بالمتجر
      ================================== */}

      <aside className="register-story">

        <div className="register-story-top">
          <Link to="/" className="register-brand">
            MAISON
          </Link>

          <span className="register-edition">
            EDITION 2025
          </span>
        </div>

        <div className="register-story-content">

          <small className="register-eyebrow">
            {t(
              "CLIENT PRIVILEGE & ATELIER",
              "امتيازات أعضاء ميزون"
            )}
          </small>

          <h1>
            {t(
              "Join the MAISON Collective",
              "انضمي إلى مجتمع ميزون"
            )}
          </h1>

          <p className="register-description">
            {t(
              "An intimate ecosystem curating slow luxury, bespoke garment tailoring, and intentional craft. Become part of our global private circle.",
              "عالم يجمع الأناقة الهادئة والتصاميم المختارة بعناية والحرفية المتقنة. انضمي إلى مجتمعنا واكتشفي تجربة تسوق مميزة."
            )}
          </p>

          {/* مميزات إنشاء الحساب */}

          <div className="register-benefits">

            {benefits.map((benefit) => (
              <div
                className="register-benefit"
                key={benefit.title}
              >
                <span className="register-check">
                  <CheckIcon fontSize="small" />
                </span>

                <div>
                  <h3>{benefit.title}</h3>

                  <p>{benefit.description}</p>
                </div>
              </div>
            ))}
          </div>

          {/* صورة التصميم */}

          <div className="register-image">
            <img
              src="/maison/atelier.jpg"
              alt={t(
                "MAISON fashion atelier",
                "دار أزياء ميزون"
              )}
            />

            <span>
              L'ATELIER STUDIO · MAISON
            </span>
          </div>
        </div>

        <div className="register-story-footer">

          <Link to="/about">
            {t("Our story", "قصتنا")}
          </Link>

          <span>
            © {new Date().getFullYear()} MAISON
          </span>
        </div>
      </aside>

      {/* ==================================
          نموذج إنشاء الحساب
      ================================== */}

      <section className="register-form-side">

        {/* تغيير اللغة والوضع الليلي */}

        <div className="register-preferences">
          <Preferences />
        </div>

        <div className="register-form-container">

          <h2>
            {t(
              "Create your account",
              "إنشاء حساب جديد"
            )}
          </h2>

          <p className="register-subtitle">
            {t(
              "Join MAISON today.",
              "انضمي إلى ميزون اليوم."
            )}
          </p>

          {/* عرض أخطاء السيرفر */}

          {serverErrors.length > 0 && (
            <div
              className="register-server-error"
              role="alert"
            >
              {serverErrors.map((message, index) => (
                <p key={index}>{message}</p>
              ))}
            </div>
          )}

          <form
            onSubmit={handleSubmit(onSubmit)}
            className="register-form"
            noValidate
          >

            {/* الاسم الأول والأخير */}

            <div className="register-two-fields">

              <div className="register-field">
                <label htmlFor="firstName">
                  {t("FIRST NAME", "الاسم الأول")}
                </label>

                <input
                  id="firstName"
                  type="text"
                  placeholder={t("Eleanor", "سارة")}
                  autoComplete="given-name"
                  aria-invalid={Boolean(errors.firstName)}
                  {...register("firstName")}
                />

                {errors.firstName && (
                  <small className="register-error">
                    {errors.firstName.message}
                  </small>
                )}
              </div>

              <div className="register-field">
                <label htmlFor="lastName">
                  {t("LAST NAME", "اسم العائلة")}
                </label>

                <input
                  id="lastName"
                  type="text"
                  placeholder={t("Vance", "أحمد")}
                  autoComplete="family-name"
                  aria-invalid={Boolean(errors.lastName)}
                  {...register("lastName")}
                />

                {errors.lastName && (
                  <small className="register-error">
                    {errors.lastName.message}
                  </small>
                )}
              </div>
            </div>

            {/* اسم المستخدم */}

            <div className="register-field">
              <label htmlFor="userName">
                {t("USERNAME", "اسم المستخدم")}
              </label>

              <input
                id="userName"
                type="text"
                placeholder="eleanor_vance"
                autoComplete="username"
                aria-invalid={Boolean(errors.userName)}
                {...register("userName")}
              />

              {errors.userName && (
                <small className="register-error">
                  {errors.userName.message}
                </small>
              )}
            </div>

            {/* البريد الإلكتروني */}

            <div className="register-field">
              <label htmlFor="email">
                {t("EMAIL ADDRESS", "البريد الإلكتروني")}
              </label>

              <input
                id="email"
                type="email"
                dir="ltr"
                placeholder="name@example.com"
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
                {...register("email")}
              />

              {errors.email && (
                <small className="register-error">
                  {errors.email.message}
                </small>
              )}
            </div>

            {/* رقم الهاتف */}

            <div className="register-field">
              <label htmlFor="phoneNumber">
                {t("PHONE NUMBER", "رقم الهاتف")}
              </label>

              <input
                id="phoneNumber"
                type="tel"
                dir="ltr"
                placeholder="+970 5X XXX XXXX"
                autoComplete="tel"
                aria-invalid={Boolean(errors.phoneNumber)}
                {...register("phoneNumber")}
              />

              {errors.phoneNumber && (
                <small className="register-error">
                  {errors.phoneNumber.message}
                </small>
              )}
            </div>

            {/* كلمة المرور */}

            <div className="register-field">

              <div className="register-label-row">
                <label htmlFor="password">
                  {t("PASSWORD", "كلمة المرور")}
                </label>

                <small>
                  {t(
                    "Min. 8 characters",
                    "8 أحرف على الأقل"
                  )}
                </small>
              </div>

              <div className="register-password-wrapper">

                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••••"
                  autoComplete="new-password"
                  aria-invalid={Boolean(errors.password)}
                  {...register("password")}
                />

                <button
                  type="button"
                  aria-label={
                    showPassword
                      ? t("Hide password", "إخفاء كلمة المرور")
                      : t("Show password", "إظهار كلمة المرور")
                  }
                  onClick={() =>
                    setShowPassword((previous) => !previous)
                  }
                >
                  {showPassword ? (
                    <VisibilityOffOutlinedIcon fontSize="small" />
                  ) : (
                    <VisibilityOutlinedIcon fontSize="small" />
                  )}
                </button>
              </div>

              {errors.password && (
                <small className="register-error">
                  {errors.password.message}
                </small>
              )}

              <small className="register-password-hint">
                {t(
                  "Use uppercase and lowercase letters, a number and a special character.",
                  "استخدمي حرفًا كبيرًا وصغيرًا ورقمًا ورمزًا خاصًا."
                )}
              </small>

              {/* مؤشر قوة كلمة المرور */}

              <div className="register-strength">

                <div className="register-strength-label">
                  <span>
                    {t("Security rating", "قوة كلمة المرور")}
                  </span>

                  <span aria-live="polite">
                    {strengthLabels[strength]}
                  </span>
                </div>

                <div
                  className={`register-strength-bars level-${strength}`}
                >
                  {[1, 2, 3, 4].map((level) => (
                    <span
                      key={level}
                      className={
                        level <= strength ? "filled" : ""
                      }
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* تأكيد كلمة المرور */}

            <div className="register-field">

              <label htmlFor="confirmPassword">
                {t(
                  "CONFIRM PASSWORD",
                  "تأكيد كلمة المرور"
                )}
              </label>

              <div className="register-password-wrapper">

                <input
                  id="confirmPassword"
                  type={
                    showConfirmPassword ? "text" : "password"
                  }
                  placeholder="••••••••••"
                  autoComplete="new-password"
                  aria-invalid={Boolean(errors.confirmPassword)}
                  {...register("confirmPassword")}
                />

                <button
                  type="button"
                  aria-label={t(
                    "Toggle password confirmation visibility",
                    "إظهار أو إخفاء تأكيد كلمة المرور"
                  )}
                  onClick={() =>
                    setShowConfirmPassword(
                      (previous) => !previous
                    )
                  }
                >
                  {showConfirmPassword ? (
                    <VisibilityOffOutlinedIcon fontSize="small" />
                  ) : (
                    <VisibilityOutlinedIcon fontSize="small" />
                  )}
                </button>
              </div>

              {errors.confirmPassword && (
                <small className="register-error">
                  {errors.confirmPassword.message}
                </small>
              )}
            </div>

            {/* الموافقة على الشروط */}

            <div className="register-terms">

              <label>
                <input
                  type="checkbox"
                  {...register("terms")}
                />

                <span>
                  {t(
                    "I agree to the Terms of Service and Privacy Policy",
                    "أوافق على شروط الاستخدام وسياسة الخصوصية"
                  )}
                </span>
              </label>

              {errors.terms && (
                <small className="register-error">
                  {errors.terms.message}
                </small>
              )}
            </div>

            {/* زر إنشاء الحساب */}

            <button
              type="submit"
              className="register-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? (
                t(
                  "Creating account...",
                  "جارٍ إنشاء الحساب..."
                )
              ) : (
                <>
                  {t("Create account", "إنشاء حساب")}

                  <ArrowForwardIcon fontSize="small" />
                </>
              )}
            </button>
          </form>

          {/* التسجيل الاجتماعي يحتاج دعم الباك إند */}

          <div className="register-divider">
            <span>
              {t("OR CONTINUE WITH", "أو المتابعة باستخدام")}
            </span>
          </div>

          <div className="register-social">

            <button
              type="button"
              disabled
              title={t(
                "Currently unavailable",
                "غير متوفر حاليًا"
              )}
            >
              <strong className="register-google">
                G
              </strong>

              Google
            </button>

            <button
              type="button"
              disabled
              title={t(
                "Currently unavailable",
                "غير متوفر حاليًا"
              )}
            >
              Apple
            </button>
          </div>

          <small className="register-social-note">
            {t(
              "Social registration is currently unavailable.",
              "التسجيل عبر الحسابات الخارجية غير متوفر حاليًا."
            )}
          </small>

          {/* الانتقال لتسجيل الدخول */}

          <p className="register-login-link">
            {t(
              "Already have an account?",
              "لديك حساب بالفعل؟"
            )}{" "}

            <Link
              to="/login"
              state={{ from: location.state?.from }}
            >
              {t("Sign in", "تسجيل الدخول")}
            </Link>
          </p>
        </div>
      </section>
    </main>
  );
}