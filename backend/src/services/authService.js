import bcrypt from "bcryptjs";
import { OAuth2Client } from "google-auth-library";
import { env } from "../config/env.js";
import { Admin } from "../models/Admin.js";
import { Customer } from "../models/Customer.js";
import { badRequest, conflict, forbidden, unauthorized } from "../utils/AppError.js";
import { signAdminToken, signCustomerToken } from "../utils/jwt.js";

const BCRYPT_ROUNDS = 12;
// Pre-computed dummy hash to keep timing consistent when email is not found
const DUMMY_PASSWORD_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKxGhu6S3sW1h2zF5xG5dS3oG3hQ2eW1h2zF5";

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
  const customer = await Customer.create({
    name,
    email: normalizedEmail,
    passwordHash,
    phone,
    lastLoginAt: new Date(),
  });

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
