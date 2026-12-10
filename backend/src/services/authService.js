import bcrypt from "bcryptjs";
import { Admin } from "../models/Admin.js";
import { Customer } from "../models/Customer.js";
import { conflict, forbidden, unauthorized } from "../utils/AppError.js";
import { signAdminToken, signCustomerToken } from "../utils/jwt.js";

const BCRYPT_ROUNDS = 12;
// Pre-computed dummy hash to keep timing consistent when email is not found
const DUMMY_PASSWORD_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKxGhu6S3sW1h2zF5xG5dS3oG3hQ2eW1h2zF5";

const toSafeCustomer = (customer) => ({
  _id: customer._id,
  name: customer.name,
  email: customer.email,
  phone: customer.phone || "",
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
