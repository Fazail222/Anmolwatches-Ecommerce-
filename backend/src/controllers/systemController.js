import * as settingsService from "../services/settingsService.js";
import * as dashboardService from "../services/dashboardService.js";
import * as contentService from "../services/contentService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getPublicSettings = asyncHandler(async (_req, res) => {
  const settings = await settingsService.getPublicSettings();
  res.status(200).json({ success: true, data: settings });
});

export const getAdminSettings = asyncHandler(async (_req, res) => {
  const settings = await settingsService.getOrCreateSettings();
  res.status(200).json({ success: true, data: settings });
});

export const updateAdminSettings = asyncHandler(async (req, res) => {
  const settings = await settingsService.updateSettings(req.body);
  res.status(200).json({ success: true, data: settings });
});

export const getAdminDashboard = asyncHandler(async (_req, res) => {
  const metrics = await dashboardService.getDashboardMetrics();
  res.status(200).json({ success: true, data: metrics });
});

export const getPublicContentPage = asyncHandler(async (req, res) => {
  const page = await contentService.getPublishedContentPage(req.params.slug);
  res.status(200).json({ success: true, data: page });
});

export const listAdminContentPages = asyncHandler(async (_req, res) => {
  const pages = await contentService.listAdminContentPages();
  res.status(200).json({ success: true, data: pages });
});

export const upsertAdminContentPage = asyncHandler(async (req, res) => {
  const page = await contentService.upsertContentPage(req.params.slug, req.body);
  res.status(200).json({ success: true, data: page });
});
