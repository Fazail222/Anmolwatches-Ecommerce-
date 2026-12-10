import mongoose from "mongoose";
import { Category } from "../models/Category.js";
import { InventoryLog } from "../models/InventoryLog.js";
import { Order } from "../models/Order.js";
import { Product } from "../models/Product.js";
import { badRequest, conflict, notFoundError } from "../utils/AppError.js";
import { buildPaginationMeta, parsePagination } from "../utils/pagination.js";
import { slugify } from "../utils/slugify.js";
import { runInTransaction } from "../utils/transaction.js";
import { deleteCloudImage, uploadImageBuffer } from "./uploadService.js";

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const PUBLIC_PRODUCT_PROJECT = {
  __v: 0,
  isArchived: 0,
  lowStockThreshold: 0,
};

export const listPublicProducts = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 12, maxLimit: 60 });

  const activeCategories = await Category.find({ isActive: true })
    .select("_id slug name")
    .lean();
  const activeCategoryIds = activeCategories.map((c) => c._id);

  if (activeCategoryIds.length === 0) {
    return { products: [], meta: buildPaginationMeta({ page, limit, total: 0 }) };
  }

  const match = {
    isPublished: true,
    isArchived: false,
    categoryId: { $in: activeCategoryIds },
  };

  if (query.category) {
    const targetCategory = activeCategories.find(
      (c) => c.slug === query.category.toLowerCase() || String(c._id) === query.category
    );
    if (!targetCategory) {
      return { products: [], meta: buildPaginationMeta({ page, limit, total: 0 }) };
    }
    match.categoryId = targetCategory._id;
  }

  if (query.brand) {
    match.brand = new RegExp(`^${escapeRegex(query.brand)}$`, "i");
  }

  if (query.featured === "true") match.isFeatured = true;
  if (query.featured === "false") match.isFeatured = false;
  if (query.inStock === "true") match.stock = { $gt: 0 };

  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), "i");
    match.$or = [{ name: rx }, { brand: rx }, { sku: rx }, { description: rx }];
  }

  const priceMatch = {};
  if (query.minPrice !== undefined) priceMatch.$gte = query.minPrice;
  if (query.maxPrice !== undefined) priceMatch.$lte = query.maxPrice;

  const sortMap = {
    newest: { createdAt: -1, _id: -1 },
    price_asc: { effectivePrice: 1, createdAt: -1 },
    price_desc: { effectivePrice: -1, createdAt: -1 },
    bestselling: { salesCount: -1, createdAt: -1 },
  };
  const sortStage = sortMap[query.sort] || sortMap.newest;

  const pipeline = [
    { $match: match },
    {
      $addFields: {
        effectivePrice: { $ifNull: ["$salePrice", "$price"] },
      },
    },
    ...(Object.keys(priceMatch).length > 0 ? [{ $match: { effectivePrice: priceMatch } }] : []),
    { $sort: sortStage },
    {
      $facet: {
        items: [
          { $skip: skip },
          { $limit: limit },
          {
            $lookup: {
              from: "categories",
              localField: "categoryId",
              foreignField: "_id",
              as: "category",
            },
          },
          { $unwind: { path: "$category", preserveNullAndEmptyArrays: true } },
          {
            $addFields: {
              category: {
                _id: "$category._id",
                name: "$category.name",
                slug: "$category.slug",
              },
            },
          },
          { $project: { ...PUBLIC_PRODUCT_PROJECT, effectivePrice: 0 } },
        ],
        totalCount: [{ $count: "count" }],
      },
    },
  ];

  const [result] = await Product.aggregate(pipeline);
  const products = result?.items || [];
  const total = result?.totalCount?.[0]?.count || 0;

  return {
    products,
    meta: buildPaginationMeta({ page, limit, total }),
  };
};

export const getPublicProductBySlug = async (slug) => {
  const product = await Product.findOne({
    slug: slug.toLowerCase(),
    isPublished: true,
    isArchived: false,
  })
    .select("-__v -isArchived -lowStockThreshold")
    .populate({
      path: "categoryId",
      select: "name slug isActive",
    })
    .lean();

  if (!product || !product.categoryId || !product.categoryId.isActive) {
    throw notFoundError("Product not found", "PRODUCT_NOT_FOUND");
  }

  const { categoryId, ...rest } = product;
  return {
    ...rest,
    categoryId: categoryId._id,
    category: {
      _id: categoryId._id,
      name: categoryId.name,
      slug: categoryId.slug,
    },
  };
};

