/*
  MAISON | router.jsx

  - إدارة التنقل بين صفحات المشروع باستخدام React Router.
  - تحديد المسار الخاص بكل صفحة.
  - تنظيم الصفحات المتداخلة والتخطيطات المشتركة.
*/

import { createBrowserRouter, Navigate } from "react-router-dom";

// ==============================
// Layouts
// ==============================

import { Layout } from "./layouts/MainLayout.jsx";

// ==============================
// Protected Routes
// ==============================

import Private from "./ProtectedRouter.jsx";

// ==============================
// Home Page
// ==============================

import Home from "./assets/Home/Home.jsx";

// ==============================
// Products Pages
// ==============================

import Products from "./assets/components/Products/Products.jsx";


// ==============================
// Authentication Pages
// ==============================

import Login from "./assets/Login/Login.jsx";
import Register from "./assets/Register/Register.jsx";
import SendCode from "./assets/SendCode/SendCode.jsx";
import ResetPassword from "./assets/ResetPassword/ResetPassword.jsx";

// ==============================
// Shopping Pages
// ==============================

import { Cart } from "./assets/pages/Cart/Cart.jsx";
import Wishlist from "./assets/pages/Wishlist.jsx";

// ==============================
// Checkout & Payment
// ==============================

import { Checkout } from "./Checkout/Checkout.jsx";
import Payment from "./Checkout/Payment.jsx";
import { Receipt } from "./Checkout/OrderResult.jsx";

// ==============================
// User Profile
// ==============================

import Account from "./assets/pages/Profile/Profile.jsx";

// ==============================
// Admin Pages
// ==============================

import AdminDirectory from "./assets/pages/Admin/AdminDirectory.jsx";
import AdminOrders from "./assets/pages/Admin/AdminOrders.jsx";

// ==============================
// Other Pages
// ==============================

import Editorial from "./assets/pages/Editorial.jsx";

// ==============================
// إعادة تهيئة تفاصيل المنتج عند تغيير ID
// ==============================

import ProductRoute from "./ProductRoute.jsx";

// ==============================
// Application Router
// ==============================

const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,

    children: [
      // الصفحة الرئيسية
      {
        index: true,
        element: <Home />,
      },

      {
        path: "home",
        element: <Navigate to="/" replace />,
      },

      // جميع المنتجات
      {
        path: "shop",
        element: <Products />,
      },

      {
        path: "products",
        element: <Products />,
      },

      // المنتجات حسب التصنيف
      {
        path: "categories/:categoryId/products",
        element: <Products />,
      },

      // تفاصيل المنتج والتقييمات
      {
        path: "products/:id",
        element: <ProductRoute />,
      },

      {
        path: "product/:id",
        element: <ProductRoute />,
      },

      // المجموعات
      {
        path: "collections",
        element: <Navigate to="/#collections" replace />,
      },

      {
        path: "collections/:slug",
        element: <Editorial page="collections" />,
      },

      // المفضلة
      {
        path: "wishlist",
        element: <Wishlist />,
      },

      // سلة المشتريات
      {
        path: "cart",
        element: (
          <Private>
            <Cart />
          </Private>
        ),
      },

      // معلومات الشحن وإتمام الطلب
      {
        path: "checkout",
        element: (
          <Private>
            <Checkout />
          </Private>
        ),
      },

      // الدفع باستخدام Visa
      {
        path: "payment",
        element: (
          <Private>
            <Payment />
          </Private>
        ),
      },

      // عرض نتيجة الطلب
      {
        path: "order-success",
        element: (
          <Private>
            <Receipt />
          </Private>
        ),
      },

      // الملف الشخصي
      {
        path: "account",
        element: (
          <Private>
            <Account />
          </Private>
        ),
      },

      // الطلبات والعناوين والإعدادات
      {
        path: "account/:tab",
        element: (
          <Private>
            <Account />
          </Private>
        ),
      },

      {
        path: "profile",
        element: (
          <Private>
            <Account />
          </Private>
        ),
      },

      {
        path: "profile/:tab",
        element: (
          <Private>
            <Account />
          </Private>
        ),
      },

      // من نحن
      {
        path: "about",
        element: <Editorial page="about" />,
      },

      // تواصل معنا
      {
        path: "contact",
        element: <Editorial page="contact" />,
      },

      // ==============================
      // Admin Dashboard
      // ==============================

      {
        path: "admin",
        element: <Navigate to="/admin/orders" replace />,
      },

      // إدارة الطلبات وتغيير حالتها
      {
        path: "admin/orders",
        element: (
          <Private>
            <AdminOrders />
          </Private>
        ),
      },

      // إدارة المستخدمين
      {
        path: "admin/users",
        element: (
          <Private>
            <AdminDirectory section="users" />
          </Private>
        ),
      },

      // تفاصيل المستخدم
      {
        path: "admin/users/:id",
        element: (
          <Private>
            <AdminDirectory section="users" />
          </Private>
        ),
      },

      // إدارة المنتجات
      {
        path: "admin/products",
        element: (
          <Private>
            <AdminDirectory section="products" />
          </Private>
        ),
      },

      // إدارة التصنيفات
      {
        path: "admin/categories",
        element: (
          <Private>
            <AdminDirectory section="categories" />
          </Private>
        ),
      },

      // صفحة غير موجودة
      {
        path: "*",
        element: <Editorial />,
      },
    ],
  },

  // ==============================
  // Authentication Routes
  // ==============================

  {
    path: "/login",
    element: <Login />,
  },

  {
    path: "/register",
    element: <Register />,
  },

  {
    path: "/forgot-password",
    element: <SendCode />,
  },

  {
    path: "/sendCode",
    element: <SendCode />,
  },

  {
    path: "/reset-password",
    element: <ResetPassword />,
  },

  {
    path: "/resetPassword",
    element: <ResetPassword />,
  },
]);

// تصدير الراوتر لاستخدامه داخل App.jsx
export default router;