// Room contract: every room / floor-shell piece is a plain ES module exporting
// `meta` and `build(THREE, ctx) -> { group, colliders, update? }`.
// Coordinates are room-local metres, origin at the floor centre, +X east, -Z north.
// Walls are WALL_T thick and CENTRED on the room outline (N z=-d/2, E x=+w/2, S z=+d/2,
// W x=-w/2), so the inner face is WALL_T/2 inside the outline. Collision (wallSegments)
// uses the outline itself.

import { CUT_MARGIN } from '../world/cutaway.js';
import { CONTENT_LIMITS, TEXT_KEY_RE } from './text.js';

export const LIMITS = {
  minRoomSize: 7,
  minDoorWidth: 1.8,
  minDoorHeight: 2.6,
  minWalkway: 1.5,
  maxTriangles: 40000,
  maxMeshes: 150,
};

export const WALL_T = 0.2;
// Trần tự động của khung tầng (meta.ceilingHeight) phải cao hơn mức này (m)
export const MIN_CEILING_HEIGHT = 2.6;
// Frame surface sits this far in front of the wall's inner face (WALL_T/2 + FRAME_INSET from the outline).
export const FRAME_INSET = 0.02;
export const WALLS = ['N', 'E', 'S', 'W'];

const ID_RE = /^[A-Za-z0-9_-]+$/;
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const fmt = (n) => String(Math.round(n * 100) / 100);
const EPS = 1e-6;

export function wallLength(meta, wall) {
  return wall === 'N' || wall === 'S' ? meta.size.w : meta.size.d;
}

// ---- luật đặt cửa / khung trên một tường (validateMeta và trình sửa phòng trong trang quản trị dùng chung)
// Nửa chiều dài dùng được của tường: chừa WALL_T ở mỗi đầu (góc tường).
export const wallHalf = (meta, wall) => wallLength(meta, wall) / 2 - WALL_T;
// Một khoảng rộng `width` tâm ở `offset` có nằm gọn trong tường không.
export const spanFits = (meta, wall, offset, width) => Math.abs(offset || 0) + width / 2 <= wallHalf(meta, wall) + EPS;
// Khoảng trống giữa hai cửa cùng tường (âm = chồng nhau).
export const doorGap = (a, b) => Math.abs((a.offset || 0) - (b.offset || 0)) - (a.width + b.width) / 2;
// Khung tường đè lên cửa cùng tường: chồng theo chiều ngang và mép dưới khung thấp hơn đỉnh cửa.
export function frameHitsDoor(f, dr) {
  const gap = Math.abs((f.offset || 0) - (dr.offset || 0)) - (f.w + dr.width) / 2;
  const below = f.y - f.h / 2 < (isNum(dr.height) ? dr.height : LIMITS.minDoorHeight) - EPS;
  return gap < -EPS && below;
}
// Khoảng trống giữa hai khung cùng tường (âm = chồng nhau; nên ≥ FRAME_GAP).
export const FRAME_GAP = 0.4;
export function frameGap(a, b) {
  const gapX = Math.abs((a.offset || 0) - (b.offset || 0)) - (a.w + b.w) / 2;
  const gapY = Math.abs(a.y - b.y) - (a.h + b.h) / 2;
  return Math.max(gapX, gapY);
}

// Position along a wall: s = offset (positive = right when standing inside facing the wall),
// t = distance inward from the outline.
function wallPoint(meta, wall, s, t = 0) {
  const { w, d } = meta.size;
  switch (wall) {
    case 'N': return [s, -d / 2 + t];
    case 'E': return [w / 2 - t, s];
    case 'S': return [-s, d / 2 - t];
    case 'W': return [-w / 2 + t, -s];
    default: throw new Error(`Tường không hợp lệ: ${wall}`);
  }
}

const NORMALS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
// rotation.y that turns a +Z-facing plane to face into the room from this wall
const FACING_ROT = { N: 0, E: -Math.PI / 2, S: Math.PI, W: Math.PI / 2 };

export function doorLocal(meta, door) {
  const [x, z] = wallPoint(meta, door.wall, door.offset || 0);
  const [nx, nz] = NORMALS[door.wall];
  return { x, z, nx, nz, width: door.width };
}

// A frame with explicit numeric x and z (standees, shell frames) is placed as-is, whatever its kind.
export function frameLocal(meta, frame) {
  if (isNum(frame.x) && isNum(frame.z)) {
    return {
      x: frame.x,
      y: isNum(frame.y) ? frame.y : 0.3 + frame.h / 2,
      z: frame.z,
      rotY: (-(frame.rot || 0) * Math.PI) / 180,
    };
  }
  const [x, z] = wallPoint(meta, frame.wall, frame.offset || 0, WALL_T / 2 + FRAME_INSET);
  return { x, y: frame.y, z, rotY: FACING_ROT[frame.wall] };
}

