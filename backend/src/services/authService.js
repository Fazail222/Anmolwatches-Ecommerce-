import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import { env } from "../config/env.js";
import { Admin } from "../models/Admin.js";
import { Customer } from "../models/Customer.js";
import { PendingRegistration } from "../models/PendingRegistration.js";
import { badRequest, conflict, forbidden, unauthorized } from "../utils/AppError.js";
import { signAdminToken, signCustomerToken } from "../utils/jwt.js";
import {
  sendPasswordResetOtpEmail,
  sendRegistrationOtpEmail,
} from "./orderEmailService.js";

const BCRYPT_ROUNDS = 12;
// Pre-computed dummy hash to keep timing consistent when email is not found
const DUMMY_PASSWORD_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKxGhu6S3sW1h2zF5xG5dS3oG3hQ2eW1h2zF5";

const OTP_TTL_MS = 10 * 60 * 1000;
const RESET_TOKEN_TTL_MS = 15 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

const generateSixDigitOtp = () =>
  String(crypto.randomInt(0, 1_000_000)).padStart(6, "0");

let googleClient = null;
let customGoogleVerifier = null;

export const setGoogleTokenVerifierForTest = (fn) => {
  customGoogleVerifier = fn;
};

const verifyGoogleCredential = async (credential) => {
  if (customGoogleVerifier) {
    return customGoogleVerifier(credential);
  }
  const clientId = process.env.GOOGLE_CLIENT_ID || env.googleClientId;
  if (!clientId) {
    throw badRequest("Google Sign-In is not configured on the server", "GOOGLE_NOT_CONFIGURED");
  }
  if (!googleClient || googleClient._clientId !== clientId) {
    googleClient = new OAuth2Client(clientId);
  }
  let ticket;
  try {
    ticket = await googleClient.verifyIdToken({
      idToken: credential,
      audience: clientId,
    });
  } catch {
    throw unauthorized("Invalid or expired Google Sign-In credential", "INVALID_GOOGLE_TOKEN");
  }
  return ticket.getPayload();
};

const hashResetSecret = (val) =>
  crypto.createHash("sha256").update(String(val || "")).digest("hex");

