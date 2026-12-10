import express from "express";
import * as systemController from "../controllers/systemController.js";
import { validate } from "../middleware/validateMiddleware.js";
import { contentSlugParamSchema } from "../validators/contentValidator.js";

const router = express.Router();

router.get("/:slug", validate(contentSlugParamSchema), systemController.getPublicContentPage);

export default router;
