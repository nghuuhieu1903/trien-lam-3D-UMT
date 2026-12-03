// Dữ liệu vẽ sơ đồ khung ảnh nhìn từ trên xuống (đơn vị mét, tâm phòng là gốc, -Z là phía trên).
import { doorLocal, frameLocal } from '../rooms/contract.js';

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const VALID_WALLS = new Set(['N', 'E', 'S', 'W']);

function outlineOf(meta) {
  const s = meta?.size;
  if (s && isNum(s.w) && isNum(s.d)) return { outline: { w: s.w, d: s.d }, polygon: null, centre: { x: 0, z: 0 } };
  const pts = Array.isArray(meta?.walkable) ? meta.walkable.filter((p) => Array.isArray(p) && isNum(p[0]) && isNum(p[1])) : [];
  if (!pts.length) return { outline: { w: 0, d: 0 }, polygon: null, centre: { x: 0, z: 0 } };
  const xs = pts.map((p) => p[0]);
  const zs = pts.map((p) => p[1]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  return { outline: { w: x1 - x0, d: z1 - z0 }, polygon: meta.walkable, centre: { x: (x0 + x1) / 2, z: (z0 + z1) / 2 } };
}

export function framePlanShapes(meta) {
  const { outline, polygon, centre } = outlineOf(meta);
  const doors = (Array.isArray(meta?.doors) ? meta.doors : []).map((dr) => {
    const l = doorLocal(meta, dr);
    return { x: l.x || 0, z: l.z || 0, width: l.width, wall: dr.wall };
  });
  const frames = (Array.isArray(meta?.frames) ? meta.frames : [])
    .filter((f) => f && ((isNum(f.x) && isNum(f.z)) || (Boolean(meta?.size) && VALID_WALLS.has(f.wall))))
    .map((f) => {
    const l = frameLocal(meta, f);
    const wallRot = f.wall ? ({ N: 0, E: 90, S: 180, W: 270 }[f.wall] ?? 0) : 0;
    const out = {
      id: f.id,
      kind: f.kind === 'standee' ? 'standee' : 'wall',
      x: l.x,
      z: l.z,
      w: f.w,
      h: f.h,
      rot: l.rot ?? f.rot ?? wallRot,
      y: f.y ?? (f.kind === 'standee' ? 1.3 : 1.7),
      offset: f.offset ?? 0,
      explicit: typeof f.x === 'number' && typeof f.z === 'number',
    };
    if (out.kind === 'wall' && f.wall) {
      out.wall = f.wall;
      // Khung treo tường được vẽ ngay trên đường bao (bỏ độ dày tường) để dễ nhìn.
      if (!(isNum(f.x) && isNum(f.z)) && meta.size) {
        if (f.wall === 'N') out.z = -meta.size.d / 2;
        else if (f.wall === 'S') out.z = meta.size.d / 2;
        else if (f.wall === 'E') out.x = meta.size.w / 2;
        else if (f.wall === 'W') out.x = -meta.size.w / 2;
      }
    }
    return out;
  });
  const plan = { outline, doors, frames, centre };
  if (polygon) plan.polygon = polygon;
  return plan;
}

// Bỏ các khu không còn khung nào (sau khi gỡ ảnh) để so sánh "chưa lưu" và lưu cho gọn.
export function stripEmptyPieces(frames) {
  const out = {};
  for (const [k, v] of Object.entries(frames || {})) {
    if (v && typeof v === 'object' && Object.keys(v).length > 0) out[k] = v;
  }
  return out;
}

// Khung gần điểm (x, z) nhất trong toạ độ sơ đồ; null nếu xa hơn maxDist. Hoà thì lấy khung đứng trước.
export function nearestFrame(frames, x, z, maxDist = Infinity) {
  let best = null;
  let bestD = Infinity;
  for (const f of frames || []) {
    const d = Math.hypot(f.x - x, f.z - z);
    if (d <= maxDist && d < bestD) {
      best = f;
      bestD = d;
    }
  }
  return best;
}