export function pointLocal(meta, point) {
  const { x, z } = point;
  const y = isNum(point.y) ? point.y : 1.6;
  if (isNum(point.standX) && isNum(point.standZ)) {
    return { x, y, z, standX: point.standX, standZ: point.standZ };
  }
  const sx = meta.spawn?.x ?? 0;
  const sz = meta.spawn?.z ?? 0;
  const len = Math.hypot(sx - x, sz - z);
  const [ux, uz] = len < EPS ? [0, 1] : [(sx - x) / len, (sz - z) / len];
  return { x, y, z, standX: x + ux * 1.2, standZ: z + uz * 1.2 };
}

// A seat (ghế ngồi xem): x, z is where the sitter's eyes are above, y the floor height under the seat (tier),
// rot the facing (degrees clockwise, 0 = +Z, like frames), standX/standZ the aisle spot where the visitor
// stands before sitting down and after standing up (default: the seat itself).
export function seatLocal(seat) {
  const y = isNum(seat.y) ? seat.y : 0;
  const has = isNum(seat.standX) && isNum(seat.standZ);
  return {
    x: seat.x,
    y,
    z: seat.z,
    rot: seat.rot,
    standX: has ? seat.standX : seat.x,
    standZ: has ? seat.standZ : seat.z,
  };
}

export function isWallOpen(meta, wall) {
  return meta?.walls?.[wall]?.kind === 'open';
}

export function frameAttachedWall(meta, frame) {
  if (!frame || typeof frame !== 'object') return null;
  if ((frame.kind || 'wall') === 'wall' && !(isNum(frame.x) && isNum(frame.z))) {
    return WALLS.includes(frame.wall) ? frame.wall : null;
  }
  const attached = meta?.displayZones?.[frame.id]?.attachedWall;
  return WALLS.includes(attached) ? attached : null;
}

export function isWallFrameOnOpenWall(meta, frame) {
  const w = frameAttachedWall(meta, frame);
  return Boolean(w && isWallOpen(meta, w));
}

// Solid intervals [a, b] (in offset coordinates) of one wall, with the given doors cut out.
export function wallIntervals(meta, wall, openDoorIds) {
  if (isWallOpen(meta, wall)) return [];
  const half = wallLength(meta, wall) / 2;
  const holes = (meta.doors || [])
    .filter((dr) => dr.wall === wall && (!openDoorIds || openDoorIds.includes(dr.id)))
    .map((dr) => [(dr.offset || 0) - dr.width / 2, (dr.offset || 0) + dr.width / 2])
    .sort((p, q) => p[0] - q[0]);
  const out = [];
  let cur = -half;
  for (const [a, b] of holes) {
    if (a > cur + EPS) out.push([cur, Math.min(a, half)]);
    cur = Math.max(cur, b);
  }
  if (half > cur + EPS) out.push([cur, half]);
  return out;
}

export function wallSegments(meta, openDoorIds) {
  const segs = [];
  for (const wall of WALLS) {
    for (const [a, b] of wallIntervals(meta, wall, openDoorIds)) {
      const [ax, az] = wallPoint(meta, wall, a);
      const [bx, bz] = wallPoint(meta, wall, b);
      segs.push([ax, az, bx, bz]);
    }
  }
  return segs;
}

// ---------------------------------------------------------------- validateMeta

function checkSize(meta, errors, isShell) {
  const s = meta.size;
  if (!s || typeof s !== 'object') {
    if (!isShell) errors.push('Thiếu size { w, d, h }');
    return false;
  }
  let ok = true;
  for (const k of ['w', 'd', 'h']) {
    if (!isNum(s[k]) || s[k] <= 0) {
      errors.push(`size.${k} phải là số dương (đang là ${s[k]})`);
      ok = false;
    }
  }
  if (!ok || isShell) return ok;
  const min = LIMITS.minRoomSize;
  if (s.w < min) errors.push(`Phòng rộng ${fmt(s.w)} m – tối thiểu ${min} m`);
  if (s.d < min) errors.push(`Phòng sâu ${fmt(s.d)} m – tối thiểu ${min} m`);
  if (s.h < LIMITS.minDoorHeight) errors.push(`Phòng cao ${fmt(s.h)} m – tối thiểu ${LIMITS.minDoorHeight} m`);
  return true;
}

function checkIdList(list, label, errors) {
  const seen = new Set();
  list.forEach((item, i) => {
    if (!item || typeof item !== 'object') {
      errors.push(`${label} thứ ${i + 1} không hợp lệ`);
      return;
    }
    if (typeof item.id !== 'string' || !ID_RE.test(item.id)) {
      errors.push(`${label} thứ ${i + 1} có id không hợp lệ (${item.id}) – chỉ dùng chữ, số, - và _`);
    } else if (seen.has(item.id)) {
      errors.push(`${label} ${item.id} bị trùng id`);
    } else {
      seen.add(item.id);
    }
  });
}

