import mongoose from "mongoose";

export const INVENTORY_REASONS = [
  "order_reserve",
  "order_release",
  "admin_adjustment",
  "initial_stock",
];

const inventoryLogSchema = new mongoose.Schema(
  {
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
    },
    delta: {
      type: Number,
      required: true,
      validate: {
        validator: Number.isInteger,
        message: "Delta must be an integer",
      },
    },
    stockAfter: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "stockAfter must be an integer",
      },
    },
    reason: {
      type: String,
      enum: INVENTORY_REASONS,
      required: true,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },
    note: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },
    actorAdminId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Admin",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

inventoryLogSchema.index({ productId: 1, createdAt: -1 });
inventoryLogSchema.index({ orderId: 1 });
inventoryLogSchema.index({ createdAt: -1 });

export const InventoryLog = mongoose.model("InventoryLog", inventoryLogSchema);
