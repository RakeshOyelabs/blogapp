import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const CLIENT_DIST_DIR = path.resolve(__dirname, "../client/dist");
const CLIENT_INDEX_FILE = path.join(CLIENT_DIST_DIR, "index.html");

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
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "blob:", "https:", "http:"],
        connectSrc: ["'self'", ...allowedOrigins],
      },
    },
  })
);

app.use(
  cors((req, callback) => {
    const origin = req.header("Origin");
    if (!origin) {
      return callback(null, { origin: true, credentials: true });
    }
    const normalized = origin.replace(/\/+$/, "");
    const reqHost = req.header("X-Forwarded-Host") || req.header("Host");
    const isSameHost =
      reqHost &&
      (normalized === `https://${reqHost}` || normalized === `http://${reqHost}`);

    if (isSameHost || allowedOrigins.includes(normalized)) {
      return callback(null, { origin: true, credentials: true });
    }
    return callback(new Error("Not allowed by CORS"));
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

if (fs.existsSync(CLIENT_INDEX_FILE)) {
  app.use(express.static(CLIENT_DIST_DIR));
  app.get("*", (req, res, next) => {
    if (req.path.startsWith("/api") || req.path.startsWith("/uploads")) {
      return next();
    }
    return res.sendFile(CLIENT_INDEX_FILE);
  });
}

app.use(errorHandler);

if (process.env.NODE_ENV !== "test") {
  app.listen(PORT, async () => {
    console.log(`Oyelabs Blog API listening on http://localhost:${PORT}`);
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
