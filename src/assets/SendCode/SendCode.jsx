/*
  MAISON | SendCode.jsx

  - صفحة طلب رمز استعادة الحساب.
  - عرض النموذج الخاص بطلب رمز التحقق.
*/

import AuthForm from "../components/AuthForm.jsx";

export default function SendCode() {
  return <AuthForm kind="forgot" />;
}