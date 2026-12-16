/*
  MAISON | client.js

  - تجهيز الاتصال بالسيرفر.
  - توفير أدوات مشتركة لقراءة الاستجابة وبيانات المصادقة.
*/

import axios from "axios";
import { useShopStore } from "../maison/store";

const baseURL =
  import.meta.env.VITE_BASEURL || "https://knowledgeshop.runasp.net/api/";

export const api = axios.create({ baseURL, timeout: 20000 });
export const authApi = axios.create({ baseURL, timeout: 20000 });

api.interceptors.request.use((config) => {
  config.headers["Accept-Language"] = useShopStore.getState().language;
  return config;
});

authApi.interceptors.request.use((config) => {
  const { token, language, owner } = useShopStore.getState();
  config.headers["Accept-Language"] = language;
  config.sessionOwner = owner;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export function unwrap(data) {
  return data?.response ?? data;
}

export function getToken(data) {
  const body = unwrap(data);
  return body?.accessToken ?? body?.token;
}

let refreshing = null;

authApi.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error.config;
    const session = useShopStore.getState();

    if (
      error.response?.status !== 401 ||
      !request ||
      request.retried ||
      !session.token ||
      request.sessionOwner !== session.owner
    ) {
      throw error;
    }

    request.retried = true;

    if (request.headers.Authorization !== `Bearer ${session.token}`) {
      return authApi(request);
    }

    if (!refreshing) {
      const previous = session.token;

      refreshing = api
        .post("auth/Account/RefreshToken", null, {
          withCredentials: true,
          headers: { Authorization: `Bearer ${previous}` },
        })
        .then(({ data }) => {
          const token = getToken(data);
          if (!token) throw new Error("Missing access token");

          if (useShopStore.getState().token === previous) {
            useShopStore.getState().updateToken(token);
          }
        })
        .catch((failure) => {
          if (useShopStore.getState().token === previous) {
            useShopStore.getState().logout();
          }
          throw failure;
        })
        .finally(() => {
          refreshing = null;
        });
    }

    await refreshing;

    const current = useShopStore.getState();
    if (!current.token || current.owner !== request.sessionOwner) throw error;
    return authApi(request);
  }
);