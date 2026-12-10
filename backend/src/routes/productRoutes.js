import express from "express";
import * as productController from "../controllers/productController.js";
import { validate } from "../middleware/validateMiddleware.js";
import { productSlugParamSchema, publicProductsQuerySchema } from "../validators/productValidator.js";

const router = express.Router();

router.get("/", validate(publicProductsQuerySchema), productController.listPublicProducts);
router.get("/:slug", validate(productSlugParamSchema), productController.getPublicProduct);

export default router;
