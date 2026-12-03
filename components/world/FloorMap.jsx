'use client';

import { X } from 'lucide-react';
import { MAP_BACKDROP } from '@/lib/tokens';
import { worldToPlan } from '@/lib/layout/editor';
import { rectCorners } from '@/lib/geometry/rect';

const MARGIN = 3; // mét chừa quanh đa giác walkable khi tầng không có sa bàn

/**
 * Phép chiếu mét chơi → % khung bản đồ. Tầng có sa bàn (plan.image + kích thước ảnh): theo plan.
 * Không có: khung bao của walkable (chừa lề), tỉ lệ khung = tỉ lệ khung bao.
 */
export function makeMapProjection(plan, walkable = []) {
  if (plan?.image && plan.imageW > 0 && plan.imageH > 0) {
    return {
      image: plan.image,
      aspect: plan.imageW / plan.imageH,
      toPct: (x, z) => {
        const [px, py] = worldToPlan([x, z], plan);
        return { x: (px / plan.imageW) * 100, y: (py / plan.imageH) * 100 };
      },
    };
  }
  const xs = walkable.map((p) => p[0]);
  const zs = walkable.map((p) => p[1]);
  const minX = (xs.length ? Math.min(...xs) : -20) - MARGIN;
  const minZ = (zs.length ? Math.min(...zs) : -20) - MARGIN;
  const w = Math.max(1, (xs.length ? Math.max(...xs) : 20) + MARGIN - minX);
  const h = Math.max(1, (zs.length ? Math.max(...zs) : 20) + MARGIN - minZ);
  return { image: null, aspect: w / h, toPct: (x, z) => ({ x: ((x - minX) / w) * 100, y: ((z - minZ) / h) * 100 }) };
}

const clampPct = (v) => Math.min(97, Math.max(1, v));
/** Như toPct nhưng ghim trong khung (cho ghim điểm và chấm vị trí). */
export const clampedPct = (proj) => (x, z) => {
  const p = proj.toPct(x, z);
  return { x: clampPct(p.x), y: clampPct(p.y) };
};

/** Dữ liệu vẽ bản đồ của một tầng (đã quy ra %), tính một lần khi nạp tầng. */
export function buildFloorMapData(proj, { walkable, rooms, frames, elevators }) {
  const pts = (corners) => corners.map(([x, z]) => { const p = proj.toPct(x, z); return `${p.x},${p.y}`; }).join(' ');
  return {
    image: proj.image,
    aspect: proj.aspect,
    walkable: pts(walkable),
    rooms: rooms.map((r) => ({ id: r.id, name: r.name, points: pts(rectCorners(r)), center: proj.toPct(r.x, r.z) })),
    standees: frames.filter((f) => f.kind === 'standee').map((f) => proj.toPct(f.world.x, f.world.z)),
    elevators: elevators.map((e) => ({ points: pts(rectCorners({ x: e.x, z: e.z, w: 2.4, d: 2.4, rot: e.rot || 0 })) })),
  };
}

