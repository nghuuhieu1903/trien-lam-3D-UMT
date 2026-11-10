// Lớp CSS dùng chung cho trang quản trị (chỉ dùng token, không viết mã màu).
export const focusRing = 'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand';
export const inputCls = `w-full min-h-touch rounded-control border border-line-strong bg-surface px-3 py-2 text-fg placeholder:text-fg-subtle ${focusRing}`;
export const btnPrimary = `inline-flex min-h-touch items-center justify-center rounded-control bg-primary px-5 font-bold text-primary-foreground transition-colors duration-fast hover:bg-primary-hover active:bg-primary-active disabled:opacity-50 ${focusRing}`;
export const btnSecondary = `inline-flex min-h-touch items-center justify-center rounded-control border border-line-strong bg-surface px-5 font-semibold text-fg transition-colors duration-fast hover:bg-surface-hover disabled:opacity-50 ${focusRing}`;
export const btnDanger = `inline-flex min-h-touch items-center justify-center rounded-control border border-warning bg-surface px-5 font-semibold text-warning-foreground transition-colors duration-fast hover:bg-warning-soft disabled:opacity-50 ${focusRing}`;
