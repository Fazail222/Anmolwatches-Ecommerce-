import { z } from "zod";
import { objectIdParamSchema, objectIdSchema, paginationQuerySchema } from "./commonValidator.js";

const productImageInputSchema = z.object({
  url: z.string().trim().url("Valid image URL is required"),
  publicId: z.string().trim().max(300).optional().default(""),
  alt: z.string().trim().max(200).optional().default(""),
  sortOrder: z.coerce.number().int().min(0).optional().default(0),
});

const specificationsSchema = z
  .object({
    movement: z.string().trim().max(120).optional().default(""),
    strapMaterial: z.string().trim().max(120).optional().default(""),
    caseMaterial: z.string().trim().max(120).optional().default(""),
    dialColor: z.string().trim().max(80).optional().default(""),
    caseSize: z.string().trim().max(80).optional().default(""),
    waterResistance: z.string().trim().max(80).optional().default(""),
  })
  .optional();

const seoSchema = z
  .object({
    title: z.string().trim().max(160).optional().default(""),
    description: z.string().trim().max(320).optional().default(""),
  })
  .optional();

export const publicProductsQuerySchema = {
  query: paginationQuerySchema
    .extend({
      search: z.string().trim().max(120).optional(),
      category: z.string().trim().max(100).optional(),
      brand: z.string().trim().max(80).optional(),
      minPrice: z.coerce.number().min(0).optional(),
      maxPrice: z.coerce.number().min(0).optional(),
      featured: z.enum(["true", "false"]).optional(),
      inStock: z.enum(["true", "false"]).optional(),
      sort: z.enum(["newest", "price_asc", "price_desc", "bestselling"]).optional().default("newest"),
    })
    .refine(
      (q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice,
      { message: "minPrice cannot be greater than maxPrice", path: ["minPrice"] }
    ),
};

export const productSlugParamSchema = {
  params: z.object({
    slug: z.string().trim().toLowerCase().min(1).max(200),
  }),
};

export const adminProductsQuerySchema = {
  query: paginationQuerySchema.extend({
    search: z.string().trim().max(120).optional(),
    categoryId: objectIdSchema.optional(),
    brand: z.string().trim().max(80).optional(),
    isPublished: z.enum(["true", "false"]).optional(),
    isArchived: z.enum(["true", "false"]).optional(),
    sort: z.enum(["newest", "price_asc", "price_desc", "stock_asc"]).optional().default("newest"),
  }),
};

export const createProductSchema = {
  body: z
    .object({
      name: z.string().trim().min(2).max(160),
      slug: z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers, and hyphens")
        .max(200)
        .optional(),
      sku: z.string().trim().min(2).max(60),
      description: z.string().trim().min(10).max(5000),
      categoryId: objectIdSchema,
      brand: z.string().trim().max(80).optional().default(""),
      images: z.array(productImageInputSchema).max(12).optional().default([]),
      price: z.coerce.number().min(0),
      salePrice: z.coerce.number().min(0).nullable().optional().default(null),
      stock: z.coerce.number().int().min(0).optional().default(0),
      specifications: specificationsSchema,
      warranty: z.string().trim().max(300).optional().default(""),
      isFeatured: z.boolean().optional().default(false),
      isPublished: z.boolean().optional().default(false),
      seo: seoSchema,
      lowStockThreshold: z.coerce.number().int().min(0).nullable().optional().default(null),
    })
    .refine((data) => data.salePrice === null || data.salePrice < data.price, {
      message: "salePrice must be strictly lower than price",
      path: ["salePrice"],
    })
    .refine((data) => !data.isPublished || data.images.length > 0, {
      message: "Published products must have at least one image",
      path: ["images"],
    }),
};

export const updateProductSchema = {
  params: objectIdParamSchema,
  body: z
    .object({
      name: z.string().trim().min(2).max(160).optional(),
      slug: z
        .string()
        .trim()
        .toLowerCase()
        .regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers, and hyphens")
        .max(200)
        .optional(),
      sku: z.string().trim().min(2).max(60).optional(),
      description: z.string().trim().min(10).max(5000).optional(),
      categoryId: objectIdSchema.optional(),
      brand: z.string().trim().max(80).optional(),
      images: z.array(productImageInputSchema).max(12).optional(),
      price: z.coerce.number().min(0).optional(),
      salePrice: z.coerce.number().min(0).nullable().optional(),
      specifications: specificationsSchema,
      warranty: z.string().trim().max(300).optional(),
      isFeatured: z.boolean().optional(),
      isPublished: z.boolean().optional(),
      isArchived: z.boolean().optional(),
      seo: seoSchema,
      lowStockThreshold: z.coerce.number().int().min(0).nullable().optional(),
    })
    .refine((obj) => Object.keys(obj).length > 0, {
      message: "At least one field must be provided",
    }),
};

export const reorderImagesSchema = {
  params: objectIdParamSchema,
  body: z.object({
    imageIds: z.array(objectIdSchema).min(1, "Provide ordered image IDs"),
  }),
};

export const attachImagesJsonSchema = {
  params: objectIdParamSchema,
  body: z.object({
    images: z.array(productImageInputSchema).min(1).max(6),
  }),
};
