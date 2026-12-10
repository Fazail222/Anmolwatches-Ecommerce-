import { z } from "zod";
import { PAYMENT_METHODS } from "../models/Order.js";
import { optionalPakistanPhoneSchema } from "./commonValidator.js";

export const updateSettingsSchema = {
  body: z
    .object({
      storeName: z.string().trim().min(2).max(120).optional(),
      contactPhone: optionalPakistanPhoneSchema,
      whatsappNumber: optionalPakistanPhoneSchema,
      contactEmail: z.string().trim().toLowerCase().email().max(160).optional(),
      shippingFee: z.coerce.number().min(0).optional(),
      freeShippingThreshold: z.coerce.number().min(0).nullable().optional(),
      lowStockThreshold: z.coerce.number().int().min(0).optional(),
      paymentMethodsEnabled: z
        .array(z.enum(PAYMENT_METHODS))
        .min(1, "At least one payment method must be enabled")
        .optional(),
      manualPaymentInstructions: z.string().trim().max(2000).optional(),
      returnPolicySummary: z.string().trim().max(1000).optional(),
      shippingPolicySummary: z.string().trim().max(1000).optional(),
      warrantySummary: z.string().trim().max(1000).optional(),
    })
    .refine((obj) => Object.keys(obj).length > 0, {
      message: "At least one settings field must be provided",
    }),
};
