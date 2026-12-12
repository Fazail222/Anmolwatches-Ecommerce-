import axios from "axios";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api/v1";

export class ApiError extends Error {
  constructor(message, { status = 500, code = "UNKNOWN_ERROR", details = [] } = {}) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export const http = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    "Content-Type": "application/json",
  },
});

http.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status || 500;
    const payload = error.response?.data?.error;
    const message =
      payload?.message ||
      error.response?.data?.message ||
      error.message ||
      "Unable to reach server";
    return Promise.reject(
      new ApiError(message, {
        status,
        code: payload?.code || "REQUEST_FAILED",
        details: Array.isArray(payload?.details) ? payload.details : [],
      })
    );
  }
);

const cleanParams = (params = {}) => {
  const out = {};
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== null && val !== "") {
      out[key] = val;
    }
  }
  return out;
};

export const api = {
  // Public
  getHealth: () => http.get("/health"),
  getPublicSettings: () => http.get("/settings/public"),
  getPublicCategories: () => http.get("/categories"),
  getPublicProducts: (params) => http.get("/products", { params: cleanParams(params) }),
  getPublicProductBySlug: (slug) => http.get(`/products/${encodeURIComponent(slug)}`),
  getContentPage: (slug) => http.get(`/content/${encodeURIComponent(slug)}`),

  // Customer Auth
  registerCustomer: (data) => http.post("/auth/register", data),
  verifyRegistrationOtp: (email, otp) => http.post("/auth/register/verify", { email, otp }),
  loginCustomer: (data) => http.post("/auth/login", data),
  requestPasswordReset: (email) => http.post("/auth/forgot-password", { email }),
  verifyPasswordResetOtp: (email, otp) => http.post("/auth/forgot-password/verify", { email, otp }),
  resetPassword: (data) => http.post("/auth/reset-password", data),
  getGoogleAuthConfig: () => http.get("/auth/google/config"),
  loginWithGoogle: (credential) => http.post("/auth/google", { credential }),
  logoutCustomer: () => http.post("/auth/logout"),
  getCustomerMe: () => http.get("/auth/me"),

  // Customer Account
  updateProfile: (data) => http.patch("/account/profile", data),
  getMyOrders: (params) => http.get("/account/orders", { params: cleanParams(params) }),
  getMyOrderById: (id) => http.get(`/account/orders/${id}`),
  getAddresses: () => http.get("/account/addresses"),
  addAddress: (data) => http.post("/account/addresses", data),
  updateAddress: (id, data) => http.patch(`/account/addresses/${id}`, data),
  deleteAddress: (id) => http.delete(`/account/addresses/${id}`),
  getCustomerNotifications: (limit = 20) =>
    http.get("/account/notifications", { params: { limit } }),
  markCustomerNotificationRead: (id) => http.patch(`/account/notifications/${id}/read`),
  markAllCustomerNotificationsRead: () => http.patch("/account/notifications/read-all"),

  // Checkout & Confirmation
  createOrder: (data) => http.post("/orders", data),
  getOrderConfirmation: (orderNumber, token) =>
    http.get(`/orders/confirmation/${encodeURIComponent(orderNumber)}`, {
      params: token ? { token } : undefined,
    }),

  // Admin Auth
  loginAdmin: (data) => http.post("/admin/auth/login", data),
  logoutAdmin: () => http.post("/admin/auth/logout"),
  getAdminMe: () => http.get("/admin/auth/me"),

  // Admin Dashboard & Settings
  getAdminDashboard: () => http.get("/admin/dashboard"),
  getAdminNotifications: (limit = 25) =>
    http.get("/admin/notifications", { params: { limit } }),
  markAdminNotificationRead: (id) => http.patch(`/admin/notifications/${id}/read`),
  markAllAdminNotificationsRead: () => http.patch("/admin/notifications/read-all"),
  getAdminSettings: () => http.get("/admin/settings"),
  updateAdminSettings: (data) => http.patch("/admin/settings", data),

  // Admin Products
  getAdminProducts: (params) => http.get("/admin/products", { params: cleanParams(params) }),
  getAdminProductById: (id) => http.get(`/admin/products/${id}`),
  createAdminProduct: (data) => http.post("/admin/products", data),
  updateAdminProduct: (id, data) => http.patch(`/admin/products/${id}`, data),
  deleteOrArchiveAdminProduct: (id) => http.delete(`/admin/products/${id}`),
  attachProductImagesJson: (id, images) => http.post(`/admin/products/${id}/images`, { images }),
  uploadImagesToCloudinary: (formData) =>
    http.post("/admin/uploads/images", formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  uploadProductImagesFiles: (id, formData) =>
    http.post(`/admin/products/${id}/images`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    }),
  reorderProductImages: (id, imageIds) =>
    http.patch(`/admin/products/${id}/images/order`, { imageIds }),

  // Admin Categories
  getAdminCategories: (params) => http.get("/admin/categories", { params: cleanParams(params) }),
  createAdminCategory: (data) => http.post("/admin/categories", data),
  updateAdminCategory: (id, data) => http.patch(`/admin/categories/${id}`, data),
  deactivateAdminCategory: (id) => http.delete(`/admin/categories/${id}`),

  // Admin Orders
  getAdminOrders: (params) => http.get("/admin/orders", { params: cleanParams(params) }),
  getAdminOrderById: (id) => http.get(`/admin/orders/${id}`),
  updateAdminOrderStatus: (id, data) => http.patch(`/admin/orders/${id}/status`, data),
  updateAdminOrderPayment: (id, data) => http.patch(`/admin/orders/${id}/payment`, data),
  updateAdminOrderTracking: (id, data) => http.patch(`/admin/orders/${id}/tracking`, data),
  updateAdminOrderNotes: (id, data) => http.patch(`/admin/orders/${id}/notes`, data),
  cancelAdminOrder: (id, data) => http.post(`/admin/orders/${id}/cancel`, data),
  deleteAdminOrder: (id) => http.delete(`/admin/orders/${id}`),

  // Admin Inventory
  getAdminInventory: (params) => http.get("/admin/inventory", { params: cleanParams(params) }),
  adjustAdminInventory: (productId, data) =>
    http.post(`/admin/inventory/${productId}/adjust`, data),
  getAdminInventoryLogs: (params) =>
    http.get("/admin/inventory/logs", { params: cleanParams(params) }),

  // Admin Content
  getAdminContentPages: () => http.get("/admin/content"),
  upsertAdminContentPage: (slug, data) =>
    http.put(`/admin/content/${encodeURIComponent(slug)}`, data),
};