/** MAP VIEW: tab theo site.floors (bấm tab = đi thang máy tới tầng đó) + sơ đồ tầng đang đứng. */
export default function FloorMap({ floors, currentId, map, spots, playerDotRef, onSelectFloor, onGoTo, onClose }) {
  const current = floors.find((f) => f.id === currentId);
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 md:p-10" style={{ background: MAP_BACKDROP }} onClick={onClose}>
      {[['8%', '12%', 1], ['70%', '6%', 0.8], ['78%', '72%', 1.2], ['4%', '70%', 0.9]].map(([l, t, s], i) => (
        <div key={i} className="absolute pointer-events-none" style={{ left: l, top: t, transform: `scale(${s})` }}>
          <div className="relative w-56 h-24"><span className="absolute left-6 top-8 w-24 h-16 bg-surface rounded-full" /><span className="absolute left-16 top-0 w-28 h-24 bg-surface rounded-full" /><span className="absolute left-36 top-8 w-20 h-16 bg-surface rounded-full" /></div>
        </div>
      ))}
      <button onClick={onClose} className="absolute top-5 right-5 w-12 h-12 rounded-full bg-surface shadow-lg flex items-center justify-center z-10" aria-label="Đóng bản đồ"><X className="w-5 h-5" /></button>
      <div className="relative w-full flex flex-col items-center gap-3" style={{ maxWidth: `min(92vw, calc(76vh * ${map.aspect}))` }} onClick={(e) => e.stopPropagation()}>
        {floors.length > 1 && (
          <div role="tablist" aria-label="Chọn tầng" data-testid="floor-tabs" className="flex flex-wrap justify-center gap-2">
            {floors.map((f) => {
              const active = f.id === currentId;
              const soon = f.status !== 'open';
              return (
                <button
                  key={f.id}
                  role="tab"
                  aria-selected={active}
                  disabled={soon}
                  data-floor-tab={f.id}
                  onClick={() => { if (!active) onSelectFloor(f.id); }}
                  className={`px-4 py-2 rounded-full text-xs md:text-sm font-extrabold uppercase tracking-wider shadow-md transition-colors ${
                    active ? 'bg-primary text-primary-foreground' : soon ? 'bg-surface-muted text-fg-subtle opacity-60 cursor-not-allowed' : 'bg-surface text-fg hover:bg-surface-hover'
                  }`}
                >
                  {f.name}{soon && ' · Sắp mở'}
                </button>
              );
            })}
          </div>
        )}
        <div className="relative w-full bg-surface rounded-card shadow-2xl p-3 md:p-5">
          <div className="relative w-full" style={{ aspectRatio: map.aspect }}>
            {map.image && <img src={map.image} alt={`Sơ đồ ${current?.name ?? 'tầng'}`} className="absolute inset-0 w-full h-full object-contain pointer-events-none" draggable={false} />}
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none" aria-hidden="true">
              {!map.image && <polygon points={map.walkable} className="fill-surface-muted stroke-brand" strokeWidth="2" vectorEffect="non-scaling-stroke" />}
              {map.rooms.map((r) => (
                <polygon key={r.id} points={r.points} className={map.image ? 'fill-brand/5 stroke-brand/60' : 'fill-brand-subtle stroke-brand'} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
              ))}
              {map.elevators.map((e, i) => <polygon key={i} points={e.points} className="fill-fg-secondary stroke-fg" strokeWidth="1" vectorEffect="non-scaling-stroke" />)}
            </svg>
            {!map.image && map.rooms.map((r) => (
              <span key={r.id} className="absolute -translate-x-1/2 -translate-y-1/2 pointer-events-none whitespace-nowrap text-[10px] md:text-xs font-bold text-brand" style={{ left: `${r.center.x}%`, top: `${r.center.y}%` }}>{r.name}</span>
            ))}
            {map.standees.map((p, i) => (
              <span key={i} data-standee className="absolute w-1.5 h-1.5 -ml-0.5 -mt-0.5 rounded-sm bg-brand pointer-events-none" style={{ left: `${p.x}%`, top: `${p.y}%` }} />
            ))}
            {spots.map(({ node: n, pct }) => {
              const labelPos = {
                top: 'left-1/2 -translate-x-1/2 bottom-3',
                bottom: 'left-1/2 -translate-x-1/2 top-3',
                left: 'right-3 top-1/2 -translate-y-1/2',
                right: 'left-3 top-1/2 -translate-y-1/2',
              }[n.label3D ?? 'top'];
              return (
                <button key={n.id} onClick={() => onGoTo(n.id)} style={{ left: `${pct.x}%`, top: `${pct.y}%` }} className="group absolute w-0 h-0">
                  <span className="absolute -left-2 -top-2 w-4 h-4 rounded-full bg-surface border-[3px] border-brand shadow group-hover:border-primary group-hover:scale-125 transition-transform" />
                  <span className={`absolute ${labelPos} whitespace-nowrap px-2 py-0.5 rounded-full bg-surface text-fg text-[10px] md:text-xs font-extrabold uppercase shadow-md ring-1 ring-brand/20 group-hover:bg-primary group-hover:text-primary-foreground transition-colors`}>
                    {n.name}
                  </span>
                </button>
              );
            })}
            <div ref={playerDotRef} className="absolute w-0 h-0 pointer-events-none" style={{ left: 0, top: 0 }}>
              <div className="absolute -left-2.5 -top-2.5 w-5 h-5 rounded-full bg-primary border-2 border-surface shadow-lg" />
              <div className="absolute -left-1.5 -top-6 w-0 h-0 border-l-[6px] border-r-[6px] border-b-[10px] border-l-transparent border-r-transparent border-b-primary" />
            </div>
          </div>
          <p className="mt-2 text-center text-xs text-fg-muted">Bấm vào tên khu vực để đi tới đó · chấm đỏ là vị trí của bạn{floors.length > 1 && ' · bấm tab tầng để đi thang máy'}</p>
        </div>
      </div>
    </div>
  );
}
