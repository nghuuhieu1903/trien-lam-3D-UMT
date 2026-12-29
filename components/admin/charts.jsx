'use client';

import React, { useEffect, useId, useRef, useState } from 'react';

// Biểu đồ trang Tổng quan, phong cách Dashboard V7. Toạ độ do `build` (buildChartPaths) tính.
const HEIGHT = 250;
const BOX = { top: 14, right: 16, bottom: 28, left: 42 };
const LABEL_GAP = 46; // khoảng cách tối thiểu giữa hai nhãn ngày

function useWidth() {
  const ref = useRef(null);
  const [width, setWidth] = useState(640);
  useEffect(() => {
    const ob = new ResizeObserver(([entry]) => setWidth(Math.max(240, entry.contentRect.width)));
    ob.observe(ref.current);
    return () => ob.disconnect();
  }, []);
  return [ref, width];
}

export function AreaChart({ points, build }) {
  const [ref, width] = useWidth();
  const [active, setActive] = useState(null);
  const gradientId = useId();
  const chart = build(points, width, HEIGHT, BOX);
  const last = chart.points1.length - 1;
  const at = active === null ? null : Math.min(active, last);
  const p1 = at === null ? null : chart.points1[at];
  const p2 = at === null ? null : chart.points2[at];
  const ground = HEIGHT - BOX.bottom;

  // Giữ nhãn cuối (hôm nay), bỏ bớt nhãn đứng quá sát.
  const labels = chart.xLabels.reduceRight((kept, l) => {
    if (!kept.length || kept[0].x - l.x >= LABEL_GAP) kept.unshift(l);
    return kept;
  }, []);

  const follow = (e) => {
    if (last < 0) return;
    const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
    const i = Math.round(((px - BOX.left) / (width - BOX.left - BOX.right)) * last);
    setActive(Math.min(last, Math.max(0, i)));
  };
  const onKeyDown = (e) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!move || last < 0) return;
    e.preventDefault();
    setActive(Math.min(last, Math.max(0, (at ?? last) + move)));
  };

  return (
    <div ref={ref} className="relative">
      <svg
        width={width}
        height={HEIGHT}
        role="img"
        aria-label="Lượt xem trang và phiên tham quan theo ngày. Dùng phím mũi tên trái, phải để xem từng ngày."
        tabIndex={0}
        onPointerMove={follow}
        onPointerLeave={() => setActive(null)}
        onKeyDown={onKeyDown}
        onBlur={() => setActive(null)}
        className="block max-w-full touch-pan-y rounded-control focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1" className="text-brand">
            <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
            <stop offset="100%" stopColor="currentColor" stopOpacity="0.03" />
          </linearGradient>
        </defs>
        {chart.yTicks.map((t) => (
          <g key={t.y}>
            <line x1={BOX.left} x2={width - BOX.right} y1={t.y} y2={t.y} className="stroke-line" />
            <text x={BOX.left - 10} y={t.y + 4} textAnchor="end" className="fill-fg-muted text-[11px] tabular-nums">{t.val}</text>
          </g>
        ))}
        {labels.map((l) => (
          <text key={l.date} x={l.x} y={HEIGHT - 7} textAnchor="middle" className="fill-fg-muted text-[11px] tabular-nums">{l.label}</text>
        ))}
        {chart.areaPath1 && <path d={chart.areaPath1} fill={`url(#${gradientId})`} />}
        {chart.linePath2 && <path d={chart.linePath2} fill="none" className="stroke-accent" strokeWidth="2" strokeDasharray="5 4" strokeLinecap="round" />}
        {chart.linePath1 && <path d={chart.linePath1} fill="none" className="stroke-brand" strokeWidth="2.25" strokeLinecap="round" />}
        {p1 && (
          <g>
            <line x1={p1.x} x2={p1.x} y1={BOX.top} y2={ground} className="stroke-fg-subtle" />
            <circle cx={p2.x} cy={p2.y} r="4" className="fill-accent stroke-surface" strokeWidth="2" />
            <circle cx={p1.x} cy={p1.y} r="5" className="fill-brand stroke-surface" strokeWidth="2" />
          </g>
        )}
      </svg>
      {p1 && (
        <div
          className="pointer-events-none absolute top-0 -translate-x-1/2 whitespace-nowrap rounded-control bg-fg px-3 py-2 text-xs text-surface"
          style={{ left: Math.min(width - 84, Math.max(84, p1.x)) }}
        >
          <p className="text-sm font-bold">{p1.val.toLocaleString('vi-VN')} lượt xem</p>
          <p>{p2.val.toLocaleString('vi-VN')} phiên, ngày {p1.label}</p>
        </div>
      )}
    </div>
  );
}

export function Gauge({ percent, caption }) {
  const share = Math.min(100, Math.max(0, Number(percent) || 0));
  const arc = 'M24,120A96,96 0 0 1 216,120';
  return (
    <div className="relative m-auto w-full max-w-[280px]">
      <svg viewBox="0 0 240 136" role="img" aria-label={`${share}% ${caption}`} className="block w-full" fill="none" strokeWidth="17" strokeLinecap="round">
        <path d={arc} className="stroke-brand/20" />
        {share > 0 && <path d={arc} pathLength={100} strokeDasharray={`${share} 200`} className="stroke-brand" />}
      </svg>
      <div className="absolute inset-x-0 bottom-0.5 text-center">
        <p className="text-[34px] font-bold leading-tight tracking-tight text-fg">{share}%</p>
        <p className="text-xs text-fg-muted">{caption}</p>
      </div>
    </div>
  );
}

/** Chỉ vẽ dáng xu hướng; con số đã in trên thẻ. */
export function Sparkline({ values }) {
  if (!values || values.length < 2) return null;
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const pts = values.map((v, i) => [(i * 200) / (values.length - 1), 38 - ((v - min) / span) * 32]);
  const line = pts.reduce((d, [x, y], i) => {
    if (i === 0) return `M${x},${y}`;
    const [px, py] = pts[i - 1];
    const cx = (px + x) / 2;
    return `${d}C${cx},${py} ${cx},${y} ${x},${y}`;
  }, '');
  return (
    <svg viewBox="0 0 200 44" preserveAspectRatio="none" aria-hidden="true" className="absolute inset-x-0 bottom-0 h-11 w-full">
      <path d={`${line}L200,44L0,44Z`} className="fill-brand/15" />
      <path d={line} fill="none" className="stroke-brand" strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
