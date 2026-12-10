import * as accountService from "../services/accountService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const updateProfile = asyncHandler(async (req, res) => {
  const customer = await accountService.updateCustomerProfile(req.customer._id, req.body);
  res.status(200).json({ success: true, data: { customer } });
});

export const listOrders = asyncHandler(async (req, res) => {
  const { orders, meta } = await accountService.listCustomerOrders(
    req.customer._id,
    req.validated?.query || req.query
  );
  res.status(200).json({ success: true, data: orders, meta });
});

export const getOrder = asyncHandler(async (req, res) => {
  const order = await accountService.getCustomerOrderById(req.customer._id, req.params.id);
  res.status(200).json({ success: true, data: order });
});

export const listAddresses = asyncHandler(async (req, res) => {
  const addresses = await accountService.listCustomerAddresses(req.customer._id);
  res.status(200).json({ success: true, data: addresses });
});

export const addAddress = asyncHandler(async (req, res) => {
  const addresses = await accountService.addCustomerAddress(req.customer._id, req.body);
  res.status(201).json({ success: true, data: addresses });
});

export const updateAddress = asyncHandler(async (req, res) => {
  const addresses = await accountService.updateCustomerAddress(
    req.customer._id,
    req.params.id,
    req.body
  );
  res.status(200).json({ success: true, data: addresses });
});

export const deleteAddress = asyncHandler(async (req, res) => {
  const addresses = await accountService.deleteCustomerAddress(req.customer._id, req.params.id);
  res.status(200).json({ success: true, data: addresses });
});
