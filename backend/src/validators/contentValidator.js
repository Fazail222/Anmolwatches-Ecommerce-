import { z } from "zod";

export const contentSlugParamSchema = {
  params: z.object({
    slug: z.string().trim().toLowerCase().min(1).max(120),
  }),
};

export const upsertContentPageSchema = {
  params: z.object({
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers, and hyphens")
      .max(120),
  }),
  body: z.object({
    title: z.string().trim().min(2).max(160),
    content: z.string().min(1).max(50000),
    isPublished: z.boolean().optional().default(true),
  }),
};
