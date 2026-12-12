import * as notificationService from "../services/notificationService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const listCustomerNotifications = asyncHandler(async (req, res) => {
  const data = await notificationService.listNotifications({
    recipientRole: "customer",
    customerId: req.customer._id,
    limit: req.query?.limit,
  });
  res.status(200).json({ success: true, data });
});

export const markCustomerNotificationRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markNotificationRead({
    recipientRole: "customer",
    customerId: req.customer._id,
    notificationId: req.params.id,
  });
  res.status(200).json({ success: true, data: { notification } });
});

export const markAllCustomerNotificationsRead = asyncHandler(async (req, res) => {
  const data = await notificationService.markAllNotificationsRead({
    recipientRole: "customer",
    customerId: req.customer._id,
  });
  res.status(200).json({ success: true, data });
});

export const listAdminNotifications = asyncHandler(async (req, res) => {
  const data = await notificationService.listNotifications({
    recipientRole: "admin",
    limit: req.query?.limit,
  });
  res.status(200).json({ success: true, data });
});

export const markAdminNotificationRead = asyncHandler(async (req, res) => {
  const notification = await notificationService.markNotificationRead({
    recipientRole: "admin",
    notificationId: req.params.id,
  });
  res.status(200).json({ success: true, data: { notification } });
});

export const markAllAdminNotificationsRead = asyncHandler(async (_req, res) => {
  const data = await notificationService.markAllNotificationsRead({
    recipientRole: "admin",
  });
  res.status(200).json({ success: true, data });
});
