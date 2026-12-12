import crypto from "node:crypto";
import dotenv from "dotenv";

dotenv.config();

const nodeEnv = process.env.NODE_ENV || "development";
const isProduction = nodeEnv === "production";
const isTest = nodeEnv === "test";

// Fail fast in production if secrets are missing; generate ephemeral dev/test fallback only outside production
const fallbackDevSecret =
  process.env.JWT_SECRET ||
  (isProduction
    ? ""
    : crypto.createHash("sha256").update("anmol-watches-dev-secret-change-me").digest("hex"));

if (isProduction && !process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET environment variable is required in production");
}

const parseOrigins = (value) => {
  if (!value) return ["http://localhost:5173"];
  return value
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
};

export const env = {
  nodeEnv,
  isProduction,
  isTest,
  port: Number.parseInt(process.env.PORT, 10) || 5000,
  mongoUri: process.env.MONGO_URI || process.env.MONGODB_URI || "",
  clientUrls: parseOrigins(process.env.CLIENT_URL),
  jwtSecret: process.env.JWT_SECRET || fallbackDevSecret,
  adminJwtSecret: process.env.ADMIN_JWT_SECRET || process.env.JWT_SECRET || fallbackDevSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  adminJwtExpiresIn: process.env.ADMIN_JWT_EXPIRES_IN || "1d",
  cookieSameSite: process.env.COOKIE_SAME_SITE || (isProduction ? "none" : "lax"),
  googleClientId: process.env.GOOGLE_CLIENT_ID || "",
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME || "",
    apiKey: process.env.CLOUDINARY_API_KEY || "",
    apiSecret: process.env.CLOUDINARY_API_SECRET || "",
  },
};

export const isCloudinaryConfigured = () =>
  Boolean(env.cloudinary.cloudName && env.cloudinary.apiKey && env.cloudinary.apiSecret);
