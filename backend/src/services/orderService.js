import crypto from "node:crypto";
import { Category } from "../models/Category.js";
import { InventoryLog } from "../models/InventoryLog.js";
import { Order } from "../models/Order.js";
import { Product } from "../models/Product.js";
import { badRequest, conflict, forbidden, notFoundError } from "../utils/AppError.js";
import { generateConfirmationToken, generateOrderNumber } from "../utils/orderNumber.js";
import { buildPaginationMeta, parsePagination } from "../utils/pagination.js";
import { normalizePakistanPhone } from "../utils/phone.js";
import { runInTransaction } from "../utils/transaction.js";
import { getOrCreateSettings } from "./settingsService.js";

export const ALLOWED_STATUS_TRANSITIONS = {
  pending: ["confirmed", "cancelled"],
  confirmed: ["processing", "cancelled"],
  processing: ["dispatched", "cancelled"],
  dispatched: ["delivered", "returned"],
  delivered: ["returned"],
  cancelled: [],
  returned: [],
};

const MAX_QUANTITY_PER_ITEM = 10;

const mergeOrderItems = (items) => {
  const merged = new Map();
  for (const item of items) {
    const key = String(item.productId);
    const prev = merged.get(key) || 0;
    const nextQty = prev + item.quantity;
    if (nextQty > MAX_QUANTITY_PER_ITEM) {
      throw badRequest(
        `Maximum ${MAX_QUANTITY_PER_ITEM} units allowed per product`,
        "MAX_QUANTITY_EXCEEDED"
      );
    }
    merged.set(key, nextQty);
  }
  return Array.from(merged.entries())
    .map(([productId, quantity]) => ({ productId, quantity }))
    .sort((a, b) => a.productId.localeCompare(b.productId));
};

const formatCreatedOrder = (order) => ({
  _id: order._id,
  orderNumber: order.orderNumber,
  confirmationToken: order.confirmationToken,
  orderStatus: order.orderStatus,
  paymentMethod: order.paymentMethod,
  paymentStatus: order.paymentStatus,
  items: order.items,
  subtotal: order.subtotal,
  shippingFee: order.shippingFee,
  total: order.total,
  customer: order.customer,
  createdAt: order.createdAt,
});