export const listAdminProducts = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = {};

  if (query.categoryId) filter.categoryId = new mongoose.Types.ObjectId(query.categoryId);
  if (query.brand) filter.brand = new RegExp(`^${escapeRegex(query.brand)}$`, "i");
  if (query.isPublished === "true") filter.isPublished = true;
  if (query.isPublished === "false") filter.isPublished = false;
  if (query.isArchived === "true") filter.isArchived = true;
  if (query.isArchived === "false") filter.isArchived = false;

  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), "i");
    filter.$or = [{ name: rx }, { sku: rx }, { brand: rx }];
  }

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    stock_asc: { stock: 1 },
  };
  const sort = sortMap[query.sort] || sortMap.newest;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .populate("categoryId", "name slug isActive")
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  return {
    products,
    meta: buildPaginationMeta({ page, limit, total }),
  };
};

export const getAdminProductById = async (id) => {
  const product = await Product.findById(id).populate("categoryId", "name slug isActive").lean();
  if (!product) {
    throw notFoundError("Product not found", "PRODUCT_NOT_FOUND");
  }
  return product;
};

export const createProduct = async (payload, adminId) => {
  const category = await Category.findById(payload.categoryId).lean();
  if (!category) {
    throw badRequest("Selected category does not exist", "CATEGORY_NOT_FOUND");
  }

  const resolvedSlug = payload.slug || slugify(payload.name);
  if (!resolvedSlug) {
    throw badRequest("Could not generate a valid slug from product name", "INVALID_SLUG");
  }

  const normalizedSku = payload.sku.toUpperCase().trim();
  const [slugExists, skuExists] = await Promise.all([
    Product.findOne({ slug: resolvedSlug }).lean(),
    Product.findOne({ sku: normalizedSku }).lean(),
  ]);

  if (slugExists) {
    throw conflict("A product with this slug already exists", "DUPLICATE_SLUG");
  }
  if (skuExists) {
    throw conflict("A product with this SKU already exists", "DUPLICATE_SKU");
  }

  const orderedImages = (payload.images || []).map((img, idx) => ({
    ...img,
    sortOrder: img.sortOrder ?? idx,
  }));

  return runInTransaction(async (session) => {
    const [created] = await Product.create(
      [
        {
          ...payload,
          slug: resolvedSlug,
          sku: normalizedSku,
          images: orderedImages,
        },
      ],
      session ? { session } : {}
    );

    if (created.stock > 0) {
      await InventoryLog.create(
        [
          {
            productId: created._id,
            delta: created.stock,
            stockAfter: created.stock,
            reason: "initial_stock",
            note: "Initial stock on product creation",
            actorAdminId: adminId || null,
          },
        ],
        session ? { session } : {}
      );
    }

    return created;
  });
};

