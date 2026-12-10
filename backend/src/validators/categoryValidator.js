import { z } from "zod";
import { objectIdParamSchema, paginationQuerySchema } from "./commonValidator.js";

const imageSchema = z
  .object({
    url: z.string().trim().url("Valid image URL is required"),
    publicId: z.string().trim().max(300).optional().default(""),
  })
  .nullable()
  .optional();

export const createCategorySchema = {
  body: z.object({
    name: z.string().trim().min(2).max(80),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers, and hyphens")
      .max(100)
      .optional(),
    description: z.string().trim().max(500).optional().default(""),
    image: imageSchema,
    isActive: z.boolean().optional().default(true),
    sortOrder: z.coerce.number().int().min(0).max(10000).optional().default(0),
  }),
};

export const updateCategorySchema = {
  params: objectIdParamSchema,
  body: z
    .object({
      name: z.string().trim().min(2).max(80).optional(),
      slug: z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers, and hyphens")
        .max(100)
        .optional(),
      description: z.string().trim().max(500).optional(),
      image: imageSchema,
      isActive: z.boolean().optional(),
      sortOrder: z.coerce.number().int().min(0).max(10000).optional(),
    })
    .refine((obj) => Object.keys(obj).length > 0, {
      message: "At least one field must be provided to update",
    }),
};

export const adminCategoryQuerySchema = {
  query: paginationQuerySchema.extend({
    isActive: z.enum(["true", "false"]).optional(),
  }),
};
