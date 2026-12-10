import { AppError } from "../utils/AppError.js";
import { env } from "../config/env.js";

const notFound = (req, _res, next) => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, "ROUTE_NOT_FOUND"));
};

const formatMongoDuplicateError = (error) => {
  const fields = Object.keys(error.keyPattern || error.keyValue || {});
  const fieldList = fields.length > 0 ? fields.join(", ") : "field";
  return {
    statusCode: 409,
    code: "DUPLICATE_VALUE",
    message: `A record with this ${fieldList} already exists`,
    details: fields.map((field) => ({ field, message: `${field} must be unique` })),
  };
};

// eslint-disable-next-line no-unused-vars
const errorHandler = (error, _req, res, _next) => {
  let statusCode = error.statusCode || 500;
  let code = error.code || "INTERNAL_ERROR";
  let message = error.isOperational ? error.message : "An unexpected server error occurred";
  let details = Array.isArray(error.details) ? error.details : [];

  if (error.name === "ZodError") {
    statusCode = 400;
    code = "VALIDATION_ERROR";
    message = "Validation failed";
    details = (error.issues || []).map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    }));
  } else if (error.name === "ValidationError") {
    statusCode = 400;
    code = "VALIDATION_ERROR";
    message = "Validation failed";
    details = Object.values(error.errors || {}).map((err) => ({
      field: err.path,
      message: err.message,
    }));
  } else if (error.name === "CastError") {
    statusCode = 400;
    code = "INVALID_ID";
    message = `Invalid identifier format for ${error.path || "resource"}`;
    details = [{ field: error.path || "id", message }];
  } else if (error.code === 11000) {
    const dup = formatMongoDuplicateError(error);
    statusCode = dup.statusCode;
    code = dup.code;
    message = dup.message;
    details = dup.details;
  } else if (error.name === "MulterError") {
    statusCode = 400;
    code = "UPLOAD_ERROR";
    message = error.message || "File upload error";
  } else if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    statusCode = 400;
    code = "INVALID_JSON";
    message = "Malformed JSON request body";
  }

  if (!error.isOperational && statusCode >= 500 && !env.isTest) {
    console.error(`[ERROR] ${error.name || "Error"}: ${error.message}`);
  }

  res.status(statusCode).json({
    success: false,
    error: {
      code,
      message,
      details,
    },
  });
};

export { notFound, errorHandler };
