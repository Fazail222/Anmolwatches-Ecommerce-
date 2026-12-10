import { z } from "zod";
import { ORDER_STATUSES, PAYMENT_METHODS, PAYMENT_STATUSES } from "../models/Order.js";
import {
  objectIdParamSchema,
  objectIdSchema,
  paginationQuerySchema,
  pakistanPhoneSchema,
} from "./commonValidator.js";

export const createOrderSchema = {
  body: z.object({
    idempotencyKey: z
      .string()
      .trim()
      .min(8, "Idempotency key must be at least 8 characters")
      .max(128),
    items: z
      .array(
        z.object({
          productId: objectIdSchema,
          quantity: z.coerce
            .number()
            .int("Quantity must be an integer")
            .min(1, "Quantity must be at least 1")
            .max(10, "Maximum 10 units per item allowed"),
        })
      )
      .min(1, "Order must include at least one item")
      .max(50),
    customer: z.object({
      fullName: z.string().trim().min(2, "Full name is required").max(100),
      phone: pakistanPhoneSchema,
      email: z.string().trim().toLowerCase().email().max(160).optional().or(z.literal("")),
      city: z.string().trim().min(2, "City is required").max(80),
      address: z.string().trim().min(5, "Complete address is required").max(350),
      landmark: z.string().trim().max(150).optional().default(""),
      notes: z.string().trim().max(500).optional().default(""),
    }),
    paymentMethod: z.enum(PAYMENT_METHODS),
  }),
};

export const orderConfirmationSchema = {
  params: z.object({
    orderNumber: z.string().trim().min(4).max(40),
  }),
  query: z.object({
    token: z.string().trim().min(16).max(128).optional(),
  }),
};

export const adminOrdersQuerySchema = {
  query: paginationQuerySchema.extend({
    search: z.string().trim().max(80).optional(),
    orderStatus: z.enum(ORDER_STATUSES).optional(),
    paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
    paymentMethod: z.enum(PAYMENT_METHODS).optional(),
  }),
};

export const updateOrderStatusSchema = {
  params: objectIdParamSchema,
  body: z.object({
    orderStatus: z.enum(ORDER_STATUSES),
    note: z.string().trim().max(500).optional().default(""),
  }),
};

export const updateOrderPaymentSchema = {
  params: objectIdParamSchema,
  body: z.object({
    paymentStatus: z.enum(PAYMENT_STATUSES),
    note: z.string().trim().max(500).optional().default(""),
  }),
};

export const updateOrderTrackingSchema = {
  params: objectIdParamSchema,
  body: z.object({
    carrier: z.string().trim().max(80).optional().default(""),
    trackingNumber: z.string().trim().max(120).optional().default(""),
    url: z.string().trim().url("Tracking URL must be valid").max(500).optional().or(z.literal("")),
  }),
};

export const updateOrderNotesSchema = {
  params: objectIdParamSchema,
  body: z.object({
    adminNote: z.string().trim().max(1000),
  }),
};

export const cancelOrderSchema = {
  params: objectIdParamSchema,
  body: z
    .object({
      note: z.string().trim().max(500).optional().default("Order cancelled by admin"),
    })
    .optional()
    .default({ note: "Order cancelled by admin" }),
};
