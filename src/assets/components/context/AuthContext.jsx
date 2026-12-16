/*
  MAISON | AuthContext.jsx

  - مشاركة بيانات المصادقة بين المكونات.
  - مزامنة التوكن مع التخزين المحلي.
  - تحديث الحالة عند تسجيل الدخول والخروج.
*/

import { useState } from "react";

import { AuthContext } from "./AuthState.js";

export function AuthProvider({ children }) {
  const [token, setTokenState] = useState(() =>
    localStorage.getItem("token")
  );

  const setToken = (newToken) => {
    if (newToken) {
      localStorage.setItem("token", newToken);
    } else {
      localStorage.removeItem("token");
    }

    setTokenState(newToken);
  };

  return (
    <AuthContext.Provider value={{ token, setToken }}>
      {children}
    </AuthContext.Provider>
  );
}