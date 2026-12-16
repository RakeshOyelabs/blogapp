import fs from "fs/promises";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import pool from "../config/db.js";
import { COOKIE_NAME } from "../config/constants.js";
import {
  isValidEmail,
  isValidImageReference,
  isValidUsername,
  sanitizePlainText,
} from "../utils/sanitize.js";

function getCookieOptions() {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    sameSite: isProd ? "none" : "lax",
    secure: isProd,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: "/",
  };
}

async function cleanupUploadedFile(file) {
  if (!file?.path) return;
  try {
    await fs.unlink(file.path);
  } catch {
    // Ignore missing file on disk
  }
}

export async function register(req, res, next) {
  try {
    const username = sanitizePlainText(req.body?.username);
    const email = sanitizePlainText(req.body?.email).toLowerCase();
    const password = typeof req.body?.password === "string" ? req.body.password : "";
    const uploadedImage = req.file ? `/uploads/${req.file.filename}` : "";
    const profileImage = uploadedImage || sanitizePlainText(req.body?.profile_image || "");

    if (!isValidUsername(username)) {
      await cleanupUploadedFile(req.file);
      return res.status(400).json({
        message: "Username must be 3–30 characters and contain only letters, numbers, dots, underscores, or hyphens.",
      });
    }

    if (!isValidEmail(email)) {
      await cleanupUploadedFile(req.file);
      return res.status(400).json({ message: "Please provide a valid email address." });
    }

    if (password.length < 6 || password.length > 128) {
      await cleanupUploadedFile(req.file);
      return res.status(400).json({ message: "Password must be between 6 and 128 characters." });
    }

    if (profileImage && !isValidImageReference(profileImage)) {
      await cleanupUploadedFile(req.file);
      return res.status(400).json({ message: "Invalid profile image reference." });
    }

    const [existing] = await pool.query(
      "SELECT id, email, username FROM users WHERE email = ? OR username = ? LIMIT 1",
      [email, username]
    );

    if (existing.length > 0) {
      await cleanupUploadedFile(req.file);
      const conflictField = existing[0].email === email ? "Email" : "Username";
      return res.status(409).json({ message: `${conflictField} is already registered.` });
    }

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const [result] = await pool.query(
      "INSERT INTO users (username, email, password, profile_image) VALUES (?, ?, ?, ?)",
      [username, email, hashedPassword, profileImage || null]
    );

    return res.status(201).json({
      message: "Account created successfully.",
      user: {
        id: result.insertId,
        username,
        email,
        profile_image: profileImage || null,
      },
    });
  } catch (err) {
    await cleanupUploadedFile(req.file);
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const email = sanitizePlainText(req.body?.email).toLowerCase();
    const password = typeof req.body?.password === "string" ? req.body.password : "";

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({ message: "Email and password are required." });
    }

    const [rows] = await pool.query(
      "SELECT id, username, email, password, profile_image, created_at FROM users WHERE email = ? LIMIT 1",
      [email]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const user = rows[0];
    const isPasswordCorrect = await bcrypt.compare(password, user.password);

    if (!isPasswordCorrect) {
      return res.status(401).json({ message: "Invalid email or password." });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res.status(500).json({ message: "Server JWT configuration is missing." });
    }

    const token = jwt.sign(
      { id: user.id, username: user.username },
      secret,
      { expiresIn: process.env.JWT_EXPIRES_IN || "7d" }
    );

    const { password: _removed, ...safeUser } = user;

    return res
      .cookie(COOKIE_NAME, token, getCookieOptions())
      .status(200)
      .json(safeUser);
  } catch (err) {
    await cleanupUploadedFile(req.file);
    return next(err);
  }
}

export function logout(_req, res) {
  const { maxAge: _maxAge, ...clearOpts } = getCookieOptions();
  return res
    .clearCookie(COOKIE_NAME, clearOpts)
    .status(200)
    .json({ message: "User has been logged out." });
}

export async function getMe(req, res, next) {
  try {
    const [rows] = await pool.query(
      "SELECT id, username, email, profile_image, created_at FROM users WHERE id = ? LIMIT 1",
      [req.user.id]
    );

    if (rows.length === 0) {
      return res.status(401).json({ message: "User account no longer exists." });
    }

    return res.status(200).json(rows[0]);
  } catch (err) {
    await cleanupUploadedFile(req.file);
    return next(err);
  }
}