function insideRoom(meta, x, z, margin = 0) {
  return Math.abs(x) <= meta.size.w / 2 - margin + EPS && Math.abs(z) <= meta.size.d / 2 - margin + EPS;
}

function checkDoors(meta, errors, sizeOk) {
  const doors = meta.doors;
  checkIdList(doors, 'Cửa', errors);
  for (const dr of doors) {
    if (!dr || typeof dr !== 'object') continue;
    const name = `Cửa ${dr.id}`;
    if (!WALLS.includes(dr.wall)) {
      errors.push(`${name}: wall phải là N, E, S hoặc W (đang là ${dr.wall})`);
      continue;
    }
    if (dr.offset !== undefined && !isNum(dr.offset)) errors.push(`${name}: offset phải là số`);
    if (!isNum(dr.width)) errors.push(`${name}: thiếu width`);
    else if (dr.width < LIMITS.minDoorWidth - EPS)
      errors.push(`${name} rộng ${fmt(dr.width)} m – tối thiểu ${LIMITS.minDoorWidth} m`);
    if (!isNum(dr.height)) errors.push(`${name}: thiếu height`);
    else if (dr.height < LIMITS.minDoorHeight - EPS)
      errors.push(`${name} cao ${fmt(dr.height)} m – tối thiểu ${LIMITS.minDoorHeight} m`);
    if (!sizeOk || !isNum(dr.width)) continue;
    const off = dr.offset || 0;
    if (!spanFits(meta, dr.wall, off, dr.width)) {
      errors.push(
        `${name} vượt ra ngoài tường ${dr.wall} (offset ${fmt(off)} m, rộng ${fmt(dr.width)} m, ` +
          `tường dài ${fmt(wallLength(meta, dr.wall))} m)`,
      );
    }
    if (isNum(dr.height) && dr.height > meta.size.h + EPS) {
      errors.push(`${name} cao ${fmt(dr.height)} m – vượt chiều cao phòng ${fmt(meta.size.h)} m`);
    }
  }
  // overlapping doors on one wall
  for (let i = 0; i < doors.length; i++) {
    for (let j = i + 1; j < doors.length; j++) {
      const a = doors[i];
      const b = doors[j];
      if (!a || !b || a.wall !== b.wall || !isNum(a.width) || !isNum(b.width)) continue;
      if (doorGap(a, b) < -EPS) errors.push(`Cửa ${a.id} và cửa ${b.id} chồng lên nhau trên tường ${a.wall}`);
    }
  }
}

// Optional standX/standZ (where the visitor stands to look at / use the thing): both or none, inside the room.
function checkStandSpot(meta, item, name, errors, sizeOk) {
  const hasSX = item.standX !== undefined;
  const hasSZ = item.standZ !== undefined;
  if (hasSX !== hasSZ || (hasSX && (!isNum(item.standX) || !isNum(item.standZ)))) {
    errors.push(`${name}: standX và standZ phải cùng có (là số) hoặc cùng bỏ trống`);
    return;
  }
  if (hasSX && sizeOk && !insideRoom(meta, item.standX, item.standZ, WALL_T)) {
    errors.push(`${name}: chỗ đứng (${fmt(item.standX)}, ${fmt(item.standZ)}) nằm ngoài phòng`);
  }
}