const safeResetEquals = (a, b) => {
  const bufA = Buffer.from(String(a || ""));
  const bufB = Buffer.from(String(b || ""));
  if (bufA.length === 0 || bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
};

const toSafeCustomer = (customer) => ({
  _id: customer._id,
  name: customer.name,
  email: customer.email,
  phone: customer.phone || "",
  avatar: customer.avatar || "",
  authProvider: customer.authProvider || "local",
  isActive: customer.isActive,
  addresses: customer.addresses || [],
  lastLoginAt: customer.lastLoginAt,
  createdAt: customer.createdAt,
  updatedAt: customer.updatedAt,
});

const toSafeAdmin = (admin) => ({
  _id: admin._id,
  name: admin.name,
  email: admin.email,
  role: admin.role,
  isActive: admin.isActive,
  lastLoginAt: admin.lastLoginAt,
  createdAt: admin.createdAt,
});

export const registerCustomer = async ({ name, email, password, phone = "" }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const existing = await Customer.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    throw conflict("An account with this email already exists", "EMAIL_ALREADY_EXISTS");
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  const otp = generateSixDigitOtp();

  await PendingRegistration.findOneAndUpdate(
    { email: normalizedEmail },
    {
      $set: {
        name,
        email: normalizedEmail,
        passwordHash,
        phone,
        otpHash: hashResetSecret(otp),
        expiresAt: new Date(Date.now() + OTP_TTL_MS),
        attempts: 0,
      },
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );

  await sendRegistrationOtpEmail({
    to: normalizedEmail,
    name,
    otp,
  });

  return {
    otpRequired: true,
    email: normalizedEmail,
    message: "A 6-digit verification code has been sent to your email.",
  };
};

export const verifyCustomerRegistrationOtp = async ({ email, otp }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const cleanOtp = String(otp || "").trim();

  const existing = await Customer.findOne({ email: normalizedEmail }).lean();
  if (existing) {
    throw conflict("An account with this email already exists", "EMAIL_ALREADY_EXISTS");
  }

  const pending = await PendingRegistration.findOne({ email: normalizedEmail });
  if (!pending) {
    throw badRequest("Verification code is invalid or has expired", "INVALID_REGISTER_OTP");
  }

  if ((pending.attempts || 0) >= MAX_OTP_ATTEMPTS) {
    pending.otpHash = null;
    await pending.save();
    throw badRequest(
      "Too many failed attempts. Please request a new verification code.",
      "REGISTER_OTP_LOCKED"
    );
  }

  if (!pending.otpHash || !pending.expiresAt || pending.expiresAt.getTime() <= Date.now()) {
    throw badRequest("Verification code is invalid or has expired", "INVALID_REGISTER_OTP");
  }

  const candidateHash = hashResetSecret(cleanOtp);
  if (!safeResetEquals(candidateHash, pending.otpHash)) {
    const nextAttempts = (pending.attempts || 0) + 1;
    pending.attempts = nextAttempts;
    if (nextAttempts >= MAX_OTP_ATTEMPTS) {
      pending.otpHash = null;
    }
    await pending.save();
    throw badRequest("Incorrect verification code", "INVALID_REGISTER_OTP");
  }

  const customer = await Customer.create({
    name: pending.name,
    email: pending.email,
    passwordHash: pending.passwordHash,
    phone: pending.phone,
    lastLoginAt: new Date(),
  });

  await PendingRegistration.deleteOne({ _id: pending._id });

  const token = signCustomerToken(customer._id);
  return { customer: toSafeCustomer(customer), token };
};

export const loginCustomer = async ({ email, password }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const customer = await Customer.findOne({ email: normalizedEmail }).select("+passwordHash");

  if (customer && !customer.passwordHash) {
    throw unauthorized(
      "This account uses Google Sign-In. Please continue with Google.",
      "USE_GOOGLE_LOGIN"
    );
  }

  const hashToCompare = customer ? customer.passwordHash : DUMMY_PASSWORD_HASH;
  const isMatch = await bcrypt.compare(password, hashToCompare);

  if (!customer || !isMatch) {
    throw unauthorized("Invalid email or password", "INVALID_CREDENTIALS");
  }

  if (!customer.isActive) {
    throw forbidden("Your account is deactivated. Please contact support.", "ACCOUNT_DISABLED");
  }

  customer.lastLoginAt = new Date();
  await customer.save();

  const token = signCustomerToken(customer._id);
  return { customer: toSafeCustomer(customer), token };
};

export const loginCustomerWithGoogle = async ({ credential }) => {
  const payload = await verifyGoogleCredential(credential);
  if (!payload?.email || !payload.email_verified) {
    throw unauthorized("Google account email could not be verified", "GOOGLE_EMAIL_UNVERIFIED");
  }

  const normalizedEmail = payload.email.toLowerCase().trim();
  const googleId = String(payload.sub || "").trim();
  const picture = typeof payload.picture === "string" ? payload.picture.trim() : "";
  const displayName =
    typeof payload.name === "string" && payload.name.trim().length >= 2
      ? payload.name.trim().slice(0, 100)
      : normalizedEmail.split("@")[0];

  let customer = await Customer.findOne({
    $or: [...(googleId ? [{ googleId }] : []), { email: normalizedEmail }],
  });

  if (customer) {
    if (!customer.isActive) {
      throw forbidden("Your account is deactivated. Please contact support.", "ACCOUNT_DISABLED");
    }
    if (googleId && !customer.googleId) customer.googleId = googleId;
    if (picture) customer.avatar = picture;
    customer.lastLoginAt = new Date();
    await customer.save();
  } else {
    customer = await Customer.create({
      name: displayName,
      email: normalizedEmail,
      ...(googleId ? { googleId } : {}),
      avatar: picture,
      authProvider: "google",
      lastLoginAt: new Date(),
    });
  }

  const token = signCustomerToken(customer._id);
  return { customer: toSafeCustomer(customer), token };
};

export const requestCustomerPasswordReset = async ({ email }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const customer = await Customer.findOne({ email: normalizedEmail }).select(
    "+passwordReset.otpHash +passwordReset.expiresAt +passwordReset.attempts +passwordReset.verifiedTokenHash +passwordReset.verifiedExpiresAt"
  );

  if (customer && customer.isActive) {
    const otp = generateSixDigitOtp();
    customer.passwordReset = {
      otpHash: hashResetSecret(otp),
      expiresAt: new Date(Date.now() + OTP_TTL_MS),
      attempts: 0,
      verifiedTokenHash: null,
      verifiedExpiresAt: null,
    };
    await customer.save();

    await sendPasswordResetOtpEmail({
      to: customer.email,
      name: customer.name,
      otp,
    });
  }

  return {
    message: "If an account exists for this email, a 6-digit verification code has been sent.",
  };
};

export const verifyCustomerPasswordResetOtp = async ({ email, otp }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const cleanOtp = String(otp || "").trim();

  const customer = await Customer.findOne({ email: normalizedEmail }).select(
    "+passwordReset.otpHash +passwordReset.expiresAt +passwordReset.attempts +passwordReset.verifiedTokenHash +passwordReset.verifiedExpiresAt"
  );

  const pr = customer?.passwordReset;
  if (
    !customer ||
    !customer.isActive ||
    !pr?.otpHash ||
    !pr?.expiresAt ||
    pr.expiresAt.getTime() <= Date.now()
  ) {
    throw badRequest("Verification code is invalid or has expired", "INVALID_RESET_OTP");
  }

  if ((pr.attempts || 0) >= MAX_OTP_ATTEMPTS) {
    customer.passwordReset.otpHash = null;
    customer.passwordReset.expiresAt = null;
    await customer.save();
    throw badRequest("Too many failed attempts. Please request a new code.", "RESET_OTP_LOCKED");
  }

  const candidateHash = hashResetSecret(cleanOtp);
  if (!safeResetEquals(candidateHash, pr.otpHash)) {
    const nextAttempts = (pr.attempts || 0) + 1;
    customer.passwordReset.attempts = nextAttempts;
    if (nextAttempts >= MAX_OTP_ATTEMPTS) {
      customer.passwordReset.otpHash = null;
      customer.passwordReset.expiresAt = null;
    }
    await customer.save();
    throw badRequest("Incorrect verification code", "INVALID_RESET_OTP");
  }

  const resetToken = crypto.randomBytes(32).toString("hex");
  customer.passwordReset = {
    otpHash: null,
    expiresAt: null,
    attempts: 0,
    verifiedTokenHash: hashResetSecret(resetToken),
    verifiedExpiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS),
  };
  await customer.save();

  return { resetToken };
};

export const resetCustomerPassword = async ({ email, resetToken, newPassword }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const customer = await Customer.findOne({ email: normalizedEmail }).select(
    "+passwordHash +passwordReset.verifiedTokenHash +passwordReset.verifiedExpiresAt"
  );

  const pr = customer?.passwordReset;
  if (
    !customer ||
    !customer.isActive ||
    !pr?.verifiedTokenHash ||
    !pr?.verifiedExpiresAt ||
    pr.verifiedExpiresAt.getTime() <= Date.now() ||
    !safeResetEquals(hashResetSecret(resetToken), pr.verifiedTokenHash)
  ) {
    throw badRequest("Reset session expired or invalid. Please verify OTP again.", "INVALID_RESET_TOKEN");
  }

  customer.passwordHash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
  customer.passwordReset = {
    otpHash: null,
    expiresAt: null,
    attempts: 0,
    verifiedTokenHash: null,
    verifiedExpiresAt: null,
  };
  await customer.save();

  return { message: "Password updated successfully. You can now sign in." };
};

export const loginAdmin = async ({ email, password }) => {
  const normalizedEmail = email.toLowerCase().trim();
  const admin = await Admin.findOne({ email: normalizedEmail }).select("+passwordHash");

  const hashToCompare = admin ? admin.passwordHash : DUMMY_PASSWORD_HASH;
  const isMatch = await bcrypt.compare(password, hashToCompare);

  if (!admin || !isMatch) {
    throw unauthorized("Invalid admin credentials", "INVALID_CREDENTIALS");
  }

  if (!admin.isActive) {
    throw forbidden("Admin account is deactivated", "ADMIN_DISABLED");
  }

  admin.lastLoginAt = new Date();
  await admin.save();

  const token = signAdminToken(admin._id, admin.role);
  return { admin: toSafeAdmin(admin), token };
};

export { toSafeCustomer, toSafeAdmin };
