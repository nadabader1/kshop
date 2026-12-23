import {ToastContainer} from "react-toastify";
/*
  MAISON | الملف الرئيسي للتطبيق

  مسؤول عن تشغيل التطبيق وربط مكوناته الأساسية.

  - إدارة التنقل بين الصفحات باستخدام React Router
  - إدارة بيانات السيرفر باستخدام React Query
  - التحكم باللغة العربية والإنجليزية
  - تحديد اتجاه الصفحة RTL و LTR
  - التحكم بالوضع الليلي والنهاري
*/

import { CacheProvider } from "@emotion/react";
import createCache from "@emotion/cache";
import { prefixer } from "stylis";
import rtlPlugin from "@mui/stylis-plugin-rtl";
import { useLayoutEffect, useMemo } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, createTheme } from "@mui/material/styles";
import { RouterProvider } from "react-router-dom";
import router from "./router.jsx";
import { useLanguageStore } from "./store/languageStore.js";
import { useThemeStore } from "./store/themeStore.js";

const ltrCache = createCache({ key: "maison" });
const rtlCache = createCache({
  key: "maisonrtl",
  stylisPlugins: [prefixer, rtlPlugin],
});
const queryClient = new QueryClient({
  defaultOptions: {
    queries: { retry: 1, staleTime: 60000 },
    mutations: { retry: false },
  },
});
export default function App() {
  const { language } = useLanguageStore(),
    { mode } = useThemeStore();
  const direction = language === "ar" ? "rtl" : "ltr";
  useLayoutEffect(() => {
    document.documentElement.lang = language;
    document.documentElement.dir = direction;
    document.documentElement.dataset.theme = mode;
  }, [language, direction, mode]);
  const theme = useMemo(
    () =>
      createTheme({
        direction,
        palette: {
          mode,
          primary: { main: mode === "dark" ? "#bda6fc" : "#5c3da9" },
        },
        typography: { fontFamily: "inherit" },
      }),
    [direction, mode],
  );
  return (
    <QueryClientProvider client={queryClient}>
      <CacheProvider value={direction === "rtl" ? rtlCache : ltrCache}>
        <ThemeProvider theme={theme}>
          <RouterProvider router={router} /><ToastContainer theme={mode} rtl={direction==="rtl"} autoClose={2800} limit={3}/>
        </ThemeProvider>
      </CacheProvider>
    </QueryClientProvider>
  );
}