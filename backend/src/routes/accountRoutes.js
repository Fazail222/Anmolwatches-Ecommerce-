import express from "express";
import * as accountController from "../controllers/accountController.js";
import * as notificationController from "../controllers/notificationController.js";
import { requireCustomerAuth } from "../middleware/authMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import {
  addressParamSchema,
  createAddressSchema,
  customerOrderParamSchema,
  customerOrdersQuerySchema,
  updateAddressSchema,
  updateProfileSchema,
} from "../validators/accountValidator.js";
import { objectIdParamSchema } from "../validators/commonValidator.js";

const router = express.Router();

router.use(requireCustomerAuth);

router.patch("/profile", validate(updateProfileSchema), accountController.updateProfile);
router.get("/orders", validate(customerOrdersQuerySchema), accountController.listOrders);
router.get("/orders/:id", validate(customerOrderParamSchema), accountController.getOrder);

router.get("/notifications", notificationController.listCustomerNotifications);
router.patch("/notifications/read-all", notificationController.markAllCustomerNotificationsRead);
router.patch(
  "/notifications/:id/read",
  validate({ params: objectIdParamSchema }),
  notificationController.markCustomerNotificationRead
);

router.get("/addresses", accountController.listAddresses);
router.post("/addresses", validate(createAddressSchema), accountController.addAddress);
router.patch("/addresses/:id", validate(updateAddressSchema), accountController.updateAddress);
router.delete("/addresses/:id", validate(addressParamSchema), accountController.deleteAddress);

export default router;
