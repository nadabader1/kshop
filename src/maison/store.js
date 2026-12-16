/*
  MAISON | store.js

  - إدارة الحالة المشتركة والمنتجات المفضلة.
*/

import { create } from "zustand";

function read(storage, key, fallback) {
  try {
    return JSON.parse(storage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
}

const initialSession =
  read(sessionStorage, "maison.session", null) ??
  read(localStorage, "maison.session", null);

export const useStore = create((set, get) => ({
  session: initialSession,
  mode: localStorage.getItem("mode") === "dark" ? "dark" : "light",
  shelves: read(localStorage, "maison.shelves", {}),

  toggleMode() {
    const mode = get().mode === "light" ? "dark" : "light";
    localStorage.setItem("mode", mode);
    set({ mode });
  },

  startSession(token, email, remember = false) {
    const owner = email.trim().toLowerCase();
    const session = { token, owner, remember };
    const shelves = { ...get().shelves };
    const guest = shelves.guest?.wishlist ?? [];
    const mine = shelves[owner]?.wishlist ?? [];
    const merged = new Map([...mine, ...guest].map((p) => [String(p.id), p]));

    shelves[owner] = { ...shelves[owner], wishlist: [...merged.values()] };
    shelves.guest = { ...shelves.guest, wishlist: [] };
    localStorage.setItem("maison.shelves", JSON.stringify(shelves));

    localStorage.removeItem("maison.session");
    sessionStorage.removeItem("maison.session");
    (remember ? localStorage : sessionStorage).setItem(
      "maison.session", JSON.stringify(session)
    );
    set({ session, shelves });
  },

  renew(token) {
    const old = get().session;
    if (!old) return;
    const session = { ...old, token };
    (old.remember ? localStorage : sessionStorage).setItem(
      "maison.session", JSON.stringify(session)
    );
    set({ session });
  },

  logout() {
    localStorage.removeItem("maison.session");
    sessionStorage.removeItem("maison.session");
    set({ session: null });
  },

  updateList(key, update) {
    const owner = get().session?.owner ?? "guest";
    const shelves = get().shelves;
    const current = shelves[owner]?.[key] ?? [];
    const next = {
      ...shelves,
      [owner]: { ...shelves[owner], [key]: update(current) },
    };
    localStorage.setItem("maison.shelves", JSON.stringify(next));
    set({ shelves: next });
  },
}));

const empty = [];

export function useList(key) {
  return useStore((s) => s.shelves[s.session?.owner ?? "guest"]?.[key] ?? empty);
}

export function toggleFavorite(product) {
  useStore.getState().updateList("wishlist", (items) =>
    items.some((p) => String(p.id) === String(product.id))
      ? items.filter((p) => String(p.id) !== String(product.id))
      : [...items, product]
  );
}