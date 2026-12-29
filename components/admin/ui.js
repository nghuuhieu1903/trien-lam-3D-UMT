// Lớp CSS dùng chung cho trang quản trị, phong cách Dashboard V7 (chỉ dùng token, không viết mã màu).
export const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
export const inputCls = `w-full min-h-touch rounded-control border border-line-strong bg-surface px-3 py-2 text-fg placeholder:text-fg-subtle ${focusRing}`;
export const btnPrimary = `inline-flex min-h-touch items-center justify-center rounded-full bg-fg px-5 font-semibold text-surface transition-colors duration-fast hover:bg-fg-secondary active:translate-y-px disabled:opacity-50 ${focusRing}`;
export const btnSecondary = `inline-flex min-h-touch items-center justify-center rounded-full border border-line-strong bg-surface px-5 font-semibold text-fg transition-colors duration-fast hover:bg-surface-hover disabled:opacity-50 ${focusRing}`;
export const btnDanger = `inline-flex min-h-touch items-center justify-center rounded-full border border-warning bg-surface px-5 font-semibold text-warning-foreground transition-colors duration-fast hover:bg-warning-soft disabled:opacity-50 ${focusRing}`;
// Nhóm nút chọn một (segmented): vỏ ngoài + từng nút.
export const segmentedCls = 'admin-inset inline-flex rounded-full p-1';
export const segmentCls = (selected) =>
  `inline-flex items-center rounded-full px-3.5 font-semibold transition-colors duration-fast ${focusRing} ${
    selected ? 'bg-fg text-surface' : 'text-fg-muted hover:text-fg'
  }`;