function checkFrames(meta, errors, warnings, sizeOk, isShell) {
  const frames = meta.frames;
  checkIdList(frames, 'Khung', errors);
  const wallFrames = [];
  for (const f of frames) {
    if (!f || typeof f !== 'object') continue;
    const name = `Khung ${f.id}`;
    const kind = f.kind || 'wall';
    for (const k of ['w', 'h']) {
      if (!isNum(f[k]) || f[k] <= 0) errors.push(`${name}: ${k} phải là số dương`);
    }
    checkStandSpot(meta, f, name, errors, sizeOk);
    if (isWallFrameOnOpenWall(meta, f)) continue;
    if (kind === 'standee') {
      if (!isNum(f.x) || !isNum(f.z)) errors.push(`${name}: standee cần x, z`);
      else if (sizeOk && !insideRoom(meta, f.x, f.z, WALL_T)) errors.push(`${name}: standee nằm ngoài phòng`);
      if (f.rot !== undefined && !isNum(f.rot)) errors.push(`${name}: rot phải là số`);
      continue;
    }
    if (kind !== 'wall') {
      errors.push(`${name}: kind phải là 'wall' hoặc 'standee' (đang là ${f.kind})`);
      continue;
    }
    // Shells have no meta.size: their frames are placed by explicit x, z (+ optional rot, y).
    if (isShell && isNum(f.x) && isNum(f.z)) {
      if (f.rot !== undefined && !isNum(f.rot)) errors.push(`${name}: rot phải là số`);
      if (f.y !== undefined && !isNum(f.y)) errors.push(`${name}: y phải là số`);
      continue;
    }
    if (!WALLS.includes(f.wall)) {
      errors.push(`${name}: wall phải là N, E, S hoặc W (đang là ${f.wall})`);
      continue;
    }
    if (f.offset !== undefined && !isNum(f.offset)) errors.push(`${name}: offset phải là số`);
    if (!isNum(f.y)) errors.push(`${name}: thiếu y (độ cao tâm khung)`);
    if (!sizeOk) {
      errors.push(`${name}: khung tường cần meta.size`);
      continue;
    }
    if (!isNum(f.w) || !isNum(f.h) || !isNum(f.y)) continue;
    const off = f.offset || 0;
    if (!spanFits(meta, f.wall, off, f.w)) {
      errors.push(`${name} vượt ra ngoài tường ${f.wall} (offset ${fmt(off)} m, rộng ${fmt(f.w)} m)`);
    }
    if (f.y - f.h / 2 < -EPS || f.y + f.h / 2 > meta.size.h + EPS) {
      errors.push(`${name} ở độ cao ${fmt(f.y)} m, cao ${fmt(f.h)} m – vượt khỏi sàn hoặc trần`);
    }
    for (const dr of meta.doors) {
      if (!dr || dr.wall !== f.wall || !isNum(dr.width)) continue;
      if (frameHitsDoor(f, dr)) errors.push(`${name} đè lên cửa ${dr.id}`);
    }
    wallFrames.push({ f, off });
  }
  for (let i = 0; i < wallFrames.length; i++) {
    for (let j = i + 1; j < wallFrames.length; j++) {
      const a = wallFrames[i];
      const b = wallFrames[j];
      if (a.f.wall !== b.f.wall) continue;
      const gap = frameGap(a.f, b.f);
      if (gap < -EPS) errors.push(`Khung ${a.f.id} và khung ${b.f.id} chồng lên nhau`);
      else if (gap < FRAME_GAP - EPS)
        warnings.push(`Khung ${a.f.id} và khung ${b.f.id} chỉ cách nhau ${fmt(gap)} m – nên ≥ ${FRAME_GAP} m`);
    }
  }
}

function checkPoints(meta, errors, sizeOk) {
  const points = meta.points;
  checkIdList(points, 'Điểm', errors);
  for (const p of points) {
    if (!p || typeof p !== 'object') continue;
    const name = `Điểm ${p.id}`;
    if (typeof p.title !== 'string' || !p.title) errors.push(`${name}: thiếu title`);
    if (typeof p.desc !== 'string') errors.push(`${name}: thiếu desc`);
    if (p.tag !== undefined && typeof p.tag !== 'string') errors.push(`${name}: tag phải là chuỗi`);
    if (p.specs !== undefined) {
      const okSpecs =
        Array.isArray(p.specs) && p.specs.every((s) => s && typeof s.label === 'string' && s.value !== undefined);
      if (!okSpecs) errors.push(`${name}: specs phải là mảng { label, value }`);
    }
    if (!isNum(p.x) || !isNum(p.z)) {
      errors.push(`${name}: cần x, z`);
      continue;
    }
    if (p.y !== undefined && !isNum(p.y)) errors.push(`${name}: y phải là số`);
    checkStandSpot(meta, p, name, errors, sizeOk);
    if (sizeOk && !insideRoom(meta, p.x, p.z)) errors.push(`${name} (${fmt(p.x)}, ${fmt(p.z)}) nằm ngoài phòng`);
  }
}

// meta.texts: { khoá: { label, default, multiline?, maxLength? } } – chữ vẽ admin sửa được (lib/rooms/text.js).
function checkTexts(texts, errors) {
  if (!texts || typeof texts !== 'object' || Array.isArray(texts)) {
    errors.push('texts phải là đối tượng { khoá: { label, default } }');
    return;
  }
  for (const [k, d] of Object.entries(texts)) {
    const name = `Chữ ${k}`;
    if (!TEXT_KEY_RE.test(k)) errors.push(`${name}: khoá chỉ dùng chữ, số, . - _ (≤ 64 ký tự)`);
    if (!d || typeof d !== 'object') {
      errors.push(`${name}: cần { label, default }`);
      continue;
    }
    if (typeof d.label !== 'string' || !d.label) errors.push(`${name}: thiếu label (tên hiện trong trang quản trị)`);
    if (typeof d.default !== 'string' || !d.default.trim()) errors.push(`${name}: thiếu default (chữ mặc định)`);
    if (d.multiline !== undefined && typeof d.multiline !== 'boolean') errors.push(`${name}: multiline phải là true / false`);
    if (d.maxLength !== undefined && !(Number.isInteger(d.maxLength) && d.maxLength > 0 && d.maxLength <= CONTENT_LIMITS.text)) {
      errors.push(`${name}: maxLength phải là số nguyên 1–${CONTENT_LIMITS.text}`);
    }
    const max = Number.isInteger(d.maxLength) ? d.maxLength : CONTENT_LIMITS.text;
    if (typeof d.default === 'string' && d.default.length > max) errors.push(`${name}: default dài hơn maxLength ${max}`);
  }
}

