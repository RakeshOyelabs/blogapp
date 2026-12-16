import express from "express";
import { getMe, login, logout, register } from "../controllers/auth.js";
import { verifyToken } from "../middleware/auth.js";
import { uploadImageMiddleware } from "../middleware/upload.js";

const router = express.Router();

router.post("/register", uploadImageMiddleware.single("profile_image"), register);
router.post("/login", login);
router.post("/logout", logout);
router.get("/me", verifyToken, getMe);

export default router;
