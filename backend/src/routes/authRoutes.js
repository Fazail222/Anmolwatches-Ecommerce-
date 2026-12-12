import express from "express";
import * as authController from "../controllers/authController.js";
import { requireCustomerAuth } from "../middleware/authMiddleware.js";
import { authRateLimiter } from "../middleware/rateLimitMiddleware.js";
import { validate } from "../middleware/validateMiddleware.js";
import {
  forgotPasswordSchema,
  googleLoginSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
  verifyRegistrationOtpSchema,
  verifyResetOtpSchema,
} from "../validators/authValidator.js";

const router = express.Router();

router.post("/register", authRateLimiter, validate(registerSchema), authController.register);
router.post(
  "/register/verify",
  authRateLimiter,
  validate(verifyRegistrationOtpSchema),
  authController.verifyRegistration
);
router.post("/login", authRateLimiter, validate(loginSchema), authController.login);
router.post("/forgot-password", authRateLimiter, validate(forgotPasswordSchema), authController.forgotPassword);
router.post(
  "/forgot-password/verify",
  authRateLimiter,
  validate(verifyResetOtpSchema),
  authController.verifyResetOtp
);
router.post("/reset-password", authRateLimiter, validate(resetPasswordSchema), authController.resetPassword);
router.get("/google/config", authController.googleConfig);
router.post("/google", authRateLimiter, validate(googleLoginSchema), authController.googleLogin);
router.post("/logout", authController.logout);
router.get("/me", requireCustomerAuth, authController.me);

export default router;
