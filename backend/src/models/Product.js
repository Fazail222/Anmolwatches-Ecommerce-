import mongoose from "mongoose";

const productImageSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    publicId: { type: String, default: "", trim: true },
    alt: { type: String, default: "", trim: true, maxlength: 200 },
    sortOrder: { type: Number, default: 0 },
  },
  { _id: true }
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
      minlength: 2,
      maxlength: 160,
    },
    slug: {
      type: String,
      required: [true, "Product slug is required"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    sku: {
      type: String,
      required: [true, "SKU is required"],
      unique: true,
      uppercase: true,
      trim: true,
    },
    description: {
      type: String,
      required: [true, "Product description is required"],
      trim: true,
      maxlength: 5000,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "Category is required"],
    },
    brand: {
      type: String,
      default: "",
      trim: true,
      maxlength: 80,
    },
    images: {
      type: [productImageSchema],
      default: [],
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
    },
    salePrice: {
      type: Number,
      default: null,
      validate: {
        validator(value) {
          if (value === null || value === undefined) return true;
          return value >= 0 && value < this.price;
        },
        message: "Sale price must be non-negative and lower than regular price",
      },
    },
    stock: {
      type: Number,
      required: true,
      default: 0,
      min: [0, "Stock cannot be negative"],
      validate: {
        validator: Number.isInteger,
        message: "Stock must be an integer",
      },
    },
    specifications: {
      movement: { type: String, default: "", trim: true },
      strapMaterial: { type: String, default: "", trim: true },
      caseMaterial: { type: String, default: "", trim: true },
      dialColor: { type: String, default: "", trim: true },
      caseSize: { type: String, default: "", trim: true },
      waterResistance: { type: String, default: "", trim: true },
    },
    warranty: {
      type: String,
      default: "",
      trim: true,
      maxlength: 300,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isPublished: {
      type: Boolean,
      default: false,
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
    seo: {
      title: { type: String, default: "", trim: true, maxlength: 160 },
      description: { type: String, default: "", trim: true, maxlength: 320 },
    },
    lowStockThreshold: {
      type: Number,
      default: null,
      min: [0, "Low stock threshold cannot be negative"],
      validate: {
        validator: (v) => v === null || v === undefined || Number.isInteger(v),
        message: "Low stock threshold must be an integer",
      },
    },
    salesCount: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

productSchema.pre("validate", function ensurePublishedRequirements() {
  if (this.isPublished && !this.isArchived) {
    if (!Array.isArray(this.images) || this.images.length === 0) {
      this.invalidate("images", "A published product must have at least one image");
    }
  }
});

productSchema.index({ isPublished: 1, isArchived: 1, categoryId: 1 });
productSchema.index({ isPublished: 1, isArchived: 1, createdAt: -1 });
productSchema.index({ isPublished: 1, isArchived: 1, isFeatured: 1 });
productSchema.index({ isPublished: 1, isArchived: 1, brand: 1 });
productSchema.index({ name: "text", brand: "text", description: "text", sku: "text" });

export const Product = mongoose.model("Product", productSchema);
