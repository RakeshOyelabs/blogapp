import express from "express";
import { uploadImage } from "../controllers/upload.js";
import { verifyToken } from "../middleware/auth.js";
import { uploadImageMiddleware } from "../middleware/upload.js";

const router = express.Router();

router.post("/", verifyToken, uploadImageMiddleware.single("file"), uploadImage);

export default router;
