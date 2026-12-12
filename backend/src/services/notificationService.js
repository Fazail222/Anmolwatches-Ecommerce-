import { Notification } from "../models/Notification.js";
import { notFoundError } from "../utils/AppError.js";

const buildItemsSummary = (items = []) => {
  if (!Array.isArray(items) || items.length === 0) return "Watch order";
  const first = items[0];
  const firstQty = Number(first.quantity || 1);
  const firstName = String(first.name || first.title || "Watch").trim();
  const base = `${firstName} x${firstQty}`;
  if (items.length === 1) return base;
  return `${base} (+${items.length - 1} more)`;
};

const extractOrderDetails = (order, authCustomer = null) => {
  const customer = order.customer || {};
  const items = Array.isArray(order.items) ? order.items : [];
  const itemCount = items.reduce((sum, item) => sum + Number(item.quantity || 1), 0);
  const tracking = order.tracking || {};

  return {
    customerName: customer.fullName || authCustomer?.name || "Customer",
    customerPhone: customer.phone || authCustomer?.phone || "",
    city: customer.city || "",
    total: Number(order.total || 0),
    itemCount,
    itemsSummary: buildItemsSummary(items),
    paymentMethod: String(order.paymentMethod || "").toUpperCase(),
    paymentStatus: String(order.paymentStatus || ""),
    orderStatus: String(order.orderStatus || "pending"),
    trackingNumber: tracking.trackingNumber || "",
    carrier: tracking.carrier || "",
  };
};

export const notifyOrderPlaced = async (order, authCustomer = null) => {
  if (!order) return [];
  const details = extractOrderDetails(order, authCustomer);
  const totalFormatted = `PKR ${details.total.toLocaleString()}`;
  const locationPart = details.city ? ` from ${details.city}` : "";

  const docs = [
    {
      recipientRole: "admin",
      customerId: null,
      type: "order_placed",
      title: `New Order #${order.orderNumber}`,
      message: `${details.customerName}${locationPart} ordered ${details.itemsSummary} (${totalFormatted}, ${details.paymentMethod || "COD"}).`,
      orderId: order._id,
      orderNumber: order.orderNumber,
      details,
      link: `/admin/orders/${order._id}`,
    },
  ];

  const customerId = order.customerId?._id || order.customerId || authCustomer?._id || null;
  if (customerId) {
    docs.push({
      recipientRole: "customer",
      customerId,
      type: "order_placed",
      title: `Order Placed #${order.orderNumber}`,
      message: `Your order for ${details.itemsSummary} (${totalFormatted}) has been received and queued for inspection.`,
      orderId: order._id,
      orderNumber: order.orderNumber,
      details,
      link: `/account/orders/${order._id}`,
    });
  }

  return Notification.insertMany(docs);
};

export const notifyCustomerOrderUpdate = async (
  order,
  { updateType = "status", note = "" } = {}
) => {
  const customerId = order?.customerId?._id || order?.customerId || null;
  if (!order || !customerId) return null;

  const details = extractOrderDetails(order);
  const cleanStatus = details.orderStatus.replace(/_/g, " ");
  const cleanPayment = details.paymentStatus.replace(/_/g, " ");

  let type = "order_status";
  let title = `Order #${order.orderNumber} ${cleanStatus}`;
  let message = `Your order status is now ${cleanStatus}.`;

  if (details.orderStatus === "cancelled") {
    type = "order_cancelled";
    title = `Order #${order.orderNumber} cancelled`;
    message = note
      ? `Your order was cancelled: ${note}`
      : "Your order has been cancelled by our team.";
  } else if (updateType === "payment") {
    type = "order_payment";
    title = `Payment updated for #${order.orderNumber}`;
    message = `Payment status changed to ${cleanPayment}${note ? ` — ${note}` : "."}`;
  } else if (updateType === "tracking") {
    type = "order_tracking";
    title = `Tracking added for #${order.orderNumber}`;
    message = details.trackingNumber
      ? `Courier ${details.carrier || "Partner"} tracking: ${details.trackingNumber}.`
      : "Shipment tracking details have been updated.";
  } else if (note) {
    message = `Your order is now ${cleanStatus} — ${note}`;
  }

  return Notification.create({
    recipientRole: "customer",
    customerId,
    type,
    title,
    message: message.slice(0, 395),
    orderId: order._id,
    orderNumber: order.orderNumber,
    details,
    link: `/account/orders/${order._id}`,
  });
};

const scopeFilter = ({ recipientRole, customerId = null }) =>
  recipientRole === "admin"
    ? { recipientRole: "admin", customerId: null }
    : { recipientRole: "customer", customerId };

export const listNotifications = async ({ recipientRole, customerId = null, limit = 25 }) => {
  const filter = scopeFilter({ recipientRole, customerId });
  const cappedLimit = Math.min(Math.max(Number(limit) || 25, 1), 50);

  const [notifications, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).limit(cappedLimit).lean(),
    Notification.countDocuments({ ...filter, isRead: false }),
  ]);

  return { notifications, unreadCount };
};

export const markNotificationRead = async ({ recipientRole, customerId = null, notificationId }) => {
  const filter = { ...scopeFilter({ recipientRole, customerId }), _id: notificationId };
  const updated = await Notification.findOneAndUpdate(
    filter,
    { $set: { isRead: true, readAt: new Date() } },
    { returnDocument: "after" }
  ).lean();

  if (!updated) {
    throw notFoundError("Notification not found", "NOTIFICATION_NOT_FOUND");
  }
  return updated;
};

export const markAllNotificationsRead = async ({ recipientRole, customerId = null }) => {
  const filter = { ...scopeFilter({ recipientRole, customerId }), isRead: false };
  const result = await Notification.updateMany(filter, {
    $set: { isRead: true, readAt: new Date() },
  });
  return { updatedCount: result.modifiedCount || 0 };
};
