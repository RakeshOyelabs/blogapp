import sanitizeHtml from "sanitize-html";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const USERNAME_REGEX = /^[a-zA-Z0-9_.-]{3,30}$/;

/**
 * Sanitizes rich HTML article content while preserving safe formatting tags.
 */
export function sanitizeArticleHtml(dirtyHtml) {
  if (typeof dirtyHtml !== "string") return "";
  return sanitizeHtml(dirtyHtml, {
    allowedTags: [
      "p",
      "br",
      "strong",
      "b",
      "em",
      "i",
      "u",
      "s",
      "blockquote",
      "h2",
      "h3",
      "h4",
      "ul",
      "ol",
      "li",
      "code",
      "pre",
      "a",
    ],
    allowedAttributes: {
      a: ["href", "target", "rel"],
    },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: {
      a: sanitizeHtml.simpleTransform("a", {
        rel: "noopener noreferrer",
        target: "_blank",
      }),
    },
  }).trim();
}

/**
 * Strips all HTML tags and trims plain text inputs (title, description, username).
 */
export function sanitizePlainText(input) {
  if (typeof input !== "string") return "";
  return sanitizeHtml(input, { allowedTags: [], allowedAttributes: {} }).trim();
}

export function isValidEmail(email) {
  return typeof email === "string" && EMAIL_REGEX.test(email.trim());
}

export function isValidUsername(username) {
  return typeof username === "string" && USERNAME_REGEX.test(username.trim());
}

export function isValidImageReference(image) {
  if (!image) return true;
  if (typeof image !== "string") return false;
  const trimmed = image.trim();
  if (trimmed.length > 500) return false;
  return (
    trimmed.startsWith("/uploads/") ||
    trimmed.startsWith("/images/") ||
    /^https?:\/\//i.test(trimmed) ||
    /^[a-zA-Z0-9._-]+$/.test(trimmed)
  );
}
