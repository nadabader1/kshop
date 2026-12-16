/*
  MAISON | axiosInstance.js

  - إنشاء نسخة مشتركة من Axios.
  - تحديد عنوان السيرفر الأساسي.
  - إرسال لغة المستخدم مع طلبات API.
*/

import axios from "axios";
import { useLanguageStore } from "../store/languageStore.js";

// ==========================================
// Backend Base URL
// الرابط الأساسي للباك إند
// ==========================================

export const baseURL =
  import.meta.env.VITE_BASEURL ||
  "https://knowledgeshop.runasp.net/api/";

// ==========================================
// Axios Instance
// إعداد الاتصال مع الباك إند
// ==========================================

export const api = axios.create({
  baseURL,
  timeout: 18000,
});

// ==========================================
// Language Interceptor
// إرسال اللغة الحالية مع كل طلب
// ==========================================

export function withLanguage(config) {
  const language = useLanguageStore.getState().language;

  config.headers["Accept-Language"] = language || "en";

  return config;
}

// تطبيق اللغة على جميع الطلبات
api.interceptors.request.use(withLanguage);

// تصدير Axios للاستخدام في باقي المشروع
export default api;