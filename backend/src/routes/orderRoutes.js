import express from "express";
import * as orderController from "../controllers/orderController.js";
import { optionalCustomerAuth, requireCustomerAuth } from "../middleware/authMiddleware.js";
import { checkoutRateLimiter } from "../middleware/rateLimitMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import { createOrderSchema, orderConfirmationSchema } from "../validators/orderValidator.js";

const router = express.Router();

router.post(
  "/",
  checkoutRateLimiter,
  requireCustomerAuth,
  validate(createOrderSchema),
  orderController.createOrder
);

router.get(
  "/confirmation/:orderNumber",
  optionalCustomerAuth,
  validate(orderConfirmationSchema),
  orderController.getOrderConfirmation
);

export default router;
