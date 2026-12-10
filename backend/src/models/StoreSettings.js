import mongoose from "mongoose";
import { PAYMENT_METHODS } from "./Order.js";

const storeSettingsSchema = new mongoose.Schema(
  {
    singletonKey: {
      type: String,
      default: "default",
      unique: true,
      immutable: true,
    },
    storeName: {
      type: String,
      default: "Anmol Watches",
      trim: true,
      maxlength: 120,
    },
    contactPhone: {
      type: String,
      default: "+923000000000",
      trim: true,
      maxlength: 30,
    },
    whatsappNumber: {
      type: String,
      default: "+923000000000",
      trim: true,
      maxlength: 30,
    },
    contactEmail: {
      type: String,
      default: "support@anmolwatches.pk",
      lowercase: true,
      trim: true,
      maxlength: 160,
    },
    shippingFee: {
      type: Number,
      default: 250,
      min: 0,
    },
    freeShippingThreshold: {
      type: Number,
      default: null,
      min: 0,
    },
    lowStockThreshold: {
      type: Number,
      default: 5,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "lowStockThreshold must be an integer",
      },
    },
    paymentMethodsEnabled: {
      type: [String],
      enum: PAYMENT_METHODS,
      default: ["cod"],
      validate: {
        validator: (arr) => Array.isArray(arr) && arr.length > 0,
        message: "At least one payment method must be enabled",
      },
    },
    manualPaymentInstructions: {
      type: String,
      default: "",
      trim: true,
      maxlength: 2000,
    },
    returnPolicySummary: {
      type: String,
      default: "7-day easy return or exchange on unworn watches in original packaging.",
      trim: true,
      maxlength: 1000,
    },
    shippingPolicySummary: {
      type: String,
      default: "Nationwide delivery across Pakistan within 2-5 business days.",
      trim: true,
      maxlength: 1000,
    },
    warrantySummary: {
      type: String,
      default: "1-year movement warranty on eligible timepieces.",
      trim: true,
      maxlength: 1000,
    },
    currency: {
      type: String,
      default: "PKR",
      enum: ["PKR"],
      immutable: true,
    },
  },
  {
    timestamps: true,
  }
);

export const StoreSettings = mongoose.model("StoreSettings", storeSettingsSchema);
