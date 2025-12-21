/** Predefined expense categories, each with an icon + accent for the UI. */
export const CATEGORIES = [
  { name: "Food", icon: "fa-utensils" },
  { name: "Transport", icon: "fa-bus" },
  { name: "Shopping", icon: "fa-bag-shopping" },
  { name: "Bills", icon: "fa-file-invoice-dollar" },
  { name: "Entertainment", icon: "fa-film" },
  { name: "Health", icon: "fa-heart-pulse" },
  { name: "Education", icon: "fa-graduation-cap" },
  { name: "Travel", icon: "fa-plane" },
  { name: "Other", icon: "fa-shapes" },
];

const CATEGORY_ICON_MAP = CATEGORIES.reduce((map, category) => {
  map[category.name] = category.icon;
  return map;
}, {});

/** Returns a Font Awesome icon class for a given category name. */
export function iconForCategory(categoryName) {
  return CATEGORY_ICON_MAP[categoryName] || "fa-shapes";
}

/** Formats an ISO date string ("2026-08-01") into a short readable label. */
export function formatDate(isoDateString) {
  if (!isoDateString) return "—";
  const [year, month, day] = isoDateString.split("-").map(Number);
  const date = new Date(year, (month || 1) - 1, day || 1);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Generates a reasonably unique id without relying on external libraries. */
export function generateId() {
  const randomPart = Math.random().toString(36).slice(2, 10);
  const timePart = Date.now().toString(36);
  return `exp_${timePart}_${randomPart}`;
}

/** Returns a debounced version of fn that waits `delay` ms between calls. */
export function debounce(fn, delay = 200) {
  let timerId;
  return function debounced(...args) {
    clearTimeout(timerId);
    timerId = setTimeout(() => fn.apply(this, args), delay);
  };
}

/** Clamps a number between min and max. */
export function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

/** Capitalizes the first letter of a string. */
export function capitalize(text) {
  if (typeof text !== "string" || text.length === 0) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Today as an ISO date string (YYYY-MM-DD), matching <input type="date">. */
export function todayIso() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}
