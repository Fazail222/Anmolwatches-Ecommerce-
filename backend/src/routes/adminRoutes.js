import express from "express";
import * as authController from "../controllers/authController.js";
import * as categoryController from "../controllers/categoryController.js";
import * as inventoryController from "../controllers/inventoryController.js";
import * as notificationController from "../controllers/notificationController.js";
import * as orderController from "../controllers/orderController.js";
import * as productController from "../controllers/productController.js";
import * as systemController from "../controllers/systemController.js";
import { requireAdminAuth } from "../middleware/authMiddleware.js";
import { authRateLimiter } from "../middleware/rateLimitMiddleware.js";
import { uploadProductImagesMiddleware } from "../middleware/uploadMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import { loginSchema } from "../validators/authValidator.js";
import {
  adminCategoryQuerySchema,
  createCategorySchema,
  updateCategorySchema,
} from "../validators/categoryValidator.js";
import { objectIdParamSchema } from "../validators/commonValidator.js";
import { upsertContentPageSchema } from "../validators/contentValidator.js";
import {
  adjustInventorySchema,
  adminInventoryQuerySchema,
  inventoryLogsQuerySchema,
} from "../validators/inventoryValidator.js";
import {
  adminOrdersQuerySchema,
  cancelOrderSchema,
  updateOrderNotesSchema,
  updateOrderPaymentSchema,
  updateOrderStatusSchema,
  updateOrderTrackingSchema,
} from "../validators/orderValidator.js";
import {
  adminProductsQuerySchema,
  createProductSchema,
  reorderImagesSchema,
  updateProductSchema,
} from "../validators/productValidator.js";
import { updateSettingsSchema } from "../validators/settingsValidator.js";

const router = express.Router();

const optionalMultipartImages = (req, res, next) => {
  if (req.is("multipart/form-data")) {
    return uploadProductImagesMiddleware(req, res, next);
  }
  return next();
};

// Admin Auth
router.post("/auth/login", authRateLimiter, validate(loginSchema), authController.adminLogin);
router.post("/auth/logout", authController.adminLogout);
router.get("/auth/me", requireAdminAuth, authController.adminMe);

// All routes below require authenticated active admin
router.use(requireAdminAuth);

// Dashboard & Notifications
router.get("/dashboard", systemController.getAdminDashboard);
router.get("/notifications", notificationController.listAdminNotifications);
router.patch("/notifications/read-all", notificationController.markAllAdminNotificationsRead);
router.patch(
  "/notifications/:id/read",
  validate({ params: objectIdParamSchema }),
  notificationController.markAdminNotificationRead
);

// Standalone image upload (PC -> Cloudinary before product creation)
router.post("/uploads/images", uploadProductImagesMiddleware, productController.uploadCloudinaryImages);

// Products
router.get("/products", validate(adminProductsQuerySchema), productController.listAdminProducts);
router.post("/products", validate(createProductSchema), productController.createProduct);
router.get(
  "/products/:id",
  validate({ params: objectIdParamSchema }),
  productController.getAdminProduct
);
router.patch("/products/:id", validate(updateProductSchema), productController.updateProduct);
router.delete(
  "/products/:id",
  validate({ params: objectIdParamSchema }),
  productController.deleteOrArchiveProduct
);
router.post(
  "/products/:id/images",
  validate({ params: objectIdParamSchema }),
  optionalMultipartImages,
  productController.attachProductImages
);
router.patch(
  "/products/:id/images/order",
  validate(reorderImagesSchema),
  productController.reorderProductImages
);

// Categories
router.get(
  "/categories",
  validate(adminCategoryQuerySchema),
  categoryController.listAdminCategories
);
router.post("/categories", validate(createCategorySchema), categoryController.createCategory);
router.patch("/categories/:id", validate(updateCategorySchema), categoryController.updateCategory);
router.delete(
  "/categories/:id",
  validate({ params: objectIdParamSchema }),
  categoryController.deactivateCategory
);

// Orders
router.get("/orders", validate(adminOrdersQuerySchema), orderController.listAdminOrders);
router.get("/orders/:id", validate({ params: objectIdParamSchema }), orderController.getAdminOrder);
router.patch(
  "/orders/:id/status",
  validate(updateOrderStatusSchema),
  orderController.updateOrderStatus
);
router.patch(
  "/orders/:id/payment",
  validate(updateOrderPaymentSchema),
  orderController.updateOrderPayment
);
router.patch(
  "/orders/:id/tracking",
  validate(updateOrderTrackingSchema),
  orderController.updateOrderTracking
);
router.patch(
  "/orders/:id/notes",
  validate(updateOrderNotesSchema),
  orderController.updateOrderNotes
);
router.post("/orders/:id/cancel", validate(cancelOrderSchema), orderController.cancelOrder);
router.delete(
  "/orders/:id",
  validate({ params: objectIdParamSchema }),
  orderController.deleteOrder
);

// Inventory
router.get("/inventory", validate(adminInventoryQuerySchema), inventoryController.listInventory);
router.get(
  "/inventory/logs",
  validate(inventoryLogsQuerySchema),
  inventoryController.listInventoryLogs
);
router.post(
  "/inventory/:productId/adjust",
  validate(adjustInventorySchema),
  inventoryController.adjustStock
);

// Settings
router.get("/settings", systemController.getAdminSettings);
router.patch("/settings", validate(updateSettingsSchema), systemController.updateAdminSettings);

// Content pages (optional V1-lite)
router.get("/content", systemController.listAdminContentPages);
router.put("/content/:slug", validate(upsertContentPageSchema), systemController.upsertAdminContentPage);

export default router;