export const updateProduct = async (id, payload) => {
  const product = await Product.findById(id);
  if (!product) {
    throw notFoundError("Product not found", "PRODUCT_NOT_FOUND");
  }

  if (payload.categoryId) {
    const category = await Category.findById(payload.categoryId).lean();
    if (!category) {
      throw badRequest("Selected category does not exist", "CATEGORY_NOT_FOUND");
    }
  }

  if (payload.slug && payload.slug !== product.slug) {
    const dupSlug = await Product.findOne({ slug: payload.slug, _id: { $ne: id } }).lean();
    if (dupSlug) {
      throw conflict("A product with this slug already exists", "DUPLICATE_SLUG");
    }
  }

  if (payload.sku) {
    const normalizedSku = payload.sku.toUpperCase().trim();
    if (normalizedSku !== product.sku) {
      const dupSku = await Product.findOne({ sku: normalizedSku, _id: { $ne: id } }).lean();
      if (dupSku) {
        throw conflict("A product with this SKU already exists", "DUPLICATE_SKU");
      }
    }
    payload.sku = normalizedSku;
  }

  const nextPrice = payload.price !== undefined ? payload.price : product.price;
  const nextSalePrice = payload.salePrice !== undefined ? payload.salePrice : product.salePrice;
  if (nextSalePrice !== null && nextSalePrice >= nextPrice) {
    throw badRequest("salePrice must be strictly lower than regular price", "INVALID_SALE_PRICE");
  }

  const nextImages = payload.images !== undefined ? payload.images : product.images;
  const nextIsPublished = payload.isPublished !== undefined ? payload.isPublished : product.isPublished;
  const nextIsArchived = payload.isArchived !== undefined ? payload.isArchived : product.isArchived;

  if (nextIsPublished && !nextIsArchived && (!nextImages || nextImages.length === 0)) {
    throw badRequest("Published products must have at least one image", "IMAGE_REQUIRED");
  }

  if (payload.specifications) {
    product.specifications = {
      ...(product.specifications?.toObject ? product.specifications.toObject() : product.specifications),
      ...payload.specifications,
    };
    delete payload.specifications;
  }

  if (payload.seo) {
    product.seo = {
      ...(product.seo?.toObject ? product.seo.toObject() : product.seo),
      ...payload.seo,
    };
    delete payload.seo;
  }

  Object.assign(product, payload);
  if (product.isArchived) {
    product.isPublished = false;
  }

  await product.save();
  return product;
};

export const deleteOrArchiveProduct = async (id) => {
  const product = await Product.findById(id);
  if (!product) {
    throw notFoundError("Product not found", "PRODUCT_NOT_FOUND");
  }

  const hasOrderHistory = await Order.exists({ "items.productId": product._id });
  if (hasOrderHistory) {
    product.isArchived = true;
    product.isPublished = false;
    await product.save();
    return { action: "archived", product };
  }

  const publicIds = (product.images || []).map((img) => img.publicId).filter(Boolean);
  await product.deleteOne();
  await Promise.all(publicIds.map((pid) => deleteCloudImage(pid)));

  return { action: "deleted", productId: id };
};

export const attachProductImages = async (id, { files = [], imagesJson = [] } = {}) => {
  const product = await Product.findById(id);
  if (!product) {
    throw notFoundError("Product not found", "PRODUCT_NOT_FOUND");
  }

  if (files.length === 0 && imagesJson.length === 0) {
    throw badRequest("Provide image files or image metadata to attach", "NO_IMAGES_PROVIDED");
  }

  const startOrder = product.images.length;
  const newImages = [];

  if (files.length > 0) {
    const uploaded = await Promise.all(
      files.map((file) => uploadImageBuffer(file.buffer, { folder: "anmol-watches/products" }))
    );
    uploaded.forEach((img, idx) => {
      newImages.push({
        url: img.url,
        publicId: img.publicId,
        alt: product.name,
        sortOrder: startOrder + idx,
      });
    });
  } else {
    imagesJson.forEach((img, idx) => {
      newImages.push({
        url: img.url,
        publicId: img.publicId || "",
        alt: img.alt || product.name,
        sortOrder: img.sortOrder ?? startOrder + idx,
      });
    });
  }

  product.images.push(...newImages);
  await product.save();
  return product.images;
};

export const reorderProductImages = async (id, imageIds) => {
  const product = await Product.findById(id);
  if (!product) {
    throw notFoundError("Product not found", "PRODUCT_NOT_FOUND");
  }

  if (imageIds.length !== product.images.length) {
    throw badRequest("imageIds must include every image belonging to the product", "INVALID_IMAGE_ORDER");
  }

  const imageMap = new Map(product.images.map((img) => [String(img._id), img]));
  const seen = new Set();
  const reordered = [];

  for (let i = 0; i < imageIds.length; i += 1) {
    const imgId = String(imageIds[i]);
    if (seen.has(imgId) || !imageMap.has(imgId)) {
      throw badRequest("Invalid or duplicate image ID in reorder list", "INVALID_IMAGE_ORDER");
    }
    seen.add(imgId);
    const img = imageMap.get(imgId);
    img.sortOrder = i;
    reordered.push(img);
  }

  product.images = reordered;
  await product.save();
  return product.images;
};
