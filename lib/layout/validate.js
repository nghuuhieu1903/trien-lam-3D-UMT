// Floor layout validation: pure, no DOM. Reports problems while an admin drags rooms.
import { rectsOverlap, rectGap, toWorld, polygonContainsRect } from '../geometry/rect.js';
import { doorLocal, isWallOpen, LIMITS, WALLS, wallLength } from '../rooms/contract.js';
import { cabinFrontRect } from '../world/elevator.js';

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const LOCAL_WALL_NORMALS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };

function validMeta(m) {
  return !!m && isNum(m.size?.w) && isNum(m.size?.d) && Array.isArray(m.doors ?? []);
}

function roomRect(r) {
  return { x: r.x, z: r.z, w: r.meta.size.w, d: r.meta.size.d, rot: r.rot || 0 };
}

function worldWallNormal(room, wall) {
  const [nx, nz] = LOCAL_WALL_NORMALS[wall];
  const rad = ((room.rot || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return [nx * cos - nz * sin, nx * sin + nz * cos];
}

function openWallsFaceEachOther(roomA, roomB) {
  const dx = roomB.x - roomA.x;
  const dz = roomB.z - roomA.z;
  const dist = Math.hypot(dx, dz);
  if (dist < 1e-6) return false;
  const ux = dx / dist;
  const uz = dz / dist;
  const openA = WALLS.filter((w) => isWallOpen(roomA.meta, w));
  const openB = WALLS.filter((w) => isWallOpen(roomB.meta, w));
  if (!openA.length || !openB.length) return false;
  const aFacesB = openA.some((w) => {
    const [wx, wz] = worldWallNormal(roomA, w);
    return wx * ux + wz * uz > 0.7;
  });
  const bFacesA = openB.some((w) => {
    const [wx, wz] = worldWallNormal(roomB, w);
    return -(wx * ux + wz * uz) > 0.7;
  });
  return aFacesB && bFacesA;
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
      if (
        gap > 0 &&
        gap < LIMITS.minWalkway &&
        !connectedPairs.has(`${room.id}|${other.room.id}`) &&
        !openWallsFaceEachOther(room, other.room)
      ) {
        add(room.id, 'TIGHT_GAP', `Lối đi giữa ${name} và ${other.name} hẹp hơn ${LIMITS.minWalkway} m`, other.room.id);
      }
    }

    const zoneBlocked = (zone, allowOpenJoin = false) =>
      (walkable && !polygonContainsRect(walkable, zone)) ||
      items.some((o) => o !== it && rectsOverlap(zone, o.rect) && !(allowOpenJoin && openWallsFaceEachOther(room, o.room))) ||
      obstacles.some((o) => rectsOverlap(zone, o));

    const closedDoors = (room.meta.doors ?? []).filter((d) => !isWallOpen(room.meta, d.wall));
    for (const door of closedDoors) {
      if (connectedDoors.has(`${room.id}.${door.id}`)) continue;
      let zone;
      try {
        zone = doorZone(room, door);
      } catch {
        continue;
      }
      if (zoneBlocked(zone)) add(room.id, 'DOOR_BLOCKED', `Cửa ${door.id} của ${name} bị chắn`, door.id);
    }

    if (closedDoors.length === 0) {
      const openWalls = WALLS.filter((w) => isWallOpen(room.meta, w));
      if (openWalls.length > 0) {
        const hasOpenEntry = openWalls.some((w) => {
          const len = wallLength(room.meta, w);
          const width = Math.min(2.0, Math.max(0.5, len - 0.4));
          return [0, -len / 4, len / 4].some((offset) => {
            try {
              return !zoneBlocked(doorZone(room, { wall: w, offset, width }), true);
            } catch {
              return false;
            }
          });
        });
        if (!hasOpenEntry) {
          add(room.id, 'DOOR_BLOCKED', `Cạnh mở của ${name} bị chắn lối vào`, 'open');
        }
      }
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
