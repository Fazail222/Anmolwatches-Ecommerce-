import { MotionConfig } from "framer-motion";
import { lazy, Suspense } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { AdminLayout } from "./components/layout/AdminLayout.jsx";
import { StoreLayout } from "./components/layout/StoreLayout.jsx";
import { ProtectedAdminRoute, ProtectedCustomerRoute } from "./components/ProtectedRoutes.jsx";
import { AuthProvider } from "./context/AuthProvider.jsx";
import { CartProvider } from "./context/CartProvider.jsx";
import { SettingsProvider } from "./context/SettingsProvider.jsx";
import { ToastProvider } from "./context/ToastProvider.jsx";
import { AccountLayout } from "./pages/account/AccountLayout.jsx";
import { AccountOrderDetailPage } from "./pages/account/AccountOrderDetailPage.jsx";
import { AccountOrdersPage } from "./pages/account/AccountOrdersPage.jsx";
import { AccountOverviewPage } from "./pages/account/AccountOverviewPage.jsx";
import { AccountProfilePage } from "./pages/account/AccountProfilePage.jsx";
import { ForgotPasswordPage } from "./pages/auth/ForgotPasswordPage.jsx";
import { LoginPage } from "./pages/auth/LoginPage.jsx";
import { RegisterPage } from "./pages/auth/RegisterPage.jsx";
import { NotFoundPage } from "./pages/NotFoundPage.jsx";
import { CartPage } from "./pages/storefront/CartPage.jsx";
import { CheckoutPage } from "./pages/storefront/CheckoutPage.jsx";
import { ContactPage } from "./pages/storefront/ContactPage.jsx";
import { ContentInfoPage } from "./pages/storefront/ContentInfoPage.jsx";
import { FaqPage } from "./pages/storefront/FaqPage.jsx";
import { HeritagePage } from "./pages/storefront/HeritagePage.jsx";
import { HomePage } from "./pages/storefront/HomePage.jsx";
import { OrderConfirmationPage } from "./pages/storefront/OrderConfirmationPage.jsx";
import { ProductDetailPage } from "./pages/storefront/ProductDetailPage.jsx";
import { ShopPage } from "./pages/storefront/ShopPage.jsx";
import { ScrollToTop } from "./components/ui/ScrollToTop.jsx";
const AdminLoginPage = lazy(() =>
  import("./pages/admin/AdminLoginPage.jsx").then((m) => ({ default: m.AdminLoginPage }))
);
const AdminDashboardPage = lazy(() =>
  import("./pages/admin/AdminDashboardPage.jsx").then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminProductsPage = lazy(() =>
  import("./pages/admin/AdminProductsPage.jsx").then((m) => ({ default: m.AdminProductsPage }))
);
const AdminProductFormPage = lazy(() =>
  import("./pages/admin/AdminProductFormPage.jsx").then((m) => ({
    default: m.AdminProductFormPage,
  }))
);
const AdminCategoriesPage = lazy(() =>
  import("./pages/admin/AdminCategoriesPage.jsx").then((m) => ({
    default: m.AdminCategoriesPage,
  }))
);
const AdminOrdersPage = lazy(() =>
  import("./pages/admin/AdminOrdersPage.jsx").then((m) => ({ default: m.AdminOrdersPage }))
);
const AdminOrderDetailPage = lazy(() =>
  import("./pages/admin/AdminOrderDetailPage.jsx").then((m) => ({
    default: m.AdminOrderDetailPage,
  }))
);
const AdminInventoryPage = lazy(() =>
  import("./pages/admin/AdminInventoryPage.jsx").then((m) => ({ default: m.AdminInventoryPage }))
);
const AdminSettingsPage = lazy(() =>
  import("./pages/admin/AdminSettingsPage.jsx").then((m) => ({ default: m.AdminSettingsPage }))
);
const AdminContentPage = lazy(() =>
  import("./pages/admin/AdminContentPage.jsx").then((m) => ({ default: m.AdminContentPage }))
);

const RouteFallback = () => (
  <div className="flex min-h-[60vh] items-center justify-center">
    <div className="h-9 w-9 animate-spin rounded-full border-2 border-gold border-t-transparent" />
  </div>
);

const AppRoutes = () => (
  <Suspense fallback={<RouteFallback />}>
    <Routes>
      {/* Storefront */}
      <Route element={<StoreLayout />}>
        <Route path="/" element={<HomePage />} />
        <Route path="/shop" element={<ShopPage />} />
        <Route path="/product/:slug" element={<ProductDetailPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/order-confirmation/:orderNumber" element={<OrderConfirmationPage />} />

        {/* Info & Policies */}
        <Route path="/about" element={<HeritagePage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/faq" element={<FaqPage />} />
        <Route path="/policies/returns" element={<ContentInfoPage slug="returns" />} />
        <Route path="/policies/shipping" element={<ContentInfoPage slug="shipping" />} />
        <Route path="/policies/privacy" element={<ContentInfoPage slug="privacy" />} />
        <Route path="/policies/terms" element={<ContentInfoPage slug="terms" />} />

        {/* Customer Protected */}
        <Route element={<ProtectedCustomerRoute />}>
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/account" element={<AccountLayout />}>
            <Route index element={<AccountOverviewPage />} />
            <Route path="profile" element={<AccountProfilePage />} />
            <Route path="orders" element={<AccountOrdersPage />} />
            <Route path="orders/:id" element={<AccountOrderDetailPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>

      {/* Admin */}
      <Route path="/admin/login" element={<AdminLoginPage />} />
      <Route element={<ProtectedAdminRoute />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminDashboardPage />} />
          <Route path="products" element={<AdminProductsPage />} />
          <Route path="products/new" element={<AdminProductFormPage mode="create" />} />
          <Route path="products/:id/edit" element={<AdminProductFormPage mode="edit" />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="orders/:id" element={<AdminOrderDetailPage />} />
          <Route path="inventory" element={<AdminInventoryPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
          <Route path="content" element={<AdminContentPage />} />
        </Route>
      </Route>
    </Routes>
  </Suspense>
);

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      
      <BrowserRouter>
      <ScrollToTop />
        <ToastProvider>
          <SettingsProvider>
            <AuthProvider>
              <CartProvider>
                <AppRoutes />
              </CartProvider>
            </AuthProvider>
          </SettingsProvider>
        </ToastProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
