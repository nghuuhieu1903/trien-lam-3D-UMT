// Ghép khung tầng + các phòng theo bố cục thành một THREE.Group cùng dữ liệu va chạm / khung / điểm.
import { toWorld, rectEdges, pointInPolygon } from '../geometry/rect.js';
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

// Trần tự động cho khung tầng khai báo meta.ceilingHeight (ví dụ tầng 1: khung tầng không có trần, chỉ phòng có):
// walkable (đã nhân tỉ lệ) phẳng ở ceilingHeight, mặt quay xuống, chừa lỗ đúng khung w × d của mỗi phòng đã đặt
// (x, z, rot của bố cục – kéo phòng trong trang quản trị / xem bản nháp thì lỗ đi theo). Lỗ thu vào AUTO_CEILING_INSET:
// tường phòng nằm giữa đường bao (lấn ra ngoài WALL_T/2) nên mép trần khuất trong tường, không hở khe, không chồng mặt.
// Gắn vào shell.group (khung tầng dựng ở toạ độ thế giới) để mặt cắt nhà búp bê của khung tầng cắt luôn trần này.
export const AUTO_CEILING_INSET = 0.02;
const AUTO_CEILING_COLOR = '#F1F5F9';

function buildAutoCeiling(THREE, ctx, height, walkable, placed) {
  const v2 = ([x, z]) => new THREE.Vector2(x, z);
  const shape = new THREE.Shape(walkable.map(v2));
  for (const { pl, piece } of placed) {
    const size = piece.meta?.size;
    if (!size || !isNum(size.w) || !isNum(size.d)) continue;
    const hw = size.w / 2 - AUTO_CEILING_INSET;
    const hd = size.d / 2 - AUTO_CEILING_INSET;
    const corners = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map((c) => toWorld(c, pl));
    if (corners.every((pt) => pointInPolygon(pt, walkable))) {
      shape.holes.push(new THREE.Path(corners.map(v2)));
    }
  }
  const mat = ctx.mat('ceiling', {
    color: AUTO_CEILING_COLOR,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });
  mat.userData.ownedByAutoCeiling = true;
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat);
  mesh.rotation.x = Math.PI / 2; // hình (x, z) nằm ngang, mặt quay xuống
  mesh.position.y = height;
  mesh.name = 'auto-ceiling';
  return mesh;
}

function buildAutoCeilingLights(THREE, height, walkable, placed) {
  if (!walkable || walkable.length < 3) return null;
  const xs = walkable.map((p) => p[0]);
  const zs = walkable.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minZ = Math.min(...zs);
  const maxZ = Math.max(...zs);
  const cx = (minX + maxX) / 2;
  const cz = (minZ + maxZ) / 2;
  const step = 4.2;
  const margin = 0.7;
  const kx = Math.floor((maxX - cx) / step);
  const kz = Math.floor((maxZ - cz) / step);

  const roomsWithSize = placed
    .map(({ pl, piece }) => {
      const size = piece?.meta?.size;
      if (!size || !isNum(size.w) || !isNum(size.d)) return null;
      const t = ((pl.rot || 0) * Math.PI) / 180;
      return { x: pl.x, z: pl.z, cos: Math.cos(t), sin: Math.sin(t), hw: size.w / 2 + 0.8, hd: size.d / 2 + 0.8 };
    })
    .filter(Boolean);

  const pts = [];
  for (let ix = -kx; ix <= kx; ix++) {
    const x = cx + ix * step;
    for (let iz = -kz; iz <= kz; iz++) {
      const z = cz + iz * step;
      if (
        !pointInPolygon([x, z], walkable) ||
        !pointInPolygon([x - margin, z - margin], walkable) ||
        !pointInPolygon([x + margin, z - margin], walkable) ||
        !pointInPolygon([x + margin, z + margin], walkable) ||
        !pointInPolygon([x - margin, z + margin], walkable)
      ) {
        continue;
      }
      let clear = true;
      for (const r of roomsWithSize) {
        const dx = x - r.x;
        const dz = z - r.z;
        const lx = dx * r.cos + dz * r.sin;
        const lz = -dx * r.sin + dz * r.cos;
        if (Math.abs(lx) < r.hw && Math.abs(lz) < r.hd) {
          clear = false;
          break;
        }
      }
      if (clear) pts.push([x, z]);
    }
  }

  if (pts.length === 0) return null;

  const h = 0.24;
  const y = height - 0.008;
  const pos = new Float32Array(pts.length * 12);
  const norm = new Float32Array(pts.length * 12);
  const idx = pts.length * 4 > 65535 ? new Uint32Array(pts.length * 6) : new Uint16Array(pts.length * 6);
  pts.forEach(([x, z], i) => {
    const v = i * 4;
    const p = v * 3;
    pos[p] = x - h;     pos[p + 1] = y; pos[p + 2] = z - h;
    pos[p + 3] = x + h; pos[p + 4] = y; pos[p + 5] = z - h;
    pos[p + 6] = x + h; pos[p + 7] = y; pos[p + 8] = z + h;
    pos[p + 9] = x - h; pos[p + 10] = y; pos[p + 11] = z + h;
    for (let k = 0; k < 4; k++) norm[p + k * 3 + 1] = -1;
    const q = i * 6;
    idx[q] = v; idx[q + 1] = v + 1; idx[q + 2] = v + 2;
    idx[q + 3] = v; idx[q + 4] = v + 2; idx[q + 5] = v + 3;
  });

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));

  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    }),
  );
  mesh.name = 'auto-ceiling-lights';
  return mesh;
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

  let ceiling = null;
  if (isNum(sm.ceilingHeight)) {
    for (const name of ['ceiling', 'ceiling-lights', 'auto-ceiling', 'auto-ceiling-lights']) {
      const old = shell.group.getObjectByName(name);
      if (!old) continue;
      old.parent?.remove(old);
      old.geometry?.dispose?.();
      const mats = Array.isArray(old.material) ? old.material : old.material ? [old.material] : [];
      for (const m of mats) {
        if (!m?.userData?.shared && (!m?.userData?.surface || m?.userData?.ownedByAutoCeiling)) {
          for (const v of Object.values(m)) {
            if (v?.isTexture && !v.userData?.shared) v.dispose?.();
          }
          m?.dispose?.();
        }
      }
    }
    ceiling = buildAutoCeiling(THREE, ctx, sm.ceilingHeight, walkable, placed);
    shell.group.add(ceiling);
    const ceilingLights = buildAutoCeilingLights(THREE, sm.ceilingHeight, walkable, placed);
    if (ceilingLights) shell.group.add(ceilingLights);
  }
  const ceilingHeight = isNum(sm.ceilingHeight) ? sm.ceilingHeight : (isNum(sm.height) ? sm.height : null);

  group.updateMatrixWorld(true);
  collectFrames(THREE, shell.group, shellKey, sm, ([x, z]) => [x * scale, z * scale], frames);
  for (const [pl, g, meta] of roomFrames) collectFrames(THREE, g, pl.id, meta, (p) => toWorld(p, pl), frames);

  const issues = validateFloor({
    walkable,
    shellObstacles: (shell.colliders || []).map((c) => ({ x: c.x, z: c.z, w: c.w, d: c.d, rot: c.rot || 0 })),
    rooms: placed.map(({ pl, piece }) => ({ id: pl.id, meta: piece.meta, x: pl.x, z: pl.z, rot: pl.rot || 0 })),
    connections: floorLayout?.connections || [],
  });

  return { group, segments, frames, points, seats, elevators, walkable, anchors, roomSpawns, issues, missingRooms, placeholderRooms, updaters, ceiling, ceilingHeight };
}
