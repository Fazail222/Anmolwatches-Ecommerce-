import mongoose from "mongoose";
import { InventoryLog } from "../models/InventoryLog.js";
import { Product } from "../models/Product.js";
import { badRequest, notFoundError } from "../utils/AppError.js";
import { buildPaginationMeta, parsePagination } from "../utils/pagination.js";
import { runInTransaction } from "../utils/transaction.js";
import { getOrCreateSettings } from "./settingsService.js";

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const listInventory = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 25, maxLimit: 100 });
  const settings = await getOrCreateSettings();
  const defaultThreshold = settings.lowStockThreshold ?? 5;

  const match = { isArchived: false };
  if (query.search) {
    const rx = new RegExp(escapeRegex(query.search), "i");
    match.$or = [{ name: rx }, { sku: rx }, { brand: rx }];
  }

  const pipeline = [
    { $match: match },
    {
      $addFields: {
        effectiveLowStockThreshold: { $ifNull: ["$lowStockThreshold", defaultThreshold] },
      },
    },
    {
      $addFields: {
        isLowStock: { $lte: ["$stock", "$effectiveLowStockThreshold"] },
      },
    },
    ...(query.lowStockOnly === "true" ? [{ $match: { isLowStock: true } }] : []),
    { $sort: { stock: 1, name: 1 } },
    {
      $facet: {
        items: [
          { $skip: skip },
          { $limit: limit },
          {
            $project: {
              name: 1,
              sku: 1,
              slug: 1,
              brand: 1,
              stock: 1,
              isPublished: 1,
              lowStockThreshold: 1,
              effectiveLowStockThreshold: 1,
              isLowStock: 1,
              updatedAt: 1,
            },
          },
        ],
        totalCount: [{ $count: "count" }],
      },
    },
  ];

  const [result] = await Product.aggregate(pipeline);
  const items = result?.items || [];
  const total = result?.totalCount?.[0]?.count || 0;

  return {
    items,
    defaultLowStockThreshold: defaultThreshold,
    meta: buildPaginationMeta({ page, limit, total }),
  };
};

export const adjustStock = async (productId, { delta, reason = "admin_adjustment", note }, adminId) => {
  return runInTransaction(async (session) => {
    const existing = await Product.findById(productId, null, session ? { session } : {});
    if (!existing) {
      throw notFoundError("Product not found", "PRODUCT_NOT_FOUND");
    }

    const filter = { _id: productId };
    if (delta < 0) {
      filter.stock = { $gte: Math.abs(delta) };
    }

    const updated = await Product.findOneAndUpdate(
      filter,
      { $inc: { stock: delta } },
      { returnDocument: "after", ...(session ? { session } : {}) }
    );

    if (!updated) {
      throw badRequest(
        `Insufficient stock. Current stock is ${existing.stock}; cannot subtract ${Math.abs(delta)}.`,
        "NEGATIVE_STOCK_NOT_ALLOWED"
      );
    }

    const [log] = await InventoryLog.create(
      [
        {
          productId: updated._id,
          delta,
          stockAfter: updated.stock,
          reason,
          note,
          actorAdminId: adminId,
        },
      ],
      session ? { session } : {}
    );

    return {
      product: {
        _id: updated._id,
        name: updated.name,
        sku: updated.sku,
        stock: updated.stock,
      },
      log,
    };
  });
};

export const listInventoryLogs = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 25, maxLimit: 100 });
  const filter = {};
  if (query.productId) filter.productId = new mongoose.Types.ObjectId(query.productId);
  if (query.reason) filter.reason = query.reason;

  const [logs, total] = await Promise.all([
    InventoryLog.find(filter)
      .populate("productId", "name sku slug")
      .populate("actorAdminId", "name email")
      .populate("orderId", "orderNumber")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    InventoryLog.countDocuments(filter),
  ]);

  return {
    logs,
    meta: buildPaginationMeta({ page, limit, total }),
  };
};
