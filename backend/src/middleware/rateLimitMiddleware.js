import rateLimit from "express-rate-limit";
import { env } from "../config/env.js";

const buildLimiter = ({ windowMs, max, code, message }) =>
  rateLimit({
    windowMs,
    max,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        error: {
          code,
          message,
          details: [],
        },
      });
    },
  });

export const apiRateLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 2000 : 300,
  code: "RATE_LIMITED",
  message: "Too many requests. Please try again later.",
});

export const authRateLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 500 : 20,
  code: "AUTH_RATE_LIMITED",
  message: "Too many authentication attempts. Please try again after 15 minutes.",
});

export const checkoutRateLimiter = buildLimiter({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 500 : 30,
  code: "CHECKOUT_RATE_LIMITED",
  message: "Too many checkout requests. Please wait before trying again.",
});
