// Ghép khung tầng + các phòng theo bố cục thành một THREE.Group cùng dữ liệu va chạm / khung / điểm.
import { toWorld, rectEdges } from '../geometry/rect.js';
import { wallSegments, pointLocal, seatLocal } from '../rooms/contract.js';
import { validateFloor } from '../layout/validate.js';

const MISSING_PREFIX = 'Không tải được';

function isMissing(piece) {
  return !piece || (piece.isPlaceholder && String(piece.errors?.[0] ?? '').startsWith(MISSING_PREFIX));
}

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

// standToWorld([x, z]) -> [x, z]: chỗ đứng xem của khung (standX/standZ, ví dụ màn hình trên sân khấu) sang thế giới.
function collectFrames(THREE, group, key, meta, standToWorld, out) {
  for (const f of meta.frames || []) {
    const mesh = group.getObjectByName('frame:' + f.id);
    if (!mesh) continue;
    const v = mesh.getWorldPosition(new THREE.Vector3());
    let stand = null;
    if (isNum(f.standX) && isNum(f.standZ)) {
      const [x, z] = standToWorld([f.standX, f.standZ]);
      stand = { x, z };
    }
    out.push({ key, frameId: f.id, mesh, kind: f.kind || 'wall', world: { x: v.x, y: v.y, z: v.z }, stand, w: f.w, h: f.h });
  }
}

export function assembleFloor(THREE, ctx, { floorId, shell, rooms = {}, floorLayout }) {
  const scale = floorLayout?.shellScale ?? 1;
  const group = new THREE.Group();
  group.name = 'floor-' + floorId;

  const sm = shell.meta;
  const walkable = (sm.walkable || []).map(([x, z]) => [x * scale, z * scale]);
  const elevators = (sm.elevators || []).map((e) => ({ x: e.x * scale, z: e.z * scale, rot: e.rot }));
  const anchors = {};
  for (const [k, a] of Object.entries(sm.anchors || {})) anchors[k] = { x: a.x * scale, z: a.z * scale };

  const segments = [];
  walkable.forEach((p, i) => {
    const q = walkable[(i + 1) % walkable.length];
    segments.push([p[0], p[1], q[0], q[1]]);
  });
  // collider khung tầng cũng có thể xoay (tường chéo, standee quay mặt): rot độ theo chiều kim đồng hồ
  for (const c of shell.colliders || []) segments.push(...rectEdges({ x: c.x, z: c.z, w: c.w, d: c.d, rot: c.rot || 0 }));

  group.add(shell.group);
  const updaters = [];
  if (shell.update) updaters.push(shell.update);

  const frames = [];
  const points = [];
  const seats = []; // ghế ngồi xem của các phòng: { key, seatId, seat, world: { x, y, z, rot, standX, standZ } }
  const roomSpawns = {};
  const missingRooms = [];
  const placeholderRooms = [];
  const placed = [];

  const shellKey = 'shell-' + floorId;
  for (const p of sm.points || []) {
    const l = pointLocal(sm, p);
    points.push({
      key: shellKey,
      point: p,
      world: { x: l.x * scale, y: l.y, z: l.z * scale, standX: l.standX * scale, standZ: l.standZ * scale },
    });
  }

  const roomFrames = [];
  for (const pl of floorLayout?.rooms || []) {
    const piece = rooms[pl.id];
    if (isMissing(piece)) missingRooms.push(pl.id);
    if (!piece) continue;
    if (piece.isPlaceholder) placeholderRooms.push(pl.id);
    const rot = pl.rot || 0;
    piece.group.position.set(pl.x, 0, pl.z);
    piece.group.rotation.y = (-rot * Math.PI) / 180;
    group.add(piece.group);
    if (piece.update) updaters.push(piece.update);

    for (const s of wallSegments(piece.meta)) {
      const [ax, az] = toWorld([s[0], s[1]], pl);
      const [bx, bz] = toWorld([s[2], s[3]], pl);
      segments.push([ax, az, bx, bz]);
    }
    for (const c of piece.colliders || []) {
      const [wx, wz] = toWorld([c.x, c.z], pl);
      segments.push(...rectEdges({ x: wx, z: wz, w: c.w, d: c.d, rot: rot + (c.rot || 0) }));
    }

    const sp = piece.meta.spawn;
    if (sp) {
      const [x, z] = toWorld([sp.x, sp.z], pl);
      roomSpawns[pl.id] = { x, z };
    }
    for (const p of piece.meta.points || []) {
      const l = pointLocal(piece.meta, p);
      const [x, z] = toWorld([l.x, l.z], pl);
      const [standX, standZ] = toWorld([l.standX, l.standZ], pl);
      points.push({ key: pl.id, point: p, world: { x, y: l.y, z, standX, standZ } });
    }
    for (const st of piece.meta.seats || []) {
      const l = seatLocal(st);
      const [x, z] = toWorld([l.x, l.z], pl);
      const [standX, standZ] = toWorld([l.standX, l.standZ], pl);
      seats.push({ key: pl.id, seatId: st.id, seat: st, world: { x, y: l.y, z, rot: l.rot + rot, standX, standZ } });
    }
    placed.push({ pl, piece });
    roomFrames.push([pl, piece.group, piece.meta]);
  }

  group.updateMatrixWorld(true);
  collectFrames(THREE, shell.group, shellKey, sm, ([x, z]) => [x * scale, z * scale], frames);
  for (const [pl, g, meta] of roomFrames) collectFrames(THREE, g, pl.id, meta, (p) => toWorld(p, pl), frames);

  const issues = validateFloor({
    walkable,
    shellObstacles: (shell.colliders || []).map((c) => ({ x: c.x, z: c.z, w: c.w, d: c.d, rot: c.rot || 0 })),
    rooms: placed.map(({ pl, piece }) => ({ id: pl.id, meta: piece.meta, x: pl.x, z: pl.z, rot: pl.rot || 0 })),
    connections: floorLayout?.connections || [],
  });

  return { group, segments, frames, points, seats, elevators, walkable, anchors, roomSpawns, issues, missingRooms, placeholderRooms, updaters };
}
