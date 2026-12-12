import { z } from "zod";
import { optionalPakistanPhoneSchema } from "./commonValidator.js";

export const registerSchema = {
  body: z.object({
    name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
    email: z.string().trim().toLowerCase().email("Valid email is required").max(160),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .max(128, "Password is too long"),
    phone: optionalPakistanPhoneSchema,
  }),
};

export const loginSchema = {
  body: z.object({
    email: z.string().trim().toLowerCase().email("Valid email is required").max(160),
    password: z.string().min(1, "Password is required").max(128),
  }),
};

export const googleLoginSchema = {
  body: z.object({
    credential: z
      .string()
      .trim()
      .min(20, "Google credential token is required")
      .max(4096),
  }),
};