function checkSeats(meta, errors, sizeOk) {
  const seats = meta.seats;
  checkIdList(seats, 'Ghế', errors);
  for (const st of seats) {
    if (!st || typeof st !== 'object') continue;
    const name = `Ghế ${st.id}`;
    if (!isNum(st.x) || !isNum(st.z)) {
      errors.push(`${name}: cần x, z là số`);
      continue;
    }
    if (!isNum(st.rot)) errors.push(`${name}: cần rot (hướng nhìn, độ) là số`);
    if (st.y !== undefined && !isNum(st.y)) errors.push(`${name}: y (độ cao sàn chỗ ghế) phải là số`);
    checkStandSpot(meta, st, name, errors, sizeOk);
    if (sizeOk && !insideRoom(meta, st.x, st.z, WALL_T)) errors.push(`${name} (${fmt(st.x)}, ${fmt(st.z)}) nằm ngoài phòng`);
  }
}

function checkShell(meta, errors) {
  const wk = meta.walkable;
  const okWalk =
    Array.isArray(wk) && wk.length >= 3 && wk.every((p) => Array.isArray(p) && isNum(p[0]) && isNum(p[1]));
  if (!okWalk) errors.push('Khung tầng cần walkable: mảng ≥ 3 điểm [x, z]');
  if (!Array.isArray(meta.elevators)) errors.push('Khung tầng cần elevators (mảng)');
  // height: chiều cao khung tầng (tường, trần sảnh) – tour cắt kiểu nhà búp bê ngay dưới mức này
  if (meta.height !== undefined && (!isNum(meta.height) || meta.height <= 0)) {
    errors.push(`height (chiều cao khung tầng) phải là số dương (đang là ${meta.height})`);
  }
  // ceilingHeight: trần tự động (lib/world/assembleFloor.js) phủ walkable, chừa lỗ cho các phòng. Phải cao hơn mặt cắt
  // nhà búp bê của khung tầng (height − CUT_MARGIN) để camera góc ba trên cao vẫn bỏ được trần.
  if (meta.ceilingHeight !== undefined) {
    if (!isNum(meta.ceilingHeight) || meta.ceilingHeight <= MIN_CEILING_HEIGHT) {
      errors.push(`ceilingHeight (trần tự động) phải là số lớn hơn ${MIN_CEILING_HEIGHT} m (đang là ${meta.ceilingHeight})`);
    } else if (isNum(meta.height) && meta.ceilingHeight <= meta.height - CUT_MARGIN) {
      errors.push(`ceilingHeight ${fmt(meta.ceilingHeight)} m phải cao hơn mặt cắt khung tầng ${fmt(meta.height - CUT_MARGIN)} m`);
    }
  }
  if (meta.anchors !== undefined) {
    if (!meta.anchors || typeof meta.anchors !== 'object') errors.push('anchors phải là đối tượng { tên: { x, z } }');
    else
      for (const [k, a] of Object.entries(meta.anchors)) {
        if (!a || !isNum(a.x) || !isNum(a.z)) errors.push(`Anchor ${k} cần x, z`);
      }
  }
}

