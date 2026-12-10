import * as productService from "../services/productService.js";
import * as uploadService from "../services/uploadService.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/AppError.js";
import { attachImagesJsonSchema } from "../validators/productValidator.js";

export const listPublicProducts = asyncHandler(async (req, res) => {
  const { products, meta } = await productService.listPublicProducts(
    req.validated?.query || req.query
  );
  res.status(200).json({ success: true, data: products, meta });
});

export const getPublicProduct = asyncHandler(async (req, res) => {
  const product = await productService.getPublicProductBySlug(req.params.slug);
  res.status(200).json({ success: true, data: product });
});

export const listAdminProducts = asyncHandler(async (req, res) => {
  const { products, meta } = await productService.listAdminProducts(
    req.validated?.query || req.query
  );
  res.status(200).json({ success: true, data: products, meta });
});

export const getAdminProduct = asyncHandler(async (req, res) => {
  const product = await productService.getAdminProductById(req.params.id);
  res.status(200).json({ success: true, data: product });
});

export const createProduct = asyncHandler(async (req, res) => {
  const product = await productService.createProduct(req.body, req.admin._id);
  res.status(201).json({ success: true, data: product });
});

export const updateProduct = asyncHandler(async (req, res) => {
  const product = await productService.updateProduct(req.params.id, req.body);
  res.status(200).json({ success: true, data: product });
});

export const deleteOrArchiveProduct = asyncHandler(async (req, res) => {
  const result = await productService.deleteOrArchiveProduct(req.params.id);
  res.status(200).json({ success: true, data: result });
});

export const uploadCloudinaryImages = asyncHandler(async (req, res) => {
  const files = Array.isArray(req.files) ? req.files : [];
  if (files.length === 0) {
    throw new AppError("Please select at least one image file to upload", 400, "NO_FILES_PROVIDED");
  }

  const uploaded = await Promise.all(
    files.map((file) =>
      uploadService.uploadImageBuffer(file.buffer, { folder: "anmol-watches/products" })
    )
  );

  res.status(200).json({ success: true, data: uploaded });
});

export const attachProductImages = asyncHandler(async (req, res) => {
  const files = Array.isArray(req.files) ? req.files : [];
  let imagesJson = [];

  if (files.length === 0) {
    const parsed = attachImagesJsonSchema.body.safeParse(req.body || {});
    if (!parsed.success) {
      throw new AppError(
        "Provide multipart image files ('images') or a valid JSON { images: [...] } payload",
        400,
        "VALIDATION_ERROR",
        parsed.error.issues.map((i) => ({ field: i.path.join("."), message: i.message }))
      );
    }
    imagesJson = parsed.data.images;
  }

  const images = await productService.attachProductImages(req.params.id, { files, imagesJson });
  res.status(200).json({ success: true, data: images });
});

export const reorderProductImages = asyncHandler(async (req, res) => {
  const images = await productService.reorderProductImages(req.params.id, req.body.imageIds);
  res.status(200).json({ success: true, data: images });
});
