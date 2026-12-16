/*
  MAISON | authSchema.js

  - تعريف قواعد التحقق من بيانات نماذج المصادقة.
  - استخدام Yup للتحقق من الحقول المطلوبة.
  - تحديد رسائل الأخطاء المناسبة.
*/

import * as yup from "yup";

export function getAuthSchema(kind, t) {
  const required = yup.string().required(t("Required field"));
  const fields = { email: required.email(t("Enter a valid email address")) };
  if (kind === "login") fields.password = required;
  if (kind === "register" || kind === "reset") {
    fields.password = required
      .min(6, t("Use at least six characters"))
      .matches(/[A-Z]/, t("Add an uppercase letter"))
      .matches(/[a-z]/, t("Add a lowercase letter"))
      .matches(/[0-9]/, t("Add a number"));
    fields.confirm = required.oneOf(
      [yup.ref("password")],
      t("Passwords must match."),
    );
  }
  if (kind === "register")
    Object.assign(fields, {
      first: required,
      last: required,
      userName: required,
      phoneNumber: required,
    });
  if (kind === "reset") fields.code = required;
  return yup.object(fields);
}