export const createOrder = async (customerDoc, payload) => {
  const { idempotencyKey, items: rawItems, customer: shippingCustomer, paymentMethod } = payload;

  const existing = await Order.findOne({
    customerId: customerDoc._id,
    idempotencyKey,
  })
    .select("+confirmationToken")
    .lean();

  if (existing) {
    return { order: formatCreatedOrder(existing), idempotentReplay: true };
  }

  const normalizedItems = mergeOrderItems(rawItems);

  try {
    const createdOrder = await runInTransaction(async (session) => {
      const replayInsideTxn = await Order.findOne(
        { customerId: customerDoc._id, idempotencyKey },
        null,
        session ? { session } : {}
      ).select("+confirmationToken");

      if (replayInsideTxn) {
        return { order: formatCreatedOrder(replayInsideTxn), idempotentReplay: true };
      }

      const settings = await getOrCreateSettings(session);
      if (!settings.paymentMethodsEnabled.includes(paymentMethod)) {
        throw badRequest(
          `Payment method '${paymentMethod}' is currently not enabled`,
          "PAYMENT_METHOD_DISABLED"
        );
      }

      const productIds = normalizedItems.map((i) => i.productId);
      const products = await Product.find(
        { _id: { $in: productIds } },
        null,
        session ? { session } : {}
      ).lean();

      const productMap = new Map(products.map((p) => [String(p._id), p]));
      const categoryIds = [...new Set(products.map((p) => String(p.categoryId)))];
      const activeCategories = await Category.find(
        { _id: { $in: categoryIds }, isActive: true },
        "_id",
        session ? { session } : {}
      ).lean();
      const activeCategorySet = new Set(activeCategories.map((c) => String(c._id)));

      for (const item of normalizedItems) {
        const prod = productMap.get(item.productId);
        if (!prod || !prod.isPublished || prod.isArchived || !activeCategorySet.has(String(prod.categoryId))) {
          throw badRequest(
            "One or more selected products are no longer available",
            "PRODUCT_UNAVAILABLE",
            [{ productId: item.productId, message: "Product unavailable" }]
          );
        }
      }

      const snapshotItems = [];
      const pendingLogs = [];

      for (const item of normalizedItems) {
        const updatedProduct = await Product.findOneAndUpdate(
          {
            _id: item.productId,
            isPublished: true,
            isArchived: false,
            stock: { $gte: item.quantity },
          },
          { $inc: { stock: -item.quantity } },
          { returnDocument: "after", ...(session ? { session } : {}) }
        );

        if (!updatedProduct) {
          throw conflict(
            "One or more items do not have sufficient stock",
            "OUT_OF_STOCK",
            [{ productId: item.productId, requestedQuantity: item.quantity }]
          );
        }

        const unitPrice =
          updatedProduct.salePrice !== null &&
          updatedProduct.salePrice !== undefined &&
          updatedProduct.salePrice < updatedProduct.price
            ? updatedProduct.salePrice
            : updatedProduct.price;

        const lineTotal = unitPrice * item.quantity;

        snapshotItems.push({
          productId: updatedProduct._id,
          sku: updatedProduct.sku,
          name: updatedProduct.name,
          slug: updatedProduct.slug,
          imageUrl: updatedProduct.images?.[0]?.url || "",
          unitPrice,
          quantity: item.quantity,
          lineTotal,
        });

        pendingLogs.push({
          productId: updatedProduct._id,
          delta: -item.quantity,
          stockAfter: updatedProduct.stock,
          reason: "order_reserve",
          note: "Reserved on order placement",
        });
      }

      const subtotal = snapshotItems.reduce((sum, item) => sum + item.lineTotal, 0);
      const shippingFee =
        settings.freeShippingThreshold !== null &&
        settings.freeShippingThreshold !== undefined &&
        subtotal >= settings.freeShippingThreshold
          ? 0
          : settings.shippingFee;
      const total = subtotal + shippingFee;

      let orderNumber = generateOrderNumber("WS");
      for (let attempt = 0; attempt < 5; attempt += 1) {
        const exists = await Order.exists({ orderNumber }).session(session || null);
        if (!exists) break;
        orderNumber = generateOrderNumber("WS");
      }

      const confirmationToken = generateConfirmationToken();
      const paymentStatus = paymentMethod === "cod" ? "unpaid" : "pending_verification";

      const [order] = await Order.create(
        [
          {
            orderNumber,
            confirmationToken,
            customerId: customerDoc._id,
            idempotencyKey,
            customer: {
              fullName: shippingCustomer.fullName,
              phone: shippingCustomer.phone,
              email: shippingCustomer.email || customerDoc.email,
              city: shippingCustomer.city,
              address: shippingCustomer.address,
              landmark: shippingCustomer.landmark || "",
              notes: shippingCustomer.notes || "",
            },
            items: snapshotItems,
            subtotal,
            shippingFee,
            total,
            paymentMethod,
            paymentStatus,
            orderStatus: "pending",
            stockReserved: true,
            statusHistory: [
              {
                status: "pending",
                changedBy: customerDoc._id,
                changedByRole: "customer",
                note: "Order placed",
                at: new Date(),
              },
            ],
          },
        ],
        session ? { session } : {}
      );

      await InventoryLog.insertMany(
        pendingLogs.map((log) => ({ ...log, orderId: order._id })),
        session ? { session } : {}
      );

      return { order: formatCreatedOrder(order), idempotentReplay: false };
    });

    return createdOrder;
  } catch (error) {
    if (error.code === 11000 && error.keyPattern?.idempotencyKey) {
      const racedOrder = await Order.findOne({
        customerId: customerDoc._id,
        idempotencyKey,
      })
        .select("+confirmationToken")
        .lean();
      if (racedOrder) {
        return { order: formatCreatedOrder(racedOrder), idempotentReplay: true };
      }
    }
    throw error;
  }
};

const safeTokenEquals = (a, b) => {
  if (!a || !b || a.length !== b.length) return false;
  return crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
};

