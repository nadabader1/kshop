/*
  MAISON | ResetPassword.jsx

  - صفحة إعادة تعيين كلمة المرور.
  - عرض النموذج المخصص لإدخال بيانات الاستعادة.
*/

import AuthForm from "../components/AuthForm.jsx";

export default function ResetPassword() {
  return <AuthForm kind="reset" />;
}