/*
  MAISON | ProtectedRouter.jsx

  - حماية الصفحات التي تحتاج إلى تسجيل الدخول.
  - التحقق من وجود رمز المصادقة Token.
  - تحويل الزائر إلى صفحة الدخول مع حفظ وجهته السابقة.
*/

import { Navigate, useLocation } from "react-router-dom";
import { useAuthStore } from "./store/useAuthStore.jsx";

// حماية الصفحات التي تحتاج إلى تسجيل الدخول
export default function ProtectedRouter({ children }) {
  // الحصول على التوكن من Zustand
  const token = useAuthStore((state) => state.token);

  // حفظ الصفحة الحالية للعودة إليها بعد تسجيل الدخول
  const location = useLocation();

  // تحويل المستخدم إلى صفحة تسجيل الدخول إذا لم يمتلك توكن
  if (!token) {
    return (
      <Navigate
        to="/login"
        replace
        state={{
          from: location.pathname + location.search,
        }}
      />
    );
  }

  // السماح للمستخدم المسجل بالوصول إلى الصفحة
  return children;
}