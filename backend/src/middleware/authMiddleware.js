import { Customer } from "../models/Customer.js";
import { Admin } from "../models/Admin.js";
import { forbidden, unauthorized } from "../utils/AppError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  ADMIN_COOKIE_NAME,
  CUSTOMER_COOKIE_NAME,
  verifyAdminToken,
  verifyCustomerToken,
} from "../utils/jwt.js";

const extractToken = (req, cookieName) => {
  if (req.cookies && req.cookies[cookieName]) {
    return req.cookies[cookieName];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return null;
};

export const requireCustomerAuth = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req, CUSTOMER_COOKIE_NAME);
  if (!token) {
    throw unauthorized("Please log in to continue", "UNAUTHORIZED");
  }

  let payload;
  try {
    payload = verifyCustomerToken(token);
  } catch {
    throw unauthorized("Invalid or expired session", "INVALID_SESSION");
  }

  const customer = await Customer.findById(payload.sub);
  if (!customer) {
    throw unauthorized("Account not found", "UNAUTHORIZED");
  }
  if (!customer.isActive) {
    throw forbidden("Customer account is deactivated", "ACCOUNT_DISABLED");
  }

  req.customer = customer;
  next();
});

export const optionalCustomerAuth = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req, CUSTOMER_COOKIE_NAME);
  if (!token) return next();

  try {
    const payload = verifyCustomerToken(token);
    const customer = await Customer.findById(payload.sub);
    if (customer && customer.isActive) {
      req.customer = customer;
    }
  } catch {
    // Ignore invalid optional session
  }
  next();
});

export const requireAdminAuth = asyncHandler(async (req, _res, next) => {
  const token = extractToken(req, ADMIN_COOKIE_NAME);
  if (!token) {
    throw unauthorized("Admin authentication required", "ADMIN_UNAUTHORIZED");
  }

  let payload;
  try {
    payload = verifyAdminToken(token);
  } catch {
    throw unauthorized("Invalid or expired admin session", "INVALID_ADMIN_SESSION");
  }

  const admin = await Admin.findById(payload.sub);
  if (!admin) {
    throw unauthorized("Admin account not found", "ADMIN_UNAUTHORIZED");
  }
  if (!admin.isActive) {
    throw forbidden("Admin account is deactivated", "ADMIN_DISABLED");
  }

  req.admin = admin;
  next();
});
