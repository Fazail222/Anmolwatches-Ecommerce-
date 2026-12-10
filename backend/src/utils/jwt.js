import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const CUSTOMER_COOKIE_NAME = "customer_token";
export const ADMIN_COOKIE_NAME = "admin_token";

export const signCustomerToken = (customerId) =>
  jwt.sign(
    { sub: String(customerId), tokenType: "customer" },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );

export const signAdminToken = (adminId, role = "admin") =>
  jwt.sign(
    { sub: String(adminId), role, tokenType: "admin" },
    env.adminJwtSecret,
    { expiresIn: env.adminJwtExpiresIn }
  );

export const verifyCustomerToken = (token) => {
  const payload = jwt.verify(token, env.jwtSecret);
  if (payload?.tokenType !== "customer") {
    throw new Error("Invalid customer token type");
  }
  return payload;
};

export const verifyAdminToken = (token) => {
  const payload = jwt.verify(token, env.adminJwtSecret);
  if (payload?.tokenType !== "admin") {
    throw new Error("Invalid admin token type");
  }
  return payload;
};

export const getCookieOptions = (maxAgeMs) => ({
  httpOnly: true,
  secure: env.isProduction,
  sameSite: env.cookieSameSite,
  path: "/",
  ...(maxAgeMs !== undefined ? { maxAge: maxAgeMs } : {}),
});

export const CUSTOMER_COOKIE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
export const ADMIN_COOKIE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
