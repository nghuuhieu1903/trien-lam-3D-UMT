/*
 * Đọc design token (CSS variables trong app/tokens.css) từ JavaScript.
 * Dùng cho những chỗ không viết được class Tailwind: màu vật liệu three.js, inline style gradient…
 */

/** Giá trị thô của một CSS variable, ví dụ cssVar('--color-brand') → "30 55 108" */
export const cssVar = (name) =>
  typeof window === 'undefined' ? '' : getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** Token màu dạng kênh "r g b" → "#rrggbb" (cho three.js). fallback dùng khi chưa nạp CSS. */
export const tokenHex = (name, fallback) => {
  const parts = cssVar(`--color-${name}`).split(/\s+/).map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return fallback;
  return `#${parts.map((n) => n.toString(16).padStart(2, '0')).join('')}`;
};

/** Màu token dùng trực tiếp trong CSS, có độ trong suốt tuỳ chọn */
export const tokenRgb = (name, alpha) =>
  alpha == null ? `rgb(var(--color-${name}))` : `rgb(var(--color-${name}) / ${alpha})`;

/** Nền màn hình bản đồ (kiểu "bầu trời" của SIT) */
export const MAP_BACKDROP =
  'radial-gradient(circle at 50% 45%, rgb(var(--color-sky)) 0%, rgb(var(--color-accent)) 60%, rgb(var(--primitive-color-cyan-700)) 100%)';
