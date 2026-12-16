import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import helmet from "helmet";
import dotenv from "dotenv";
import authRoutes from "./routes/auth.js";
import postRoutes from "./routes/posts.js";
import uploadRoutes from "./routes/upload.js";
import { checkDatabaseConnection } from "./config/db.js";
import { UPLOADS_DIR } from "./middleware/upload.js";
import { errorHandler } from "./middleware/errorHandler.js";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 8800;

app.set("trust proxy", 1);

const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:5173")
  .split(",")
  .map((url) => url.trim().replace(/\/+$/, ""))
  .filter(Boolean);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, "");
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);

app.use(express.json({ limit: "2mb" }));
app.use(cookieParser());
app.use("/uploads", express.static(UPLOADS_DIR));

app.get("/api/health", async (_req, res) => {
  try {
    await checkDatabaseConnection();
    return res.status(200).json({ status: "ok", database: "connected" });
  } catch (err) {
    return res.status(503).json({
      status: "degraded",
      database: "disconnected",
      message: err.message || err.code || "Unable to connect to MySQL server.",
    });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/upload", uploadRoutes);

app.use("/api", (_req, res) => {
  res.status(404).json({ message: "API endpoint not found." });
});

app.use(errorHandler);

if (process.env.NODE_ENV !== "test") {
  app.listen(PORT, async () => {
    console.log(`Lama Blog API listening on http://localhost:${PORT}`);
    try {
      await checkDatabaseConnection();
      console.log("MySQL connection verified.");
    } catch (err) {
      console.warn(
        `MySQL not connected yet (${err.code || err.message}). Update api/.env and start MySQL before querying.`
      );
    }
  });
}

export default app;
