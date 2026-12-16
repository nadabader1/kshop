/*
  MAISON | authAxiosInstance.js

  - إدارة الطلبات التي تحتاج إلى تسجيل الدخول.
  - إرفاق التوكن داخل Authorization Header.
  - معالجة انتهاء صلاحية التوكن وخطأ 401.
  - التحقق من الجلسة قبل إعادة إرسال الطلب.
*/

import axios from "axios";
import api, { baseURL, withLanguage } from "./axiosInstance.js";
import { useAuthStore } from "../store/useAuthStore.jsx";

const auth = axios.create({ baseURL, timeout: 18000 });
auth.interceptors.request.use((config) => {
  const token = useAuthStore.getState().token;
  config.sessionOwner =
    sessionStorage.getItem("maison.owner") ||
    localStorage.getItem("maison.owner");
  if (token) config.headers.Authorization = "Bearer " + token;
  return withLanguage(config);
});
export function readToken(data) {
  const body = data?.response ?? data;
  return body?.accessToken ?? body?.token;
}
let refreshing;
auth.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    const previous = useAuthStore.getState().token;
    if (error.response?.status !== 401 || request._retry || !previous)
      throw error;
    const ownerNow = () =>
      sessionStorage.getItem("maison.owner") ||
      localStorage.getItem("maison.owner");
    if (ownerNow() !== request.sessionOwner) throw error;
    request._retry = true;
    if (request.headers.Authorization !== "Bearer " + previous)
      return auth(request);
    const remember = Boolean(localStorage.getItem("token"));
    refreshing ??= api
      .post("auth/Account/RefreshToken", null, {
        withCredentials: true,
        headers: { Authorization: "Bearer " + previous },
      })
      .then(({ data }) => {
        const token = readToken(data);
        if (!token) throw new Error("Refresh response missing token");
        if (useAuthStore.getState().token === previous)
          useAuthStore.getState().save(token, remember);
      })
      .catch((failure) => {
        if (useAuthStore.getState().token === previous)
          useAuthStore.getState().save(null);
        throw failure;
      })
      .finally(() => {
        refreshing = undefined;
      });
    await refreshing;
    if (!useAuthStore.getState().token || ownerNow() !== request.sessionOwner)
      throw error;
    return auth(request);
  },
);
export default auth;