export function validateMeta(meta, { expectedId, isShell = false } = {}) {
  const errors = [];
  const warnings = [];
  if (!meta || typeof meta !== 'object') return { errors: ['Thiếu export meta'], warnings };

  if (typeof meta.id !== 'string' || !ID_RE.test(meta.id)) {
    errors.push(`id không hợp lệ (${meta.id}) – chỉ dùng chữ, số, - và _`);
  } else if (expectedId !== undefined && meta.id !== expectedId) {
    errors.push(`id "${meta.id}" khác tên file "${expectedId}"`);
  }
  if (typeof meta.name !== 'string' || !meta.name) errors.push('Thiếu name (tên hiển thị)');

  const sizeOk = checkSize(meta, errors, isShell);

  if (Array.isArray(meta.doors)) checkDoors(meta, errors, sizeOk);
  else if (meta.doors !== undefined || !isShell) errors.push('doors phải là mảng');
  if (!isShell && Array.isArray(meta.doors) && meta.doors.length === 0 && !WALLS.some((w) => isWallOpen(meta, w))) {
    errors.push('Phòng cần ít nhất một cửa');
  }

  const doorsArr = Array.isArray(meta.doors) ? meta.doors : [];
  if (Array.isArray(meta.frames)) checkFrames({ ...meta, doors: doorsArr }, errors, warnings, sizeOk, isShell);
  else if (meta.frames !== undefined) errors.push('frames phải là mảng');
  else warnings.push('Không có khung ảnh (frames)');

  if (meta.points !== undefined) {
    if (Array.isArray(meta.points)) checkPoints(meta, errors, sizeOk);
    else errors.push('points phải là mảng');
  }

  if (meta.texts !== undefined) checkTexts(meta.texts, errors);

  if (meta.seats !== undefined) {
    if (Array.isArray(meta.seats)) checkSeats(meta, errors, sizeOk);
    else errors.push('seats phải là mảng');
  }

  const sp = meta.spawn;
  if (sp === undefined) {
    if (!isShell) errors.push('Thiếu spawn { x, z, facing }');
  } else if (!sp || !isNum(sp.x) || !isNum(sp.z)) {
    errors.push('spawn cần x, z là số');
  } else {
    if (sizeOk && !insideRoom(meta, sp.x, sp.z, WALL_T)) {
      errors.push(`spawn (${fmt(sp.x)}, ${fmt(sp.z)}) nằm ngoài phòng`);
    }
    if (sp.facing !== undefined && !WALLS.includes(sp.facing)) {
      errors.push(`spawn.facing phải là N, E, S hoặc W (đang là ${sp.facing})`);
    }
  }

  if (isShell) checkShell(meta, errors);
  return { errors, warnings };
}

// --------------------------------------------------------------- validateBuild

export function countTriangles(object3d) {
  let n = 0;
  object3d.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    const g = o.geometry;
    const verts = g.index ? g.index.count : g.attributes?.position?.count || 0;
    const instances = o.isInstancedMesh ? o.count : 1;
    n += Math.floor(verts / 3) * instances;
  });
  return n;
}

export function validateBuild(meta, result, THREE) {
  const errors = [];
  const warnings = [];
  if (!result || typeof result !== 'object') return { errors: ['build() phải trả về { group, colliders }'], warnings };
  const { group, colliders, update } = result;
  const isObj = group && (group instanceof THREE.Object3D || group.isObject3D === true);
  if (!isObj) errors.push('build() phải trả về group là THREE.Object3D');

  if (!Array.isArray(colliders)) {
    errors.push('colliders phải là mảng { x, z, w, d }');
  } else {
    colliders.forEach((c, i) => {
      const ok =
        c &&
        ['x', 'z', 'w', 'd'].every((k) => isNum(c[k])) &&
        c.w > 0 &&
        c.d > 0 &&
        (c.rot === undefined || isNum(c.rot));
      if (!ok) errors.push(`Collider thứ ${i + 1} không hợp lệ: ${JSON.stringify(c)}`);
    });
  }

  if (update !== undefined && typeof update !== 'function') errors.push('update phải là hàm (dt, t)');

  if (isObj) {
    for (const f of Array.isArray(meta?.frames) ? meta.frames : []) {
      if (isWallFrameOnOpenWall(meta, f)) continue;
      const name = `frame:${f.id}`;
      const mesh = group.getObjectByName(name);
      if (!mesh) errors.push(`Thiếu mesh ${name}`);
      else if (!mesh.isMesh) errors.push(`${name} phải là Mesh`);
    }
    const tris = countTriangles(group);
    if (tris >= LIMITS.maxTriangles) {
      errors.push(`Phòng có ${tris} tam giác – tối đa ${LIMITS.maxTriangles}`);
    }
    let meshes = 0;
    let points = 0;
    group.traverse((o) => {
      if (o.isMesh) meshes++;
      if (o.isLight) {
        if (o.isPointLight) points++;
        else warnings.push(`Không nên thêm đèn ${o.type} – tour đã có ánh sáng`);
      }
    });
    if (meshes > LIMITS.maxMeshes) warnings.push(`Phòng có ${meshes} mesh – nên dưới ${LIMITS.maxMeshes}`);
    if (points > 2) warnings.push(`Phòng có ${points} PointLight – tối đa 2`);
  }
  return { errors, warnings };
}

// ------------------------------------------------------------ checkWalkability

const CELL = 0.25;

function pointSegDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz;
  let t = len2 === 0 ? 0 : ((px - ax) * dx + (pz - az) * dz) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

