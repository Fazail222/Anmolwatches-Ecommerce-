import * as orderService from "../services/orderService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const createOrder = asyncHandler(async (req, res) => {
  const { order, idempotentReplay } = await orderService.createOrder(req.customer, req.body);
  res.status(idempotentReplay ? 200 : 201).json({
    success: true,
    data: order,
    ...(idempotentReplay ? { meta: { idempotentReplay: true } } : {}),
  });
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
  res.status(200).json({ success: true, data: order });
});

export const updateOrderPayment = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrderPayment(req.params.id, req.body, req.admin._id);
  res.status(200).json({ success: true, data: order });
});

export const updateOrderTracking = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrderTracking(req.params.id, req.body);
  res.status(200).json({ success: true, data: order });
});

export const updateOrderNotes = asyncHandler(async (req, res) => {
  const order = await orderService.updateOrderNotes(req.params.id, req.body);
  res.status(200).json({ success: true, data: order });
});

export const cancelOrder = asyncHandler(async (req, res) => {
  const note = req.body?.note || "Order cancelled by admin";
  const order = await orderService.cancelOrder(req.params.id, note, req.admin._id);
  res.status(200).json({ success: true, data: order });
});
