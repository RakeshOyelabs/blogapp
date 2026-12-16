export const CATEGORIES = [
  { key: "art", label: "Art" },
  { key: "science", label: "Science" },
  { key: "technology", label: "Technology" },
  { key: "cinema", label: "Cinema" },
  { key: "design", label: "Design" },
  { key: "food", label: "Food" },
];

const rawApiUrl = (import.meta.env.VITE_API_URL || "").trim().replace(/\/+$/, "");
const API_ORIGIN = rawApiUrl.endsWith("/api") ? rawApiUrl.slice(0, -4) : rawApiUrl;

export function resolveImageUrl(image, category = "") {
  if (!image) {
    return category ? `/images/${category.toLowerCase()}.svg` : "/images/default-post.svg";
  }
  if (
    image.startsWith("http://") ||
    image.startsWith("https://") ||
    image.startsWith("data:") ||
    image.startsWith("/images/")
  ) {
    return image;
  }
  if (image.startsWith("/uploads/")) {
    return API_ORIGIN ? `${API_ORIGIN}${image}` : image;
  }
  return API_ORIGIN ? `${API_ORIGIN}/uploads/${image}` : `/uploads/${image}`;
}

export function formatRelativeDate(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";

  const diffSeconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (diffSeconds < 60) return "just now";

  const intervals = [
    { label: "year", seconds: 31536000 },
    { label: "month", seconds: 2592000 },
    { label: "week", seconds: 604800 },
    { label: "day", seconds: 86400 },
    { label: "hour", seconds: 3600 },
    { label: "minute", seconds: 60 },
  ];

  for (const interval of intervals) {
    const count = Math.floor(diffSeconds / interval.seconds);
    if (count >= 1) {
      return `${count} ${interval.label}${count > 1 ? "s" : ""} ago`;
    }
  }
  return "just now";
}

export function formatFullDate(dateString) {
  if (!dateString) return "";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export function getInitials(name) {
  if (!name) return "LB";
  return name.slice(0, 2).toUpperCase();
}
