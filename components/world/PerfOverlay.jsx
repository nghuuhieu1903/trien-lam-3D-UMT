'use client';
// Bảng thông số khung hình (phím F). Khi ẩn không tốn gì: vòng lặp 3D chỉ gọi frameRef.current nếu có,
// và chỉ khi bảng hiện thì bảng mới gắn hàm đếm vào đó. Khi hiện, số liệu ghi thẳng vào DOM ~2 lần/giây (không render lại React).
import { useEffect, useRef } from 'react';
import { createPerfStats } from '@/lib/world/perfStats';

const UPDATE_MS = 500;

export default function PerfOverlay({ visible, frameRef, infoRef, floorId }) {
  const boxRef = useRef(null);
  const floorRef = useRef(floorId);
  floorRef.current = floorId;

  useEffect(() => {
    if (!visible) return undefined;
    const stats = createPerfStats();
    frameRef.current = (now) => stats.frame(now);
    const set = (key, v) => { const n = boxRef.current?.querySelector(`[data-perf=${key}]`); if (n) n.textContent = v; };
    const update = () => {
      const r = stats.read(performance.now());
      const info = infoRef.current;
      set('fps', r ? String(Math.round(r.fps)) : '--');
      set('avg', r ? r.avgMs.toFixed(1) : '--');
      set('worst', r ? r.worstMs.toFixed(1) : '--');
      set('calls', info ? String(info.render.calls) : '--');
      set('tris', info ? String(info.render.triangles) : '--');
      set('geo', info ? String(info.memory.geometries) : '--');
      set('tex', info ? String(info.memory.textures) : '--');
      set('floor', floorRef.current != null ? String(floorRef.current) : '--');
    };
    update();
    const id = setInterval(update, UPDATE_MS);
    return () => { clearInterval(id); frameRef.current = null; };
  }, [visible, frameRef, infoRef]);

  if (!visible) return null;
  const rows = [
    ['Khung hình/giây', 'fps', ''],
    ['Thời gian khung (TB)', 'avg', ' ms'],
    ['Thời gian khung (tệ nhất)', 'worst', ' ms'],
    ['Draw calls', 'calls', ''],
    ['Tam giác', 'tris', ''],
    ['Geometry', 'geo', ''],
    ['Texture', 'tex', ''],
    ['Tầng', 'floor', ''],
  ];
  return (
    <div ref={boxRef} data-testid="perf-overlay" aria-hidden="true"
      className="absolute top-20 left-4 md:top-24 md:left-6 z-20 pointer-events-none rounded-control bg-overlay/70 px-3 py-2 font-mono text-xs leading-5 text-on-overlay">
      {rows.map(([label, key, unit]) => (
        <div key={key} className="flex justify-between gap-4">
          <span className="text-on-overlay-muted">{label}</span>
          <span><b data-perf={key}>--</b>{unit}</span>
        </div>
      ))}
    </div>
  );
}