// Distance from a point to an (optionally rotated, degrees clockwise from above) rectangle.
function pointRectDist(px, pz, c) {
  let lx = px - c.x;
  let lz = pz - c.z;
  if (c.rot) {
    const t = (-c.rot * Math.PI) / 180;
    const cs = Math.cos(t);
    const sn = Math.sin(t);
    [lx, lz] = [lx * cs - lz * sn, lx * sn + lz * cs];
  }
  const dx = Math.max(Math.abs(lx) - c.w / 2, 0);
  const dz = Math.max(Math.abs(lz) - c.d / 2, 0);
  return Math.hypot(dx, dz);
}

// Grid flood fill for one player radius.
// -> { blockedDoors: [doorId], liveDoors: [doorId], targets: [{ label, missing: [doorId] }] }
function reachability(meta, colliders, radius) {
  const { w, d } = meta.size;
  const nx = Math.max(1, Math.floor(w / CELL));
  const nz = Math.max(1, Math.floor(d / CELL));
  const x0 = -w / 2 + (w - nx * CELL) / 2 + CELL / 2;
  const z0 = -d / 2 + (d - nz * CELL) / 2 + CELL / 2;
  const cx = (i) => x0 + i * CELL;
  const cz = (j) => z0 + j * CELL;
  const segs = wallSegments(meta);
  const free = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) {
    for (let i = 0; i < nx; i++) {
      const px = cx(i);
      const pz = cz(j);
      let ok = true;
      for (const s of segs) {
        if (pointSegDist(px, pz, ...s) < radius) { ok = false; break; }
      }
      if (ok) {
        for (const c of colliders) {
          if (pointRectDist(px, pz, c) < radius) { ok = false; break; }
        }
      }
      free[j * nx + i] = ok ? 1 : 0;
    }
  }

  // nearest free cell whose centre is within tol of (x, z), or -1
  const nearestFree = (x, z, tol) => {
    let best = -1;
    let bestD = Infinity;
    const r = Math.ceil(tol / CELL) + 1;
    const ci = Math.round((x - x0) / CELL);
    const cj = Math.round((z - z0) / CELL);
    for (let j = cj - r; j <= cj + r; j++) {
      for (let i = ci - r; i <= ci + r; i++) {
        if (i < 0 || j < 0 || i >= nx || j >= nz || !free[j * nx + i]) continue;
        const dd = Math.hypot(cx(i) - x, cz(j) - z);
        if (dd <= tol + EPS && dd < bestD) { bestD = dd; best = j * nx + i; }
      }
    }
    return best;
  };

  const flood = (starts) => {
    const list = Array.isArray(starts) ? starts : [starts];
    const seen = new Uint8Array(nx * nz);
    const queue = [];
    for (const start of list) {
      if (start >= 0 && free[start] && !seen[start]) { seen[start] = 1; queue.push(start); }
    }
    for (let q = 0; q < queue.length; q++) {
      const k = queue[q];
      const i = k % nx;
      const j = (k - i) / nx;
      const nb = [];
      if (i > 0) nb.push(k - 1);
      if (i < nx - 1) nb.push(k + 1);
      if (j > 0) nb.push(k - nx);
      if (j < nz - 1) nb.push(k + nx);
      for (const n of nb) {
        if (free[n] && !seen[n]) { seen[n] = 1; queue.push(n); }
      }
    }
    return seen;
  };

  // targets: { label, cell }
  const targets = [];
  const addTarget = (label, x, z, tol) => targets.push({ label, cell: nearestFree(x, z, tol) });
  if (meta.spawn) addTarget('spawn', meta.spawn.x, meta.spawn.z, 0.3);
  for (const f of meta.frames || []) {
    if (isWallFrameOnOpenWall(meta, f)) continue;
    const fl = frameLocal(meta, f);
    if (isNum(f.standX) && isNum(f.standZ)) {
      addTarget(`khung ${f.id}`, f.standX, f.standZ, 0.5); // xem từ xa (màn hình trên sân khấu)
    } else if ((f.kind || 'wall') === 'standee' || !NORMALS[f.wall]) {
      addTarget(`standee ${f.id}`, fl.x, fl.z, 1.0);
    } else {
      const [inx, inz] = NORMALS[f.wall].map((v) => -v);
      addTarget(`khung ${f.id}`, fl.x + inx, fl.z + inz, 0.5);
    }
  }
  for (const p of meta.points || []) {
    const pl = pointLocal(meta, p);
    addTarget(`điểm ${p.id}`, pl.standX, pl.standZ, 0.5);
  }
  for (const st of meta.seats || []) {
    const sl = seatLocal(st);
    addTarget(`ghế ${st.id}`, sl.standX, sl.standZ, 0.5);
  }

  const reachedBy = targets.map(() => []);
  const liveDoors = [];
  const blockedDoors = [];
  // Lối qua khung cửa: có một làn thẳng (trong bề rộng cửa) từ đường tường vào tới chỗ bắt đầu loang mà không vướng
  // vật cản – vật sát mặt trong tường (rèm, tủ) chắn ngang cửa thì ô bên trong vẫn trống nhưng không vào được.
  const doorwayOpen = (dr, inset) => {
    const off = dr.offset || 0;
    const half = dr.width / 2 - radius;
    if (half < -EPS) return false;
    const n = Math.max(1, Math.ceil((2 * Math.max(half, 0)) / (CELL / 2)));
    for (let k = 0; k <= n; k++) {
      const s = off - half + (2 * Math.max(half, 0) * k) / n;
      let ok = true;
      for (let t = 0; t <= inset + EPS && ok; t += 0.1) {
        const [px, pz] = wallPoint(meta, dr.wall, s, t);
        ok = colliders.every((c) => pointRectDist(px, pz, c) >= radius);
      }
      if (ok) return true;
    }
    return false;
  };
  for (const dr of meta.doors || []) {
    if (isWallOpen(meta, dr.wall)) continue;
    const dl = doorLocal(meta, dr);
    const inset = radius + 0.1;
    const start = doorwayOpen(dr, inset) ? nearestFree(dl.x - dl.nx * inset, dl.z - dl.nz * inset, 0.5) : -1;
    if (start < 0) {
      blockedDoors.push(dr.id);
      continue;
    }
    liveDoors.push(dr.id);
    const seen = flood(start);
    targets.forEach((t, k) => {
      if (t.cell >= 0 && seen[t.cell]) reachedBy[k].push(dr.id);
    });
  }
  for (const w of WALLS.filter((wall) => isWallOpen(meta, wall))) {
    const entryId = `open:${w}`;
    const half = wallHalf(meta, w);
    const inset = radius + 0.1;
    const samples = [0];
    for (let s = -half; s <= half + EPS; s += 0.5) samples.push(Math.min(s, half));
    if (half > 0) samples.push(half);
    const entryCells = [];
    const seenCells = new Set();
    for (const s of samples) {
      let ok = true;
      for (let t = 0; t <= inset + EPS && ok; t += 0.1) {
        const [px, pz] = wallPoint(meta, w, s, t);
        ok = colliders.every((c) => pointRectDist(px, pz, c) >= radius);
      }
      if (!ok) continue;
      const [ix, iz] = wallPoint(meta, w, s, inset);
      const cell = nearestFree(ix, iz, 0.5);
      if (cell >= 0 && !seenCells.has(cell)) {
        seenCells.add(cell);
        entryCells.push(cell);
      }
    }
    if (entryCells.length === 0) {
      blockedDoors.push(entryId);
      continue;
    }
    liveDoors.push(entryId);
    const seen = flood(entryCells);
    targets.forEach((t, k) => {
      if (t.cell >= 0 && seen[t.cell]) reachedBy[k].push(entryId);
    });
  }
  return {
    blockedDoors,
    liveDoors,
    targets: targets.map((t, k) => ({ label: t.label, missing: liveDoors.filter((id) => !reachedBy[k].includes(id)) })),
  };
}