export const getOrderConfirmation = async (orderNumber, { token, customer } = {}) => {
  const order = await Order.findOne({ orderNumber: orderNumber.trim() })
    .select("+confirmationToken")
    .lean();

  if (!order) {
    throw notFoundError("Order confirmation not found", "ORDER_NOT_FOUND");
  }

  const isOwner = Boolean(customer && String(order.customerId) === String(customer._id));
  const hasValidToken = Boolean(token && safeTokenEquals(token, order.confirmationToken));

  if (!isOwner && !hasValidToken) {
    throw forbidden("A valid confirmation token or owning account is required", "FORBIDDEN");
  }

  return {
    orderNumber: order.orderNumber,
    orderStatus: order.orderStatus,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    items: order.items,
    subtotal: order.subtotal,
    shippingFee: order.shippingFee,
    total: order.total,
    customer: {
      fullName: order.customer.fullName,
      city: order.customer.city,
    },
    createdAt: order.createdAt,
  };
};

export const listAdminOrders = async (query = {}) => {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = {};

  if (query.orderStatus) filter.orderStatus = query.orderStatus;
  if (query.paymentStatus) filter.paymentStatus = query.paymentStatus;
  if (query.paymentMethod) filter.paymentMethod = query.paymentMethod;

  if (query.search) {
    const raw = query.search.trim();
    const escaped = raw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const rx = new RegExp(escaped, "i");
    const normalizedPhone = normalizePakistanPhone(raw);
    const orConditions = [
      { orderNumber: rx },
      { "customer.phone": rx },
      { "customer.fullName": rx },
    ];
    if (normalizedPhone) {
      orConditions.push({ "customer.phone": normalizedPhone });
    }
    filter.$or = orConditions;
  }

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .select("-confirmationToken")
      .populate("customerId", "name email phone")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments(filter),
  ]);

  return {
    orders,
    meta: buildPaginationMeta({ page, limit, total }),
  };
};

export const getAdminOrderById = async (orderId) => {
  const order = await Order.findById(orderId)
    .select("-confirmationToken")
    .populate("customerId", "name email phone")
    .lean();

  if (!order) {
    throw notFoundError("Order not found", "ORDER_NOT_FOUND");
  }
  return order;
};

export const cancelOrder = async (orderId, note = "Order cancelled by admin", adminId = null) => {
  return runInTransaction(async (session) => {
    const order = await Order.findById(orderId, null, session ? { session } : {});
    if (!order) {
      throw notFoundError("Order not found", "ORDER_NOT_FOUND");
    }

    if (order.orderStatus === "cancelled") {
      throw conflict("Order is already cancelled", "ORDER_ALREADY_CANCELLED");
    }

    if (!["pending", "confirmed", "processing"].includes(order.orderStatus)) {
      throw badRequest(
        `Orders in '${order.orderStatus}' status cannot be cancelled; use return workflow if applicable`,
        "CANNOT_CANCEL_ORDER"
      );
    }

    const updatedOrder = await Order.findOneAndUpdate(
      { _id: orderId, stockReserved: true, orderStatus: { $ne: "cancelled" } },
      {
        $set: {
          orderStatus: "cancelled",
          stockReserved: false,
        },
        $push: {
          statusHistory: {
            status: "cancelled",
            changedBy: adminId,
            changedByRole: "admin",
            note: note || "Order cancelled",
            at: new Date(),
          },
        },
      },
      { returnDocument: "after", ...(session ? { session } : {}) }
    );

    if (!updatedOrder) {
      throw conflict("Order cancellation already processed", "ORDER_ALREADY_CANCELLED");
    }

    const releaseLogs = [];
    for (const item of updatedOrder.items) {
      const updatedProduct = await Product.findByIdAndUpdate(
        item.productId,
        { $inc: { stock: item.quantity } },
        { returnDocument: "after", ...(session ? { session } : {}) }
      );

      if (updatedProduct) {
        releaseLogs.push({
          productId: updatedProduct._id,
          delta: item.quantity,
          stockAfter: updatedProduct.stock,
          reason: "order_release",
          orderId: updatedOrder._id,
          note: note || `Released from cancelled order ${updatedOrder.orderNumber}`,
          actorAdminId: adminId,
        });
      }
    }

    if (releaseLogs.length > 0) {
      await InventoryLog.insertMany(releaseLogs, session ? { session } : {});
    }

    return updatedOrder;
  });
};

