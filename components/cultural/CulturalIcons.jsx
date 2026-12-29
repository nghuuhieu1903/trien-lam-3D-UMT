'use client';

import React from 'react';

/**
 * Biểu tượng Hoa sen vàng – hồng cách điệu của Không gian Văn hóa Hồ Chí Minh (chỉ dùng semantic token).
 */
export function LotusUncleHoBadge({ className = 'w-8 h-8' }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="20"
        cy="20"
        r="18"
        className="fill-primary/15 stroke-primary/40"
        strokeWidth="1.2"
      />
      {/* Cánh sen hai bên */}
      <path
        d="M20 29C13.5 28.4 9 23.6 9.6 17.5C13.6 18.2 17.2 21.6 20 29Z"
        className="fill-primary/65"
      />
      <path
        d="M20 29C26.5 28.4 31 23.6 30.4 17.5C26.4 18.2 22.8 21.6 20 29Z"
        className="fill-primary/65"
      />
      {/* Cánh sen lớp giữa */}
      <path
        d="M20 29.5C15.2 26.8 13.2 20.5 14.8 13.8C17.9 16.4 19.6 21.4 20 29.5Z"
        className="fill-primary/85"
      />
      <path
        d="M20 29.5C24.8 26.8 26.8 20.5 25.2 13.8C22.1 16.4 20.4 21.4 20 29.5Z"
        className="fill-primary/85"
      />
      {/* Cánh sen trung tâm */}
      <path
        d="M20 9.5C23.4 14.8 23.9 22.2 20 29.8C16.1 22.2 16.6 14.8 20 9.5Z"
        className="fill-primary"
      />
      {/* Ngôi sao vàng tâm sen */}
      <path
        d="M20 15.2L21.05 17.45L23.5 17.78L21.7 19.48L22.15 21.9L20 20.72L17.85 21.9L18.3 19.48L16.5 17.78L18.95 17.45L20 15.2Z"
        className="fill-glass-gold"
      />
      {/* Đài sen vàng ánh kim */}
      <path
        d="M12.5 30.6C15 32.2 25 32.2 27.5 30.6"
        className="stroke-glass-gold-strong"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

/**
 * Biểu tượng Huy hiệu Thanh niên – Cờ đỏ sao vàng trên vòng nguyệt quế xanh.
 */
export function YouthUnionBadge({ className = 'w-8 h-8' }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <circle
        cx="20"
        cy="20"
        r="17.5"
        className="fill-success/15 stroke-success"
        strokeWidth="1.5"
      />
      <circle
        cx="20"
        cy="20"
        r="13.5"
        className="stroke-glass-gold-strong/70"
        strokeWidth="1"
        strokeDasharray="2.5 2"
      />
      {/* Lá cờ đỏ tung bay */}
      <path
        d="M13 13.5C16.5 11.8 22.2 14.6 27 12.8V22.5C22.2 24.2 16.5 21.4 13 23.2V13.5Z"
        className="fill-primary"
      />
      <path
        d="M13 12.8V29"
        className="stroke-glass-ink"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      {/* Ngôi sao vàng giữa cờ */}
      <path
        d="M20.2 15.2L20.95 16.8L22.7 17.05L21.42 18.25L21.75 19.98L20.2 19.14L18.65 19.98L18.98 18.25L17.7 17.05L19.45 16.8L20.2 15.2Z"
        className="fill-glass-gold"
      />
    </svg>
  );
}

/**
 * Minh họa bìa sách 3D tối giản dùng cho Bảo vật Quốc gia và Tủ sách điện tử.
 */
export function BookCoverVector({ accent = 'gold', year = '', className = 'w-12 h-16' }) {
  const coverCls =
    accent === 'gold'
      ? 'fill-glass-gold stroke-glass-gold-strong'
      : accent === 'red'
        ? 'fill-primary stroke-primary-hover'
        : 'fill-glass-dark stroke-glass-ink';
  const spineCls =
    accent === 'gold'
      ? 'fill-glass-gold-strong'
      : accent === 'red'
        ? 'fill-primary-active'
        : 'fill-glass-ink';

  return (
    <svg viewBox="0 0 56 72" fill="none" aria-hidden="true" className={className}>
      {/* Trang giấy cạnh phải */}
      <rect x="11" y="5" width="38" height="60" rx="5" className="fill-glass-card stroke-glass-ink/15" strokeWidth="1" />
      {/* Bìa chính */}
      <rect x="7" y="7" width="38" height="60" rx="5" className={coverCls} strokeWidth="1.2" />
      {/* Gáy sách */}
      <path d="M7 12C7 9.23858 9.23858 7 12 7H14V67H12C9.23858 67 7 64.7614 7 62V12Z" className={spineCls} />
      {/* Khung viền trang trí trên bìa */}
      <rect
        x="17"
        y="14"
        width="22"
        height="30"
        rx="2.5"
        className={accent === 'gold' ? 'stroke-glass-ink/35' : 'stroke-glass-dark-fg/45'}
        strokeWidth="1.2"
      />
      <circle
        cx="28"
        cy="29"
        r="5"
        className={accent === 'gold' ? 'fill-glass-ink/20' : 'fill-glass-gold'}
      />
      {year ? (
        <text
          x="28"
          y="57"
          textAnchor="middle"
          className={accent === 'gold' ? 'fill-glass-ink text-[9px] font-bold' : 'fill-glass-dark-fg text-[9px] font-bold'}
        >
          {year}
        </text>
      ) : null}
    </svg>
  );
}

/**
 * Vòng cung chia vạch tiến trình kiểu Dialer của Glassy Dashboard v58.
 */
export function GlassArcGauge({ filledTicks = 17, totalTicks = 24, className = 'w-40 h-40' }) {
  const ticks = Array.from({ length: totalTicks }, (_, idx) => {
    const startDeg = -215;
    const spanDeg = 250;
    const deg = startDeg + (idx / (totalTicks - 1)) * spanDeg;
    const rad = (deg * Math.PI) / 180;
    const rInner = 54;
    const rOuter = idx < filledTicks ? 66 : 62;
    const cx = 80;
    const cy = 82;
    return {
      idx,
      active: idx < filledTicks,
      x1: cx + Math.cos(rad) * rInner,
      y1: cy + Math.sin(rad) * rInner,
      x2: cx + Math.cos(rad) * rOuter,
      y2: cy + Math.sin(rad) * rOuter,
    };
  });

  return (
    <svg viewBox="0 0 160 148" fill="none" aria-hidden="true" className={className}>
      {/* Vòng hào quang vàng mảnh phía ngoài */}
      <path
        d="M 30 112 A 58 58 0 1 1 130 112"
        className="stroke-glass-gold/30"
        strokeWidth="8"
        strokeLinecap="round"
      />
      {ticks.map((t) => (
        <line
          key={t.idx}
          x1={t.x1.toFixed(2)}
          y1={t.y1.toFixed(2)}
          x2={t.x2.toFixed(2)}
          y2={t.y2.toFixed(2)}
          strokeWidth={t.active ? '2.6' : '1.7'}
          strokeLinecap="round"
          className={t.active ? 'stroke-glass-gold-strong' : 'stroke-glass-ink/25'}
        />
      ))}
    </svg>
  );
}
