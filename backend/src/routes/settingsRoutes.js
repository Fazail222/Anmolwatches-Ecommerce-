import express from "express";
import * as systemController from "../controllers/systemController.js";

const router = express.Router();

router.get("/public", systemController.getPublicSettings);

export default router;
