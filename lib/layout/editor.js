// Phần thuần của trình sửa bố cục tầng: bám lưới, bám cửa, lịch sử hoàn tác, quy đổi sa bàn. Không đụng DOM.
import { toWorld } from '../geometry/rect.js';
import { doorLocal } from '../rooms/contract.js';
import { wrapRot } from '../data/schema.js';

export const GRID = 0.25;
export const DOOR_SNAP = 0.3;
const HISTORY_LIMIT = 100;
const EPS = 1e-9;
// Hai pháp tuyến coi là ngược nhau khi tích vô hướng ≤ giá trị này (lệch chừng 2,5°).
const OPPOSITE = -0.999;

const round3 = (n) => Math.round(n * 1000) / 1000 + 0;

export function snapPosition(v, grid = GRID) {
  return Math.round(v / grid) * grid + 0;
}

// Luôn trong 0–359: không giữ Alt thì về bội 45, giữ Alt thì chỉ quấn vòng.
export function snapRotation(deg, free = false) {
  return wrapRot(free ? deg : Math.round(deg / 45) * 45) + 0;
}

export function worldDoors(room) {
  const out = [];
  for (const door of room.meta?.doors ?? []) {
    let dl;
    try {
      dl = doorLocal(room.meta, door);
    } catch {
      continue;
    }
    const [x, z] = toWorld([dl.x, dl.z], room);
    const [ox, oz] = toWorld([0, 0], room);
    const [ex, ez] = toWorld([dl.nx, dl.nz], room);
    out.push({ key: `${room.id}.${door.id}`, id: door.id, x, z, nx: ex - ox, nz: ez - oz });
  }
  return out;
}

export function findDoorSnap(moving, others, threshold = DOOR_SNAP) {
  let best = null;
  const mine = worldDoors(moving);
  for (const other of others) {
    if (other.id === moving.id) continue;
    for (const d of worldDoors(other)) {
      for (const m of mine) {
        if (m.nx * d.nx + m.nz * d.nz > OPPOSITE) continue;
        const dx = d.x - m.x;
        const dz = d.z - m.z;
        const dist = Math.hypot(dx, dz);
        if (dist <= threshold + EPS && (!best || dist < best.dist)) {
          best = { dist, dx, dz, connection: { a: m.key, b: d.key } };
        }
      }
    }
  }
  if (!best) return null;
  const { dx, dz, connection } = best;
  return { dx, dz, connection };
}

const endpoint = (s) => {
  const i = s.indexOf('.');
  return [s.slice(0, i), s.slice(i + 1)];
};

// Bỏ các điểm nối đã hở: phòng rời tầng, hoặc hai tâm cửa cách nhau quá ngưỡng. Thiếu meta hay không thấy cửa
// (phòng thiếu file, phòng lỗi khuôn) thì không phán được nên giữ nguyên.
export function reconcileConnections(rooms, metas, connections, threshold = DOOR_SNAP) {
  const byId = new Map(rooms.map((r) => [r.id, r]));
  const locate = (ep) => {
    const [roomId, doorId] = endpoint(ep);
    const room = byId.get(roomId);
    if (!room) return { gone: true };
    if (!metas[roomId]) return {};
    return { door: worldDoors({ ...room, meta: metas[roomId] }).find((d) => d.id === doorId) };
  };
  return connections.filter((c) => {
    const a = locate(c.a);
    const b = locate(c.b);
    if (a.gone || b.gone) return false;
    if (!a.door || !b.door) return true;
    return Math.hypot(a.door.x - b.door.x, a.door.z - b.door.z) <= threshold + EPS;
  });
}

export function addConnection(connections, conn) {
  const dup = connections.some((c) => (c.a === conn.a && c.b === conn.b) || (c.a === conn.b && c.b === conn.a));
  return dup ? connections : [...connections, conn];
}

// Đặt phòng id vào pos { x?, z?, rot? }, bám cửa nếu được, rồi sắp lại điểm nối. `snapped` là điểm nối vừa bám được.
export function placeRoom(floor, id, pos, metas, { snap = true } = {}) {
  const current = floor.rooms.find((r) => r.id === id);
  if (!current) return { ...floor, snapped: null };
  let next = { ...current, ...pos };
  let snapped = null;
  if (snap && metas[id]) {
    const mine = (ep) => endpoint(ep)[0] === id;
    const used = new Set(floor.connections.filter((c) => !mine(c.a) && !mine(c.b)).flatMap((c) => [c.a, c.b]));
    const others = floor.rooms
      .filter((r) => r.id !== id && metas[r.id])
      .map((r) => ({
        ...r,
        meta: { ...metas[r.id], doors: (metas[r.id].doors ?? []).filter((d) => !used.has(`${r.id}.${d.id}`)) },
      }));
    const hit = findDoorSnap({ ...next, meta: metas[id] }, others);
    if (hit) {
      next = { ...next, x: round3(next.x + hit.dx), z: round3(next.z + hit.dz) };
      snapped = hit.connection;
    }
  }
  const rooms = floor.rooms.map((r) => (r.id === id ? next : r));
  let connections = reconcileConnections(rooms, metas, floor.connections);
  if (snapped) connections = addConnection(connections, snapped);
  return { ...floor, rooms, connections, snapped };
}

export function createHistory(initial) {
  let current = initial;
  const past = [];
  let future = [];
  return {
    get state() {
      return current;
    },
    get canUndo() {
      return past.length > 0;
    },
    get canRedo() {
      return future.length > 0;
    },
    push(s) {
      past.push(current);
      if (past.length > HISTORY_LIMIT) past.shift();
      future = [];
      current = s;
      return current;
    },
    undo() {
      if (past.length) {
        future.push(current);
        current = past.pop();
      }
      return current;
    },
    redo() {
      if (future.length) {
        past.push(current);
        current = future.pop();
      }
      return current;
    },
  };
}

// Sa bàn: ảnh rộng imageW×imageH px, pxPerMeter px mỗi mét, góc trái trên ở (offsetX, offsetZ),
// xoay rotation độ theo chiều kim đồng hồ quanh góc đó.
export function planToWorld([px, py], plan) {
  return toWorld([px / plan.pxPerMeter, py / plan.pxPerMeter], { x: plan.offsetX, z: plan.offsetZ, rot: plan.rotation || 0 });
}

export function worldToPlan([x, z], plan) {
  const t = ((plan.rotation || 0) * Math.PI) / 180;
  const c = Math.cos(t);
  const s = Math.sin(t);
  const dx = x - plan.offsetX;
  const dz = z - plan.offsetZ;
  return [(dx * c + dz * s) * plan.pxPerMeter, (-dx * s + dz * c) * plan.pxPerMeter];
}

export function calibratePlan(p1px, p2px, meters) {
  const d = Math.hypot(p2px[0] - p1px[0], p2px[1] - p1px[1]);
  if (!(meters > 0) || !(d > 0)) return null;
  return d / meters;
}
