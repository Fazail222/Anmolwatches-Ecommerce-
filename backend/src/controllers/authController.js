import { env } from "../config/env.js";
import * as authService from "../services/authService.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import {
  ADMIN_COOKIE_MAX_AGE_MS,
  ADMIN_COOKIE_NAME,
  CUSTOMER_COOKIE_MAX_AGE_MS,
  CUSTOMER_COOKIE_NAME,
  getCookieOptions,
} from "../utils/jwt.js";

export const register = asyncHandler(async (req, res) => {
  const data = await authService.registerCustomer(req.body);
  res.status(200).json({ success: true, data });
});

export const verifyRegistration = asyncHandler(async (req, res) => {
  const { customer, token } = await authService.verifyCustomerRegistrationOtp(req.body);
  res.cookie(CUSTOMER_COOKIE_NAME, token, getCookieOptions(CUSTOMER_COOKIE_MAX_AGE_MS));
  res.status(201).json({ success: true, data: { customer } });
});

export const login = asyncHandler(async (req, res) => {
  const { customer, token } = await authService.loginCustomer(req.body);
  res.cookie(CUSTOMER_COOKIE_NAME, token, getCookieOptions(CUSTOMER_COOKIE_MAX_AGE_MS));
  res.status(200).json({ success: true, data: { customer } });
});

export const googleConfig = asyncHandler(async (_req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID || env.googleClientId || "";
  res.status(200).json({
    success: true,
    data: {
      enabled: Boolean(clientId),
      clientId,
    },
  });
});

export const googleLogin = asyncHandler(async (req, res) => {
  const { customer, token } = await authService.loginCustomerWithGoogle(req.body);
  res.cookie(CUSTOMER_COOKIE_NAME, token, getCookieOptions(CUSTOMER_COOKIE_MAX_AGE_MS));
  res.status(200).json({ success: true, data: { customer } });
});

export const forgotPassword = asyncHandler(async (req, res) => {
  const data = await authService.requestCustomerPasswordReset(req.body);
  res.status(200).json({ success: true, data });
});

export const verifyResetOtp = asyncHandler(async (req, res) => {
  const data = await authService.verifyCustomerPasswordResetOtp(req.body);
  res.status(200).json({ success: true, data });
});

export const resetPassword = asyncHandler(async (req, res) => {
  const data = await authService.resetCustomerPassword(req.body);
  res.status(200).json({ success: true, data });
});

export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(CUSTOMER_COOKIE_NAME, getCookieOptions());
  res.status(200).json({ success: true, data: { message: "Logged out successfully" } });
});

export const me = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { customer: authService.toSafeCustomer(req.customer) },
  });
});

export const adminLogin = asyncHandler(async (req, res) => {
  const { admin, token } = await authService.loginAdmin(req.body);
  res.cookie(ADMIN_COOKIE_NAME, token, getCookieOptions(ADMIN_COOKIE_MAX_AGE_MS));
  res.status(200).json({ success: true, data: { admin } });
});

export const adminLogout = asyncHandler(async (_req, res) => {
  res.clearCookie(ADMIN_COOKIE_NAME, getCookieOptions());
  res.status(200).json({ success: true, data: { message: "Admin logged out successfully" } });
});

export const adminMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    success: true,
    data: { admin: authService.toSafeAdmin(req.admin) },
  });
});
