import * as notificationService from "../services/notificationService.js";
import * as orderService from "../services/orderService.js";
import {
  sendCustomerOrderPlacedEmail,
  sendNewOrderNotification,
  sendOrderPaymentUpdateEmail,
  sendOrderStatusUpdateEmail,
} from "../services/orderEmailService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const createOrder = asyncHandler(async (req, res) => {
  const { order, idempotentReplay } = await orderService.createOrder(req.customer, req.body);

  if (!idempotentReplay && order) {
    try {
      await notificationService.notifyOrderPlaced(order, req.customer);
    } catch (err) {
      console.error(`[Notifications] Order placed notice failed (${order.orderNumber}):`, err.message);
    }
  }

  res.status(idempotentReplay ? 200 : 201).json({
    success: true,
    data: order,
    ...(idempotentReplay ? { meta: { idempotentReplay: true } } : {}),
  });

  if (!idempotentReplay && order) {
    sendNewOrderNotification(order, req.customer).catch((err) => {
      console.error(`[SendGrid] New order owner alert failed (${order.orderNumber}):`, err.message);
    });
    sendCustomerOrderPlacedEmail(order, req.customer).catch((err) => {
      console.error(`[SendGrid] Customer order receipt failed (${order.orderNumber}):`, err.message);
    });
  }
});

export const getOrderConfirmation = asyncHandler(async (req, res) => {
  const data = await orderService.getOrderConfirmation(req.params.orderNumber, {
    token: req.validated?.query?.token || req.query?.token,
    customer: req.customer,
  });
  res.status(200).json({ success: true, data });
});

export const listAdminOrders = asyncHandler(async (req, res) => {
  const { orders, meta } = await orderService.listAdminOrders(req.validated?.query || req.query);
  res.status(200).json({ success: true, data: orders, meta });
});

export const getAdminOrder = asyncHandler(async (req, res) => {
  const order = await orderService.getAdminOrderById(req.params.id);
  res.status(200).json({ success: true, data: order });
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrderStatus(req.params.id, req.body, req.admin._id);
  try {
    await notificationService.notifyCustomerOrderUpdate(order, {
      note: req.body?.note,
      updateType: "status",
    });
  } catch (err) {
    console.error(`[Notifications] Status update notice failed (${order.orderNumber}):`, err.message);
  }
  res.status(200).json({ success: true, data: order });

  sendOrderStatusUpdateEmail(order, { note: req.body?.note, updateType: "status" }).catch((err) => {
    console.error(`[SendGrid] Status update email failed (${order.orderNumber}):`, err.message);
  });
});

export const updateOrderPayment = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrderPayment(req.params.id, req.body, req.admin._id);
  try {
    await notificationService.notifyCustomerOrderUpdate(order, {
      note: req.body?.note,
      updateType: "payment",
    });
  } catch (err) {
    console.error(`[Notifications] Payment update notice failed (${order.orderNumber}):`, err.message);
  }
  res.status(200).json({ success: true, data: order });

  sendOrderPaymentUpdateEmail(order, { note: req.body?.note }).catch((err) => {
    console.error(`[SendGrid] Payment update email failed (${order.orderNumber}):`, err.message);
  });
});

export const updateOrderTracking = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrderTracking(req.params.id, req.body);
  try {
    await notificationService.notifyCustomerOrderUpdate(order, {
      note: "Tracking information has been added to your shipment.",
      updateType: "tracking",
    });
  } catch (err) {
    console.error(`[Notifications] Tracking notice failed (${order.orderNumber}):`, err.message);
  }
  res.status(200).json({ success: true, data: order });

  sendOrderStatusUpdateEmail(order, {
    note: "Tracking information has been added to your shipment.",
    updateType: "tracking",
  }).catch((err) => {
    console.error(`[SendGrid] Tracking email failed (${order.orderNumber}):`, err.message);
  });
});

export const updateOrderNotes = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrderNotes(req.params.id, req.body);
  res.status(200).json({ success: true, data: order });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const note = req.body?.note || "Order cancelled by admin";
  const order = await orderService.cancelOrder(req.params.id, note, req.admin._id);
  try {
    await notificationService.notifyCustomerOrderUpdate(order, { note, updateType: "status" });
  } catch (err) {
    console.error(`[Notifications] Cancellation notice failed (${order.orderNumber}):`, err.message);
  }
  res.status(200).json({ success: true, data: order });

  sendOrderStatusUpdateEmail(order, { note, updateType: "status" }).catch((err) => {
    console.error(`[SendGrid] Cancellation email failed (${order.orderNumber}):`, err.message);
  });
});

export const deleteOrder = asyncHandler(async (req, res) => {
  const result = await orderService.deleteAdminOrder(req.params.id, req.admin._id);
  res.status(200).json({ success: true, data: result, message: "Order deleted" });
});
