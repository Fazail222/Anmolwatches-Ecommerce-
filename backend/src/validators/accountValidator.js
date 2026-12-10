import { z } from "zod";
import {
  objectIdParamSchema,
  optionalPakistanPhoneSchema,
  paginationQuerySchema,
  pakistanPhoneSchema,
} from "./commonValidator.js";

export const updateProfileSchema = {
  body: z
    .object({
      name: z.string().trim().min(2).max(100).optional(),
      phone: optionalPakistanPhoneSchema,
    })
    .refine((data) => data.name !== undefined || data.phone !== undefined, {
      message: "At least one field (name or phone) must be provided",
    }),
};

export const addressBodySchema = z.object({
  label: z.string().trim().min(1).max(40).optional().default("Home"),
  fullName: z.string().trim().min(2).max(100),
  phone: pakistanPhoneSchema,
  city: z.string().trim().min(2).max(80),
  address: z.string().trim().min(5).max(300),
  landmark: z.string().trim().max(150).optional().default(""),
  isDefault: z.boolean().optional().default(false),
});

export const createAddressSchema = {
  body: addressBodySchema,
};

export const updateAddressSchema = {
  params: objectIdParamSchema,
  body: addressBodySchema.partial().refine((obj) => Object.keys(obj).length > 0, {
    message: "At least one address field must be provided",
  }),
};

export const addressParamSchema = {
  params: objectIdParamSchema,
};

export const customerOrdersQuerySchema = {
  query: paginationQuerySchema,
};

export const customerOrderParamSchema = {
  params: objectIdParamSchema,
};
