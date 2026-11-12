// Floor layout validation: pure, no DOM. Reports problems while an admin drags rooms.
import { rectsOverlap, rectGap, toWorld, polygonContainsRect } from '../geometry/rect.js';
import { doorLocal, LIMITS } from '../rooms/contract.js';
import { cabinFrontRect } from '../world/elevator.js';

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

function validMeta(m) {
  return !!m && isNum(m.size?.w) && isNum(m.size?.d) && Array.isArray(m.doors ?? []);
}

function roomRect(r) {
  return { x: r.x, z: r.z, w: r.meta.size.w, d: r.meta.size.d, rot: r.rot || 0 };
}

// Clearance rectangle directly outside a door: minWalkway deep, door width wide.
function doorZone(room, door) {
  const dl = doorLocal(room.meta, door);
  const depth = LIMITS.minWalkway;
  const [cx, cz] = toWorld([dl.x + (dl.nx * depth) / 2, dl.z + (dl.nz * depth) / 2], room);
  const alongX = dl.nx !== 0; // E/W wall: depth runs along local x
  return {
    x: cx,
    z: cz,
    w: alongX ? depth : dl.width,
    d: alongX ? dl.width : depth,
    rot: room.rot || 0,
  };
}

export function validateFloor({ walkable, shellObstacles = [], rooms = [], connections = [] }) {
  const issues = [];
  const seen = new Set();
  const add = (roomId, code, message, other = '') => {
    const key = `${roomId}|${code}|${other}`;
    if (seen.has(key)) return;
    seen.add(key);
    issues.push({ roomId, code, message });
  };

  const items = rooms
    .filter((r) => r && validMeta(r.meta) && isNum(r.x) && isNum(r.z))
    .map((r) => ({ room: r, rect: roomRect(r), name: r.meta.name ?? r.id }));

  const connectedDoors = new Set();
  const connectedPairs = new Set();
  for (const c of connections) {
    if (typeof c?.a !== 'string' || typeof c?.b !== 'string') continue;
    connectedDoors.add(c.a);
    connectedDoors.add(c.b);
    const ra = c.a.split('.')[0];
    const rb = c.b.split('.')[0];
    connectedPairs.add(`${ra}|${rb}`);
    connectedPairs.add(`${rb}|${ra}`);
  }

  for (const it of items) {
    const { room, rect, name } = it;
    const obstacles = shellObstacles.map((o) => ({ ...o, rot: o.rot || 0 }));

    if (walkable && !polygonContainsRect(walkable, rect)) {
      add(room.id, 'OUTSIDE', `${name} nằm ngoài sàn đi được`);
    }
    if (obstacles.some((o) => rectsOverlap(rect, o))) {
      add(room.id, 'OVERLAP', `${name} chồng lên vật cản của khung tầng`, 'shell');
    }

    for (const other of items) {
      if (other === it) continue;
      if (rectsOverlap(rect, other.rect)) {
        add(room.id, 'OVERLAP', `${name} chồng lên ${other.name}`, other.room.id);
        continue;
      }
      const gap = rectGap(rect, other.rect);
      if (gap > 0 && gap < LIMITS.minWalkway && !connectedPairs.has(`${room.id}|${other.room.id}`)) {
        add(room.id, 'TIGHT_GAP', `Lối đi giữa ${name} và ${other.name} hẹp hơn ${LIMITS.minWalkway} m`, other.room.id);
      }
    }

    for (const door of room.meta.doors ?? []) {
      if (connectedDoors.has(`${room.id}.${door.id}`)) continue;
      let zone;
      try {
        zone = doorZone(room, door);
      } catch {
        continue;
      }
      const blocked =
        (walkable && !polygonContainsRect(walkable, zone)) ||
        items.some((o) => o !== it && rectsOverlap(zone, o.rect)) ||
        obstacles.some((o) => rectsOverlap(zone, o));
      if (blocked) add(room.id, 'DOOR_BLOCKED', `Cửa ${door.id} của ${name} bị chắn`, door.id);
    }
  }
  return issues;
}

// Lối trước cửa thang máy (cabinFrontRect) không được bị vật cản của khung tầng (standee…) hay phòng che.
export function elevatorIssues({ elevators = [], shellObstacles = [], rooms = [] }) {
  const issues = [];
  elevators.forEach((e, i) => {
    const front = cabinFrontRect(e);
    const blocked = shellObstacles.some((o) => rectsOverlap(front, { ...o, rot: o.rot || 0 }))
      || rooms.some((r) => r && validMeta(r.meta) && isNum(r.x) && isNum(r.z) && rectsOverlap(front, roomRect(r)));
    if (blocked) issues.push({ roomId: null, code: 'ELEVATOR_BLOCKED', message: `Lối trước cửa thang máy${elevators.length > 1 ? ` ${i + 1}` : ''} bị chắn` });
  });
  return issues;
}
