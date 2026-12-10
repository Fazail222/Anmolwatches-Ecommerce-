import { Customer } from "../models/Customer.js";
import { Order } from "../models/Order.js";
import { Product } from "../models/Product.js";
import { getOrCreateSettings } from "./settingsService.js";

export const getDashboardMetrics = async () => {
  const settings = await getOrCreateSettings();
  const defaultThreshold = settings.lowStockThreshold ?? 5;

  const [
    orderStatusCounts,
    salesSummary,
    pendingVerificationCount,
    recentOrders,
    lowStockProducts,
    totalProducts,
    publishedProducts,
    totalCustomers,
  ] = await Promise.all([
    Order.aggregate([{ $group: { _id: "$orderStatus", count: { $sum: 1 } } }]),
    Order.aggregate([
      {
        $match: {
          paymentStatus: "paid",
          orderStatus: { $nin: ["cancelled", "returned"] },
        },
      },
      {
        $group: {
          _id: null,
          verifiedSalesTotal: { $sum: "$total" },
          paidOrderCount: { $sum: 1 },
        },
      },
    ]),
    Order.countDocuments({
      paymentStatus: "pending_verification",
      orderStatus: { $ne: "cancelled" },
    }),
    Order.find({})
      .select("orderNumber customer.fullName customer.phone total orderStatus paymentStatus paymentMethod createdAt")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
    Product.aggregate([
      { $match: { isArchived: false } },
      {
        $addFields: {
          effectiveThreshold: { $ifNull: ["$lowStockThreshold", defaultThreshold] },
        },
      },
      { $match: { $expr: { $lte: ["$stock", "$effectiveThreshold"] } } },
      { $sort: { stock: 1, name: 1 } },
      {
        $project: {
          name: 1,
          sku: 1,
          stock: 1,
          isPublished: 1,
          effectiveThreshold: 1,
        },
      },
    ]),
    Product.countDocuments({ isArchived: false }),
    Product.countDocuments({ isArchived: false, isPublished: true }),
    Customer.countDocuments({}),
  ]);

  const countsByStatus = {
    pending: 0,
    confirmed: 0,
    processing: 0,
    dispatched: 0,
    delivered: 0,
    cancelled: 0,
    returned: 0,
  };
  let totalOrders = 0;

  for (const row of orderStatusCounts) {
    if (row._id in countsByStatus) {
      countsByStatus[row._id] = row.count;
    }
    totalOrders += row.count;
  }

  return {
    orders: {
      total: totalOrders,
      byStatus: countsByStatus,
      pendingVerificationCount,
    },
    sales: {
      verifiedSalesTotal: salesSummary[0]?.verifiedSalesTotal || 0,
      paidOrderCount: salesSummary[0]?.paidOrderCount || 0,
      currency: settings.currency,
    },
    catalogue: {
      totalProducts,
      publishedProducts,
      lowStockCount: lowStockProducts.length,
    },
    customers: {
      totalCustomers,
    },
    lowStockProducts: lowStockProducts.slice(0, 10),
    recentOrders,
  };
};
