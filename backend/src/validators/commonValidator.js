import { z } from "zod";
import { normalizePakistanPhone } from "../utils/phone.js";

export const objectIdSchema = z
  .string()
  .trim()
  .regex(/^[0-9a-fA-F]{24}$/, "Invalid identifier format");

export const objectIdParamSchema = z.object({
  id: objectIdSchema,
});

export const pakistanPhoneSchema = z
  .string()
  .trim()
  .transform((val, ctx) => {
    const normalized = normalizePakistanPhone(val);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please enter a valid Pakistan phone number (e.g. 03001234567 or +923001234567)",
      });
      return z.NEVER;
    }
    return normalized;
  });

export const optionalPakistanPhoneSchema = z
  .string()
  .trim()
  .optional()
  .transform((val, ctx) => {
    if (!val) return "";
    const normalized = normalizePakistanPhone(val);
    if (!normalized) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Please enter a valid Pakistan phone number",
      });
      return z.NEVER;
    }
    return normalized;
  });

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
});
