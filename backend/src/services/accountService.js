import { Customer } from "../models/Customer.js";
import { Order } from "../models/Order.js";
import { notFoundError } from "../utils/AppError.js";
import { buildPaginationMeta, parsePagination } from "../utils/pagination.js";
import { toSafeCustomer } from "./authService.js";

export const updateCustomerProfile = async (customerId, { name, phone }) => {
  const updates = {};
  if (name !== undefined) updates.name = name;
  if (phone !== undefined) updates.phone = phone;

  const customer = await Customer.findByIdAndUpdate(
    customerId,
    { $set: updates },
    { returnDocument: "after", runValidators: true }
  );

  if (!customer) {
    throw notFoundError("Customer not found", "CUSTOMER_NOT_FOUND");
  }

  return toSafeCustomer(customer);
};

export const listCustomerOrders = async (customerId, query = {}) => {
  const { page, limit, skip } = parsePagination(query, { page: 1, limit: 10, maxLimit: 50 });

  const filter = { customerId };
  const [orders, total] = await Promise.all([
    Order.find(filter)
      .select("-adminNote -stockReserved -confirmationToken")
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

export const getCustomerOrderById = async (customerId, orderId) => {
  const order = await Order.findOne({ _id: orderId, customerId })
    .select("-adminNote -stockReserved +confirmationToken")
    .lean();

  if (!order) {
    throw notFoundError("Order not found", "ORDER_NOT_FOUND");
  }

  return order;
};

export const listCustomerAddresses = async (customerId) => {
  const customer = await Customer.findById(customerId).select("addresses").lean();
  if (!customer) {
    throw notFoundError("Customer not found", "CUSTOMER_NOT_FOUND");
  }
  return customer.addresses || [];
};

export const addCustomerAddress = async (customerId, payload) => {
  const customer = await Customer.findById(customerId);
  if (!customer) {
    throw notFoundError("Customer not found", "CUSTOMER_NOT_FOUND");
  }

  const shouldBeDefault = Boolean(payload.isDefault) || customer.addresses.length === 0;
  if (shouldBeDefault) {
    for (const addr of customer.addresses) {
      addr.isDefault = false;
    }
  }

  customer.addresses.push({ ...payload, isDefault: shouldBeDefault });
  await customer.save();

  return customer.addresses;
};

export const updateCustomerAddress = async (customerId, addressId, payload) => {
  const customer = await Customer.findById(customerId);
  if (!customer) {
    throw notFoundError("Customer not found", "CUSTOMER_NOT_FOUND");
  }

  const target = customer.addresses.id(addressId);
  if (!target) {
    throw notFoundError("Address not found", "ADDRESS_NOT_FOUND");
  }

  if (payload.isDefault === true) {
    for (const addr of customer.addresses) {
      addr.isDefault = false;
    }
  }

  Object.assign(target, payload);

  // Ensure at least one default exists if addresses remain
  if (!customer.addresses.some((addr) => addr.isDefault) && customer.addresses.length > 0) {
    customer.addresses[0].isDefault = true;
  }

  await customer.save();
  return customer.addresses;
};

export const deleteCustomerAddress = async (customerId, addressId) => {
  const customer = await Customer.findById(customerId);
  if (!customer) {
    throw notFoundError("Customer not found", "CUSTOMER_NOT_FOUND");
  }

  const target = customer.addresses.id(addressId);
  if (!target) {
    throw notFoundError("Address not found", "ADDRESS_NOT_FOUND");
  }

  const wasDefault = target.isDefault;
  target.deleteOne();

  if (wasDefault && customer.addresses.length > 0) {
    customer.addresses[0].isDefault = true;
  }

  await customer.save();
  return customer.addresses;
};
