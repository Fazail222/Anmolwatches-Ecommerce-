import * as inventoryService from "../services/inventoryService.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const listInventory = asyncHandler(async (req, res) => {
  const { items, defaultLowStockThreshold, meta } = await inventoryService.listInventory(
    req.validated?.query || req.query
  );
  res.status(200).json({
    success: true,
    data: items,
    meta: { ...meta, defaultLowStockThreshold },
  });
});

export const adjustStock = asyncHandler(async (req, res) => {
  const result = await inventoryService.adjustStock(req.params.productId, req.body, req.admin._id);
  res.status(200).json({ success: true, data: result });
});

export const listInventoryLogs = asyncHandler(async (req, res) => {
  const { logs, meta } = await inventoryService.listInventoryLogs(
    req.validated?.query || req.query
  );
  res.status(200).json({ success: true, data: logs, meta });
});
