import fs from "fs/promises";
import path from "path";
import pool from "../config/db.js";
import { CATEGORIES } from "../config/constants.js";
import { UPLOADS_DIR } from "../middleware/upload.js";
import {
  isValidImageReference,
  sanitizeArticleHtml,
  sanitizePlainText,
} from "../utils/sanitize.js";

function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

async function removeLocalUploadIfUnused(imageUrl) {
  if (!imageUrl || typeof imageUrl !== "string" || !imageUrl.startsWith("/uploads/")) {
    return;
  }
  const filename = path.basename(imageUrl);
  const fullPath = path.resolve(UPLOADS_DIR, filename);
  if (!fullPath.startsWith(UPLOADS_DIR + path.sep)) {
    return;
  }
  try {
    await fs.unlink(fullPath);
  } catch {
    // Ignore missing files on disk
  }
}

function validatePostPayload(body) {
  const title = sanitizePlainText(body?.title);
  const rawDescription = sanitizePlainText(body?.description);
  const content = sanitizeArticleHtml(body?.content);
  const category = sanitizePlainText(body?.category).toLowerCase();
  const image = typeof body?.image === "string" ? body.image.trim() : "";

  if (title.length < 3 || title.length > 255) {
    return { error: "Title must be between 3 and 255 characters." };
  }

  const plainContent = sanitizePlainText(content);
  if (plainContent.length < 10) {
    return { error: "Article content must be at least 10 characters." };
  }

  const description =
    rawDescription ||
    (plainContent.length > 240 ? `${plainContent.slice(0, 237).trim()}...` : plainContent);

  if (description.length < 10 || description.length > 1000) {
    return { error: "Description must be between 10 and 1000 characters." };
  }

  if (!CATEGORIES.includes(category)) {
    return { error: `Category must be one of: ${CATEGORIES.join(", ")}.` };
  }

  if (image && !isValidImageReference(image)) {
    return { error: "Invalid featured image URL or path." };
  }

  return {
    data: {
      title,
      description,
      content,
      category,
      image: image || null,
    },
  };
}

export async function getPosts(req, res, next) {
  try {
    const cat = typeof req.query.cat === "string" ? req.query.cat.trim().toLowerCase() : "";
    const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
    const limitParam = parsePositiveInt(req.query.limit);
    const limit = limitParam ? Math.min(limitParam, 50) : 50;

    if (cat && !CATEGORIES.includes(cat)) {
      return res.status(200).json([]);
    }

    const conditions = [];
    const params = [];

    if (cat) {
      conditions.push("p.category = ?");
      params.push(cat);
    }

    if (search) {
      conditions.push("(p.title LIKE ? OR p.description LIKE ?)");
      const likeTerm = `%${search}%`;
      params.push(likeTerm, likeTerm);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";

    const sql = `
      SELECT
        p.id,
        p.title,
        p.description,
        p.content,
        p.image,
        p.category,
        p.user_id,
        p.created_at,
        p.updated_at,
        u.username AS author,
        u.profile_image AS author_image
      FROM posts p
      INNER JOIN users u ON p.user_id = u.id
      ${whereClause}
      ORDER BY p.created_at DESC, p.id DESC
      LIMIT ?
    `;

    params.push(limit);

    const [rows] = await pool.query(sql, params);
    return res.status(200).json(rows);
  } catch (err) {
    return next(err);
  }
}

export async function getRecommendedPosts(req, res, next) {
  try {
    const cat = typeof req.query.cat === "string" ? req.query.cat.trim().toLowerCase() : "";
    const excludeId = parsePositiveInt(req.query.excludeId) || 0;
    const limit = Math.min(parsePositiveInt(req.query.limit) || 4, 10);

    let rows = [];

    if (cat && CATEGORIES.includes(cat)) {
      const [sameCatRows] = await pool.query(
        `
          SELECT
            p.id,
            p.title,
            p.description,
            p.image,
            p.category,
            p.user_id,
            p.created_at,
            u.username AS author
          FROM posts p
          INNER JOIN users u ON p.user_id = u.id
          WHERE p.category = ? AND p.id != ?
          ORDER BY p.created_at DESC, p.id DESC
          LIMIT ?
        `,
        [cat, excludeId, limit]
      );
      rows = sameCatRows;
    }

    if (rows.length < limit) {
      const remaining = limit - rows.length;
      const excludedIds = [excludeId, ...rows.map((r) => r.id)];
      const placeholders = excludedIds.map(() => "?").join(", ");

      const [fallbackRows] = await pool.query(
        `
          SELECT
            p.id,
            p.title,
            p.description,
            p.image,
            p.category,
            p.user_id,
            p.created_at,
            u.username AS author
          FROM posts p
          INNER JOIN users u ON p.user_id = u.id
          WHERE p.id NOT IN (${placeholders})
          ORDER BY p.created_at DESC, p.id DESC
          LIMIT ?
        `,
        [...excludedIds, remaining]
      );

      rows = [...rows, ...fallbackRows];
    }

    return res.status(200).json(rows);
  } catch (err) {
    return next(err);
  }
}

export async function getPost(req, res, next) {
  try {
    const postId = parsePositiveInt(req.params.id);
    if (!postId) {
      return res.status(400).json({ message: "Invalid post ID." });
    }

    const [rows] = await pool.query(
      `
        SELECT
          p.id,
          p.title,
          p.description,
          p.content,
          p.image,
          p.category,
          p.user_id,
          p.created_at,
          p.updated_at,
          u.username AS author,
          u.profile_image AS author_image
        FROM posts p
        INNER JOIN users u ON p.user_id = u.id
        WHERE p.id = ?
        LIMIT 1
      `,
      [postId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ message: "Post not found." });
    }

    return res.status(200).json(rows[0]);
  } catch (err) {
    return next(err);
  }
}