export const updateOrderStatus = async (orderId, { orderStatus, note = "" }, adminId) => {
  if (orderStatus === "cancelled") {
    return cancelOrder(orderId, note || "Order cancelled by admin", adminId);
  }

  return runInTransaction(async (session) => {
    const order = await Order.findById(orderId, null, session ? { session } : {});
    if (!order) {
      throw notFoundError("Order not found", "ORDER_NOT_FOUND");
    }

    const allowed = ALLOWED_STATUS_TRANSITIONS[order.orderStatus] || [];
    if (!allowed.includes(orderStatus)) {
      throw badRequest(
        `Invalid status transition from '${order.orderStatus}' to '${orderStatus}'`,
        "INVALID_STATUS_TRANSITION"
      );
    }

    const previousStatus = order.orderStatus;
    order.orderStatus = orderStatus;
    order.statusHistory.push({
      status: orderStatus,
      changedBy: adminId,
      changedByRole: "admin",
      note,
      at: new Date(),
    });

    await order.save(session ? { session } : {});

    if (orderStatus === "delivered" && previousStatus !== "delivered") {
      await Promise.all(
        order.items.map((item) =>
          Product.findByIdAndUpdate(
            item.productId,
            { $inc: { salesCount: item.quantity } },
            session ? { session } : {}
          )
        )
      );
    }

    return order;
  });
};

export const updateOrderPayment = async (orderId, { paymentStatus, note = "" }, adminId) => {
  const order = await Order.findById(orderId);
  if (!order) {
    throw notFoundError("Order not found", "ORDER_NOT_FOUND");
  }

  if (paymentStatus === "refunded" && order.paymentStatus !== "paid") {
    throw badRequest("Only paid orders can be marked as refunded", "INVALID_PAYMENT_TRANSITION");
  }

  if (order.paymentStatus === "refunded" && paymentStatus !== "refunded") {
    throw badRequest("Refunded payment status cannot be reverted", "INVALID_PAYMENT_TRANSITION");
  }

  order.paymentStatus = paymentStatus;
  if (note) {
    order.statusHistory.push({
      status: order.orderStatus,
      changedBy: adminId,
      changedByRole: "admin",
      note: `Payment updated to ${paymentStatus}: ${note}`,
      at: new Date(),
    });
  }

  await order.save();
  return order;
};

export const updateOrderTracking = async (orderId, tracking) => {
  const order = await Order.findByIdAndUpdate(
    orderId,
    { $set: { tracking } },
    { returnDocument: "after", runValidators: true }
  );
  if (!order) {
    throw notFoundError("Order not found", "ORDER_NOT_FOUND");
  }
  return order;
};

export const updateOrderNotes = async (orderId, { adminNote }) => {
  const order = await Order.findByIdAndUpdate(
    orderId,
    { $set: { adminNote } },
    { returnDocument: "after", runValidators: true }
  );
  if (!order) {
    throw notFoundError("Order not found", "ORDER_NOT_FOUND");
  }
  return order;
};

export const deleteAdminOrder = async (orderId, adminId = null) =>
  runInTransaction(async (session) => {
    const order = await Order.findById(orderId, null, session ? { session } : {});
    if (!order) {
      throw notFoundError("Order not found", "ORDER_NOT_FOUND");
    }

    const shouldRestock =
      Boolean(order.stockReserved) &&
      ["pending", "confirmed", "processing"].includes(order.orderStatus);

    if (shouldRestock) {
      const releaseLogs = [];
      for (const item of order.items) {
        const updatedProduct = await Product.findByIdAndUpdate(
          item.productId,
          { $inc: { stock: item.quantity } },
          { returnDocument: "after", ...(session ? { session } : {}) }
        );
        if (updatedProduct) {
          releaseLogs.push({
            productId: updatedProduct._id,
            delta: item.quantity,
            stockAfter: updatedProduct.stock,
            reason: "order_release",
            orderId: null,
            note: `Released from deleted order ${order.orderNumber}`,
            actorAdminId: adminId,
          });
        }
      }
      if (releaseLogs.length > 0) {
        await InventoryLog.insertMany(releaseLogs, session ? { session } : {});
      }
    }

    await Order.deleteOne({ _id: order._id }, session ? { session } : {});

    return {
      deletedOrderId: order._id,
      orderNumber: order.orderNumber,
      restocked: shouldRestock,
    };
  });
