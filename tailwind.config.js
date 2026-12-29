/** @type {import('tailwindcss').Config} */

// Màu lấy từ design token (app/tokens.css, sinh từ design/tokens.json).
// Token ghi dạng kênh RGB nên vẫn dùng được độ trong suốt: bg-overlay/80, ring-brand/20…
const tokenColor = (name) => `rgb(var(--color-${name}) / <alpha-value>)`;
const SEMANTIC_COLORS = [
  'primary', 'primary-hover', 'primary-active', 'primary-soft', 'primary-strong', 'primary-foreground',
  'brand', 'brand-foreground', 'brand-subtle', 'accent', 'sky',
  'canvas', 'surface', 'surface-hover', 'surface-muted', 'overlay',
  'fg', 'fg-secondary', 'fg-muted', 'fg-subtle', 'on-overlay', 'on-overlay-muted',
  'line', 'line-strong', 'warning', 'warning-soft', 'warning-foreground',
  'success', 'success-hover', 'success-soft', 'success-strong', 'success-foreground',
  'sidebar', 'sidebar-hover', 'sidebar-fg', 'sidebar-muted', 'sidebar-line', 'chart-violet',
  'glass-canvas', 'glass-shell', 'glass-card', 'glass-card-warm', 'glass-border',
  'glass-ink', 'glass-secondary', 'glass-muted',
  'glass-dark', 'glass-dark-card', 'glass-dark-fg',
  'glass-gold', 'glass-gold-strong', 'glass-sage',
];

module.exports = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}', './data/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: Object.fromEntries(SEMANTIC_COLORS.map((n) => [n, tokenColor(n)])),
      fontFamily: { sans: 'var(--primitive-font-sans)' },
      borderRadius: {
        control: 'var(--radius-control)',
        panel: 'var(--radius-panel)',
        card: 'var(--radius-card)',
      },
      boxShadow: {
        glow: '0 0 20px rgb(var(--color-primary) / 0.8)', // nút hotspot trong ảnh 360°
        'glow-sm': '0 0 10px rgb(var(--color-primary))', // chấm đang chọn trên sơ đồ
      },
      transitionDuration: {
        fast: 'var(--motion-fast)',
        normal: 'var(--motion-normal)',
        slow: 'var(--motion-slow)',
      },
      spacing: {
        touch: 'var(--primitive-size-touch)',
        hud: 'var(--hud-button-size)',
      },
    },
  },
  plugins: [],
};
