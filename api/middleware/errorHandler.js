import multer from "multer";

export function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === "LIMIT_FILE_SIZE") {
      return res.status(400).json({ message: "Image size must not exceed 5 MB." });
    }
    return res.status(400).json({ message: err.message || "Invalid file upload." });
  }

  if (err?.type === "entity.parse.failed") {
    return res.status(400).json({ message: "Malformed JSON request body." });
  }

  if (err?.code === "ECONNREFUSED" || err?.code === "ER_ACCESS_DENIED_ERROR" || err?.code === "ER_BAD_DB_ERROR") {
    return res.status(503).json({
      message: "Database is unavailable. Please verify MySQL is running and configured in api/.env.",
    });
  }

  console.error("[API Error]", err);
  const status = err?.statusCode || 500;
  const message =
    process.env.NODE_ENV === "production" && status === 500
      ? "An unexpected server error occurred."
      : err?.message || "An unexpected server error occurred.";

  return res.status(status).json({ message });
}
