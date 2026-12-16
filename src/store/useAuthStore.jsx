/*
  MAISON | useAuthStore.jsx

  - إدارة حالة تسجيل الدخول باستخدام Zustand.
  - التعامل مع رمز المصادقة وبيانات الجلسة.
  - استعادة حالة المستخدم من البيانات المحفوظة.
*/

import { create } from "zustand";

// ==========================================
// استرجاع جلسة المستخدم عند تحديث الصفحة
// ==========================================

function getSavedToken() {
  try {
    return (
      localStorage.getItem("token") ||
      sessionStorage.getItem("token") ||
      null
    );
  } catch {
    return null;
  }
}

// ==========================================
// إدارة حالة تسجيل الدخول باستخدام Zustand
// ==========================================

export const useAuthStore = create((set) => ({

  // قراءة حالة تسجيل الدخول عند تشغيل التطبيق
  token: getSavedToken(),

  // ========================================
  // حفظ جلسة المستخدم
  // ========================================

  save: (token, remember = false) => {
    // حذف بيانات تسجيل الدخول السابقة
    localStorage.removeItem("token");
    sessionStorage.removeItem("token");

    // عند تسجيل الخروج
    if (!token) {
      localStorage.removeItem("maison.owner");
      sessionStorage.removeItem("maison.owner");

      set({
        token: null,
      });

      return;
    }

    if (typeof token !== "string" || !token.trim()) {
      throw new Error("Invalid login session");
    }

    // عند اختيار Remember me
    if (remember) {
      localStorage.setItem("token", token);
    } else {
      // حفظ الجلسة ضمن التبويب الحالي
      sessionStorage.setItem("token", token);
    }

    // تحديث حالة المستخدم داخل React
    set({
      token,
    });
  },

  // ========================================
  // تحديث حالة تسجيل الدخول
  // ========================================

  setToken: (token, remember = false) => {
    useAuthStore.getState().save(token, remember);
  },

  // ========================================
  // تسجيل الخروج
  // ========================================

  logout: () => {
    localStorage.removeItem("token");
    sessionStorage.removeItem("token");

    localStorage.removeItem("maison.owner");
    sessionStorage.removeItem("maison.owner");

    sessionStorage.removeItem("maison.receipt");

    set({
      token: null,
    });
  },
}));

// دعم الاستيراد بالطريقتين
export default useAuthStore;