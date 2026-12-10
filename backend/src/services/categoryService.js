import { Category } from "../models/Category.js";
import { badRequest, conflict, notFoundError } from "../utils/AppError.js";
import { buildPaginationMeta, parsePagination } from "../utils/pagination.js";
import { slugify } from "../utils/slugify.js";

export const listPublicCategories = async () => {
  return Category.find({ isActive: true })
    .select("name slug description image sortOrder")
    .sort({ sortOrder: 1, name: 1 })
    .lean();
};

export const listAdminCategories = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 25, maxLimit: 100 });
  const filter = {};
  if (query.isActive === "true") filter.isActive = true;
  if (query.isActive === "false") filter.isActive = false;

  const [categories, total] = await Promise.all([
    Category.find(filter).sort({ sortOrder: 1, name: 1 }).skip(skip).limit(limit).lean(),
    Category.countDocuments(filter),
  ]);

  return {
    categories,
    meta: buildPaginationMeta({ page, limit, total }),
  };
};

export const createCategory = async (payload) => {
  const resolvedSlug = payload.slug || slugify(payload.name);
  if (!resolvedSlug) {
    throw badRequest("Could not generate a valid slug from category name", "INVALID_SLUG");
  }

  const existing = await Category.findOne({ slug: resolvedSlug }).lean();
  if (existing) {
    throw conflict("A category with this slug already exists", "DUPLICATE_SLUG");
  }

  return Category.create({
    ...payload,
    slug: resolvedSlug,
  });
};

export const updateCategory = async (id, payload) => {
  const category = await Category.findById(id);
  if (!category) {
    throw notFoundError("Category not found", "CATEGORY_NOT_FOUND");
  }

  if (payload.slug && payload.slug !== category.slug) {
    const existing = await Category.findOne({ slug: payload.slug, _id: { $ne: id } }).lean();
    if (existing) {
      throw conflict("A category with this slug already exists", "DUPLICATE_SLUG");
    }
  }

  Object.assign(category, payload);
  await category.save();
  return category;
};

export const deactivateCategory = async (id) => {
  const category = await Category.findByIdAndUpdate(
    id,
    { $set: { isActive: false } },
    { returnDocument: "after" }
  );
  if (!category) {
    throw notFoundError("Category not found", "CATEGORY_NOT_FOUND");
  }
  return category;
};