// Hard errors at the player radius; warnings where a route exists but is narrower than
// LIMITS.minWalkway (i.e. it disappears at radius minWalkway / 2).
export function checkWalkability(meta, colliders = [], radius = 0.42) {
  const errors = [];
  const warnings = [];
  const narrow = reachability(meta, colliders, radius);
  for (const id of narrow.blockedDoors) errors.push(`Cửa ${id} bị chắn ngay lối vào`);
  if (narrow.liveDoors.length === 0) return { errors, warnings };
  for (const t of narrow.targets) {
    if (t.missing.length === 0) continue;
    if (t.missing.length === narrow.liveDoors.length) errors.push(`Không đi tới được ${t.label}`);
    else errors.push(`Không đi tới được ${t.label} (từ cửa ${t.missing.join(', ')})`);
  }

  const wideRadius = LIMITS.minWalkway / 2;
  if (wideRadius <= radius) return { errors, warnings };
  const wide = reachability(meta, colliders, wideRadius);
  for (const id of wide.blockedDoors) {
    if (narrow.liveDoors.includes(id)) warnings.push(`Lối vào cửa ${id} hẹp hơn ${LIMITS.minWalkway} m`);
  }
  wide.targets.forEach((t, k) => {
    if (narrow.targets[k].missing.length > 0) return; // already an error
    if (t.missing.length > 0) warnings.push(`Lối đi tới ${t.label} hẹp hơn ${LIMITS.minWalkway} m`);
  });
  return { errors, warnings };
}
