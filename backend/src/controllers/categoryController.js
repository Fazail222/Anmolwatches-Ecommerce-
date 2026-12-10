import * as categoryService from "../services/categoryService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const listPublicCategories = asyncHandler(async (_req, res) => {
  const categories = await categoryService.listPublicCategories();
  res.status(200).json({ success: true, data: categories });
});

export const listAdminCategories = asyncHandler(async (req, res) => {
  const { categories, meta } = await categoryService.listAdminCategories(
    req.validated?.query || req.query
  );
  res.status(200).json({ success: true, data: categories, meta });
});

export const createCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.createCategory(req.body);
  res.status(201).json({ success: true, data: category });
});

export const updateCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.updateCategory(req.params.id, req.body);
  res.status(200).json({ success: true, data: category });
});

export const deactivateCategory = asyncHandler(async (req, res) => {
  const category = await categoryService.deactivateCategory(req.params.id);
  res.status(200).json({ success: true, data: category });
});
