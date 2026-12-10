import { AppError } from "../utils/AppError.js";

export const validate = (schemas = {}) => (req, _res, next) => {
  const validated = {};
  const details = [];

  for (const part of ["params", "query", "body"]) {
    const schema = schemas[part];
    if (!schema) continue;

    const result = schema.safeParse(req[part] ?? {});
    if (!result.success) {
      for (const issue of result.error.issues) {
        details.push({
          location: part,
          field: issue.path.join("."),
          message: issue.message,
        });
      }
    } else {
      validated[part] = result.data;
    }
  }

  if (details.length > 0) {
    return next(new AppError("Validation failed", 400, "VALIDATION_ERROR", details));
  }

  if (validated.body !== undefined) {
    req.body = validated.body;
  }
  if (validated.params !== undefined) {
    req.params = validated.params;
  }
  req.validated = validated;
  return next();
};
