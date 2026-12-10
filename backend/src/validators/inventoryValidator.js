import { z } from "zod";
import { INVENTORY_REASONS } from "../models/InventoryLog.js";
import { objectIdSchema, paginationQuerySchema } from "./commonValidator.js";

export const adminInventoryQuerySchema = {
  query: paginationQuerySchema.extend({
    search: z.string().trim().max(120).optional(),
    lowStockOnly: z.enum(["true", "false"]).optional(),
  }),
};

export const adjustInventorySchema = {
  params: z.object({
    productId: objectIdSchema,
  }),
  body: z.object({
    delta: z.coerce
      .number()
      .int("Adjustment delta must be an integer")
      .refine((v) => v !== 0, "Adjustment delta cannot be 0"),
    reason: z
      .enum(["admin_adjustment", "initial_stock"])
      .optional()
      .default("admin_adjustment"),
    note: z
      .string()
      .trim()
      .min(3, "A reason/note of at least 3 characters is required for stock adjustment")
      .max(500),
  }),
};

export const inventoryLogsQuerySchema = {
  query: paginationQuerySchema.extend({
    productId: objectIdSchema.optional(),
    reason: z.enum(INVENTORY_REASONS).optional(),
  }),
};
