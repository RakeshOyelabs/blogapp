import jwt from "jsonwebtoken";
import { COOKIE_NAME } from "../config/constants.js";

/**
 * Verifies JWT stored in the HTTP-only access_token cookie.
 */
export function verifyToken(req, res, next) {
  const token = req.cookies?.[COOKIE_NAME];

  if (!token) {
    return res.status(401).json({ message: "Authentication required. Please log in." });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return res.status(500).json({ message: "Server JWT configuration is missing." });
  }

  try {
    const decoded = jwt.verify(token, secret);
    req.user = {
      id: decoded.id,
      username: decoded.username,
    };
    return next();
  } catch {
    return res.status(403).json({ message: "Invalid or expired session. Please log in again." });
  }
}
