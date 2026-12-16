/*
  MAISON | useCart.jsx

  - هوك مخصص لجلب سلة المستخدم من السيرفر.
  - قراءة بيانات المنتجات حسب اللغة الحالية.
  - التحقق من توفر الصور ومعالجة البيانات الناقصة.
*/

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useResource, readPages } from "./catalogApi.js";
import { useLanguageStore } from "../../../store/languageStore.js";

export default function useCart() {
  const language = useLanguageStore((state) => state.language);

  // جلب بيانات السلة من الباك إند
  const cartQuery = useResource("cart", "Carts", true);

  // استخراج المنتجات الموجودة في السلة
  const cartItems = Array.isArray(cartQuery.data)
    ? cartQuery.data
    : cartQuery.data?.items ?? cartQuery.data?.cartItems ?? [];

  // التحقق من وجود منتجات بدون صور
  const needsImages = cartItems.some(
    (item) =>
      !item.image &&
      !item.productImage &&
      !item.imageUrl &&
      !item.product?.image
  );

  // جلب صور إضافية عند غياب صورة المنتج من السلة فقط
  const productsQuery = useQuery({
    queryKey: ["catalog", "Products", language],

    queryFn: ({ signal }) => {
      return readPages("Products", signal);
    },

    enabled: cartQuery.isSuccess && needsImages,

    staleTime: 5 * 60 * 1000,
  });

  // دمج صور المنتجات مع بيانات السلة
  const cartWithImages = useMemo(() => {
    const cart = cartQuery.data;

    if (!cart) return cart;

    const products = productsQuery.data ?? [];

    // ربط كل منتج برقمه للحصول على الصورة الصحيحة
    const productMap = new Map(
      products.map((product) => [
        String(product.id),
        product,
      ])
    );

    const addImage = (item) => {
      const productId =
        item.productId ??
        item.product?.id ??
        item.id;

      const product = productMap.get(String(productId));

      const image =
        item.image ||
        item.productImage ||
        item.imageUrl ||
        item.product?.image ||
        product?.image ||
        "";

      return {
        ...item,
        image,
        productImage: image,
      };
    };

    // دعم السلة إذا كانت مصفوفة مباشرة
    if (Array.isArray(cart)) {
      return cart.map(addImage);
    }

    // دعم استجابة الباك إند الحالية
    if (Array.isArray(cart.items)) {
      return {
        ...cart,
        items: cart.items.map(addImage),
      };
    }

    // دعم صيغة cartItems
    if (Array.isArray(cart.cartItems)) {
      return {
        ...cart,
        cartItems: cart.cartItems.map(addImage),
      };
    }

    return cart;
  }, [cartQuery.data, productsQuery.data]);

  return {
    ...cartQuery,
    data: cartWithImages,
  };
}