export async function addPost(req, res, next) {
  try {
    const { data, error } = validatePostPayload(req.body);
    if (error) {
      return res.status(400).json({ message: error });
    }

    const [result] = await pool.query(
      `
        INSERT INTO posts (title, description, content, image, category, user_id)
        VALUES (?, ?, ?, ?, ?, ?)
      `,
      [data.title, data.description, data.content, data.image, data.category, req.user.id]
    );

    const [created] = await pool.query(
      `
        SELECT
          p.*,
          u.username AS author,
          u.profile_image AS author_image
        FROM posts p
        INNER JOIN users u ON p.user_id = u.id
        WHERE p.id = ?
        LIMIT 1
      `,
      [result.insertId]
    );

    return res.status(201).json(created[0]);
  } catch (err) {
    return next(err);
  }
}

export async function updatePost(req, res, next) {
  try {
    const postId = parsePositiveInt(req.params.id);
    if (!postId) {
      return res.status(400).json({ message: "Invalid post ID." });
    }

    const [existingRows] = await pool.query(
      "SELECT id, user_id, image FROM posts WHERE id = ? LIMIT 1",
      [postId]
    );

    if (existingRows.length === 0) {
      return res.status(404).json({ message: "Post not found." });
    }

    const existingPost = existingRows[0];
    if (existingPost.user_id !== req.user.id) {
      return res.status(403).json({ message: "You can only edit your own posts." });
    }

    const { data, error } = validatePostPayload(req.body);
    if (error) {
      return res.status(400).json({ message: error });
    }

    const hasExplicitImageField = Object.prototype.hasOwnProperty.call(req.body || {}, "image");
    const nextImage = hasExplicitImageField ? data.image : existingPost.image;

    await pool.query(
      `
        UPDATE posts
        SET title = ?, description = ?, content = ?, image = ?, category = ?
        WHERE id = ? AND user_id = ?
      `,
      [data.title, data.description, data.content, nextImage, data.category, postId, req.user.id]
    );

    if (existingPost.image && nextImage !== existingPost.image) {
      await removeLocalUploadIfUnused(existingPost.image);
    }

    const [updatedRows] = await pool.query(
      `
        SELECT
          p.*,
          u.username AS author,
          u.profile_image AS author_image
        FROM posts p
        INNER JOIN users u ON p.user_id = u.id
        WHERE p.id = ?
        LIMIT 1
      `,
      [postId]
    );

    return res.status(200).json(updatedRows[0]);
  } catch (err) {
    return next(err);
  }
}

export async function deletePost(req, res, next) {
  try {
    const postId = parsePositiveInt(req.params.id);
    if (!postId) {
      return res.status(400).json({ message: "Invalid post ID." });
    }

    const [existingRows] = await pool.query(
      "SELECT id, user_id, image FROM posts WHERE id = ? LIMIT 1",
      [postId]
    );

    if (existingRows.length === 0) {
      return res.status(404).json({ message: "Post not found." });
    }

    const existingPost = existingRows[0];
    if (existingPost.user_id !== req.user.id) {
      return res.status(403).json({ message: "You can only delete your own posts." });
    }

    await pool.query("DELETE FROM posts WHERE id = ? AND user_id = ?", [postId, req.user.id]);
    await removeLocalUploadIfUnused(existingPost.image);

    return res.status(200).json({ message: "Post has been deleted." });
  } catch (err) {
    return next(err);
  }
}
