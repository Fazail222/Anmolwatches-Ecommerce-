import mongoose from "mongoose";

const notificationDetailsSchema = new mongoose.Schema(
  {
    customerName: { type: String, default: "" },
    customerPhone: { type: String, default: "" },
    city: { type: String, default: "" },
    total: { type: Number, default: 0 },
    itemCount: { type: Number, default: 0 },
    itemsSummary: { type: String, default: "" },
    paymentMethod: { type: String, default: "" },
    paymentStatus: { type: String, default: "" },
    orderStatus: { type: String, default: "" },
    trackingNumber: { type: String, default: "" },
    carrier: { type: String, default: "" },
  },
  { _id: false }
);

const notificationSchema = new mongoose.Schema(
  {
    recipientRole: {
      type: String,
      enum: ["admin", "customer"],
      required: true,
      index: true,
    },
    customerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Customer",
      default: null,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "order_placed",
        "order_status",
        "order_payment",
        "order_tracking",
        "order_cancelled",
      ],
      required: true,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 140,
    },
    message: {
      type: String,
      required: true,
      trim: true,
      maxlength: 400,
    },
    orderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },
    orderNumber: {
      type: String,
      default: "",
      trim: true,
    },
    details: {
      type: notificationDetailsSchema,
      default: () => ({}),
    },
    link: {
      type: String,
      default: "",
      trim: true,
    },
    isRead: {
      type: Boolean,
      default: false,
      index: true,
    },
    readAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

notificationSchema.index({ recipientRole: 1, customerId: 1, createdAt: -1 });
notificationSchema.index({ recipientRole: 1, customerId: 1, isRead: 1 });

export const Notification = mongoose.model("Notification", notificationSchema);
