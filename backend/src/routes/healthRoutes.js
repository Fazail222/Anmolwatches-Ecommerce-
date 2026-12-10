import express from "express";
import mongoose from "mongoose";

const router = express.Router();

router.get("/", (_req, res) => {
  const dbStates = ["disconnected", "connected", "connecting", "disconnecting"];
  res.status(200).json({
    success: true,
    data: {
      message: "Anmol Watches API is running",
      database: dbStates[mongoose.connection.readyState] || "unknown",
      timestamp: new Date().toISOString(),
    },
  });
});

export default router;
