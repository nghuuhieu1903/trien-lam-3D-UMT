// Động cơ Gợi ý chỗ treo thông minh & Xử lý kéo thả khung ảnh: logic thuần, không DOM.
import { fits, isWallFrame, snap, WALL_PALETTE } from './roomEdit.js';
import { wallHalf, frameGap, WALL_T } from '../rooms/contract.js';
import { pointInPolygon } from '../geometry/rect.js';

const EPS = 1e-6;
const r3 = (v) => Math.round(v * 1000) / 1000 + 0;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

function pointSegDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz;
  let t = len2 === 0 ? 0 : ((px - ax) * dx + (pz - az) * dz) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

function pointSegProject(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz;
  let t = len2 === 0 ? 0 : ((px - ax) * dx + (pz - az) * dz) / len2;
  t = Math.max(0, Math.min(1, t));
  return [ax + t * dx, az + t * dz];
}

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
  const dz = Math.max(Math.abs(lz) - (c.d ?? c.h ?? 1) / 2, 0);
  return Math.hypot(dx, dz);
}

// ------------------------------------------------------------------ sizeForImage
export function sizeForImage(image, kind = 'wall', isShell = false) {
  if (kind === 'standee') {
    return { w: 0.8, h: 2.0, y: 1.3 };
  }
  if (image && typeof image.w === 'number' && typeof image.h === 'number' && image.w > 0 && image.h > 0) {
    const aspect = image.w / image.h;
    if (aspect >= 1.25) return { w: 1.6, h: 1.1, y: 1.7 };
    if (aspect >= 0.85) return { w: 1.2, h: 1.2, y: 1.7 };
    return { w: 1.0, h: 1.4, y: 1.7 };
  }
  return { w: isShell ? 1.6 : 1.2, h: isShell ? 1.1 : 0.9, y: 1.7 };
}

// ------------------------------------------------------------------ rankFramesForImage
export function rankFramesForImage(frames, entries, image) {
  if (!image || typeof image.w !== 'number' || typeof image.h !== 'number' || image.w <= 0 || image.h <= 0) {
    return new Set();
  }
  const imgAspect = image.w / image.h;
  const emptyFrames = (frames || []).filter((f) => !entries?.[f.id]);
  const scored = emptyFrames
    .map((f) => {
      const frameAspect = f.w && f.h ? f.w / f.h : 1;
      const score = Math.exp(-Math.abs(Math.log(imgAspect / frameAspect)));
      return { id: f.id, score };
    })
    .sort((a, b) => b.score - a.score);

  // Lọc theo ngưỡng khớp tỉ lệ (khoảng >= 0.78 để khớp tốt cả 16:9 với 1.6x1.1 và 9:16 với 1.0x1.4)
  const threshold = scored.some((s) => s.score >= 0.82) ? 0.80 : 0.75;
  const filtered = scored.filter((s) => s.score >= threshold);
  return new Set((filtered.length > 0 ? filtered : scored.slice(0, 2)).slice(0, 4).map((s) => s.id));
}

// ------------------------------------------------------------------ recommendSpots
export function recommendSpots(meta, { isShell = false, rooms = [], elevators = [], colliders = [], image = null } = {}) {
  if (!meta) return [];
  const elevList = elevators.length > 0 ? elevators : (meta.elevators || []);
  const roomList = rooms.length > 0 ? rooms : (meta.rooms || []);
  const colList = colliders.length > 0 ? colliders : (meta.colliders || []);

  const wallSpots = [];
  const standeeSpots = [];

  if (!isShell && meta.size) {
    const wallDim = sizeForImage(image, 'wall', false);
    const standeeDim = sizeForImage(image, 'standee', false);
    const WALLS = ['N', 'E', 'S', 'W'];

    // 1. Quét 4 tường phòng
    for (const wall of WALLS) {
      if (meta.walls?.[wall]?.kind === 'glass') continue;
      const half = wallHalf(meta, wall);
      const minOff = -half + wallDim.w / 2;
      const maxOff = half - wallDim.w / 2;
      if (maxOff < minOff) continue;

      const span = maxOff - minOff;
      const count = Math.max(1, Math.round(span / 1.8));
      const step = count > 1 ? span / count : 0;

      for (let i = 0; i <= count; i++) {
        const offset = r3(minOff + i * step);
        const cand = { id: '__cand__', wall, offset, w: wallDim.w, h: wallDim.h, y: wallDim.y };
        if (!fits(meta, 'frame', cand)) continue;

        // Cách các khung tường hiện có tối thiểu 0.35m
        const wallFrames = (meta.frames || []).filter((f) => isWallFrame(f) && f.wall === wall);
        const gapOk = wallFrames.every((f) => frameGap(cand, f) >= 0.35 - EPS);
        if (!gapOk) continue;

        // Cách các gợi ý đã có trên cùng tường tối thiểu 1.4m
        const existingSpot = wallSpots.find((s) => s.wall === wall && Math.abs(s.offset - offset) < 1.4);
        if (existingSpot) continue;

        let x = 0;
        let z = 0;
        let rot = 0;
        if (wall === 'N') {
          x = offset;
          z = -meta.size.d / 2;
          rot = 0;
        } else if (wall === 'S') {
          x = -offset;
          z = meta.size.d / 2;
          rot = 180;
        } else if (wall === 'E') {
          x = meta.size.w / 2;
          z = offset;
          rot = 90;
        } else if (wall === 'W') {
          x = -meta.size.w / 2;
          z = -offset;
          rot = 270;
        }

        const score = image && image.w && image.h && image.w >= image.h ? 0.9 : 0.85;
        wallSpots.push({
          kind: 'wall',
          wall,
          offset,
          x: r3(x),
          z: r3(z),
          rot,
          y: wallDim.y,
          w: wallDim.w,
          h: wallDim.h,
          score,
          reason: `Tường ${wall} thoáng`,
        });
      }
    }

    // 2. Gợi ý standee bên trong lòng phòng (nếu phòng rộng)
    if (meta.size.w >= 8 && meta.size.d >= 8) {
      const candidates = [
        { x: -meta.size.w / 4, z: -meta.size.d / 4 },
        { x: meta.size.w / 4, z: -meta.size.d / 4 },
        { x: -meta.size.w / 4, z: meta.size.d / 4 },
        { x: meta.size.w / 4, z: meta.size.d / 4 },
        { x: 0, z: 0 },
      ];

      for (const pos of candidates) {
        if (standeeSpots.length >= 3) break;
        const sx = pos.x;
        const sz = pos.z;
        // Cách tường >= 1.8m
        if (Math.abs(sx) > meta.size.w / 2 - 1.8 || Math.abs(sz) > meta.size.d / 2 - 1.8) continue;
        // Cách cửa >= 2.2m
        const nearDoor = (meta.doors || []).some((dr) => {
          let dx = 0;
          let dz = 0;
          if (dr.wall === 'N') { dx = dr.offset || 0; dz = -meta.size.d / 2; }
          else if (dr.wall === 'S') { dx = -(dr.offset || 0); dz = meta.size.d / 2; }
          else if (dr.wall === 'E') { dx = meta.size.w / 2; dz = dr.offset || 0; }
          else if (dr.wall === 'W') { dx = -meta.size.w / 2; dz = -(dr.offset || 0); }
          return Math.hypot(sx - dx, sz - dz) < 2.2;
        });
        if (nearDoor) continue;

        // Cách colliders và frames >= 1.6m
        const nearCol = colList.some((c) => pointRectDist(sx, sz, c) < 1.6);
        if (nearCol) continue;
        const nearFrame = (meta.frames || []).some((f) => {
          const fx = typeof f.x === 'number' ? f.x : 0;
          const fz = typeof f.z === 'number' ? f.z : 0;
          return Math.hypot(sx - fx, sz - fz) < 1.6;
        });
        if (nearFrame) continue;

        const isVertical = image?.w && image?.h && image.w / image.h < 0.85;
        const score = isVertical ? 0.95 : 0.78;
        const rot = Math.round((Math.atan2(-sx, -sz) * 180) / Math.PI);
        const normRot = (rot % 360 + 360) % 360;

        standeeSpots.push({
          kind: 'standee',
          x: r3(sx),
          z: r3(sz),
          rot: normRot,
          y: standeeDim.y,
          w: standeeDim.w,
          h: standeeDim.h,
          score,
          reason: 'Vị trí standee thoáng trong phòng',
        });
      }
    }
  } else if (isShell && Array.isArray(meta.walkable) && meta.walkable.length >= 3) {
    const wallDim = sizeForImage(image, 'wall', true);
    const standeeDim = sizeForImage(image, 'standee', true);
    const poly = meta.walkable;
    const n = poly.length;

    // 1. Quét các cạnh đa giác walkable (khung tường sảnh)
    for (let i = 0; i < n; i++) {
      const p1 = poly[i];
      const p2 = poly[(i + 1) % n];
      const dx = p2[0] - p1[0];
      const dz = p2[1] - p1[1];
      const L = Math.hypot(dx, dz);
      if (L < 2.6) continue;

      const ux = dx / L;
      const uz = dz / L;
      const n1x = -uz;
      const n1z = ux;
      const mx = (p1[0] + p2[0]) / 2;
      const mz = (p1[1] + p2[1]) / 2;

      const isInside = pointInPolygon([mx + n1x * 0.5, mz + n1z * 0.5], poly);
      const nx = isInside ? n1x : -n1x;
      const nz = isInside ? n1z : -n1z;

      const rot = Math.round((Math.atan2(-nx, nz) * 180) / Math.PI);
      const normRot = (rot % 360 + 360) % 360;

      for (let t = 1.2; t <= L - 1.2; t += 2.2) {
        const x = r3(p1[0] + ux * t);
        const z = r3(p1[1] + uz * t);

        // Bán kính loại trừ
        const nearElevator = elevList.some((el) => Math.hypot(x - (el.x ?? el[0]), z - (el.z ?? el[1])) < 2.8);
        if (nearElevator) continue;

        if (meta.anchors?.entrance && Math.hypot(x - meta.anchors.entrance.x, z - meta.anchors.entrance.z) < 2.5) {
          continue;
        }

        const nearRoom = roomList.some((r) => pointRectDist(x, z, r) < 1.0);
        if (nearRoom) continue;

        const nearCol = colList.some((c) => pointRectDist(x, z, c) < 0.9);
        if (nearCol) continue;

        const nearExisting = (meta.frames || []).some((f) => typeof f.x === 'number' && typeof f.z === 'number' && Math.hypot(x - f.x, z - f.z) < 1.8);
        if (nearExisting) continue;

        const nearSpot = wallSpots.some((s) => Math.hypot(x - s.x, z - s.z) < 1.8);
        if (nearSpot) continue;

        wallSpots.push({
          kind: 'wall',
          x,
          z,
          rot: normRot,
          y: wallDim.y,
          w: wallDim.w,
          h: wallDim.h,
          score: 0.88,
          reason: 'Tường sảnh thoáng',
        });
      }
    }

    // 2. Rải lưới standee sảnh thoáng
    const xs = poly.map((p) => p[0]);
    const zs = poly.map((p) => p[1]);
    const [minX, maxX, minZ, maxZ] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    const hallAnchor = meta.anchors?.hall ?? { x: (minX + maxX) / 2, z: (minZ + maxZ) / 2 };

    for (let gx = minX + 2.5; gx <= maxX - 2.5; gx += 4.0) {
      for (let gz = minZ + 2.5; gz <= maxZ - 2.5; gz += 4.0) {
        if (!pointInPolygon([gx, gz], poly)) continue;

        // Cách biên tường >= 2.5m
        let nearBorder = false;
        for (let i = 0; i < n; i++) {
          const d = pointSegDist(gx, gz, poly[i][0], poly[i][1], poly[(i + 1) % n][0], poly[(i + 1) % n][1]);
          if (d < 2.5) {
            nearBorder = true;
            break;
          }
        }
        if (nearBorder) continue;

        const nearRoom = roomList.some((r) => pointRectDist(gx, gz, r) < 2.0);
        if (nearRoom) continue;

        const nearElevator = elevList.some((el) => Math.hypot(gx - (el.x ?? el[0]), gz - (el.z ?? el[1])) < 3.2);
        if (nearElevator) continue;

        if (meta.anchors?.entrance && Math.hypot(gx - meta.anchors.entrance.x, gz - meta.anchors.entrance.z) < 3.2) {
          continue;
        }

        const nearCol = colList.some((c) => pointRectDist(gx, gz, c) < 2.2);
        if (nearCol) continue;

        const nearExisting = (meta.frames || []).some((f) => typeof f.x === 'number' && typeof f.z === 'number' && Math.hypot(gx - f.x, gz - f.z) < 2.2);
        if (nearExisting) continue;

        const nearSpot = standeeSpots.some((s) => Math.hypot(gx - s.x, gz - s.z) < 3.0);
        if (nearSpot) continue;

        const rot = Math.round((Math.atan2(-(hallAnchor.x - gx), hallAnchor.z - gz) * 180) / Math.PI);
        const normRot = (rot % 360 + 360) % 360;

        const isVertical = image?.w && image?.h && image.w / image.h < 0.85;
        const score = isVertical ? 0.92 : 0.78;

        standeeSpots.push({
          kind: 'standee',
          x: r3(gx),
          z: r3(gz),
          rot: normRot,
          y: standeeDim.y,
          w: standeeDim.w,
          h: standeeDim.h,
          score,
          reason: 'Khu vực sảnh trung tâm thoáng',
        });
      }
    }
  }

  // Kết hợp cả wall và standee, lấy tối đa 18 điểm tốt nhất
  const combined = [
    ...wallSpots.sort((a, b) => b.score - a.score).slice(0, 13),
    ...standeeSpots.sort((a, b) => b.score - a.score).slice(0, 5),
  ].sort((a, b) => b.score - a.score);

  return combined.slice(0, 18).map((s, idx) => ({ ...s, slotId: `rec-${idx + 1}` }));
}

// ------------------------------------------------------------------ snapDraggedFrame
export function snapDraggedFrame(baseMeta, edit, frameId, pos, { isShell = false, free = false } = {}) {
  if (
    !pos ||
    typeof pos.x !== 'number' ||
    !Number.isFinite(pos.x) ||
    typeof pos.z !== 'number' ||
    !Number.isFinite(pos.z)
  ) {
    return edit;
  }
  const { x, z } = pos;
  const f = (edit?.frames || []).find((it) => it.id === frameId);
  if (!f) return edit;

  // 1. Khung tường trong phòng (hỗ trợ nhảy tường N/E/S/W mượt mà)
  if (!isShell && isWallFrame(f) && baseMeta?.size) {
    const WALLS = ['N', 'E', 'S', 'W'];
    const candidates = [];
    for (const wall of WALLS) {
      if (edit.walls?.[wall]?.kind === 'glass' || baseMeta.walls?.[wall]?.kind === 'glass') continue;
      let dist = 0;
      let rawOffset = 0;
      if (wall === 'N') {
        dist = Math.abs(z - (-baseMeta.size.d / 2));
        rawOffset = x;
      } else if (wall === 'S') {
        dist = Math.abs(z - (baseMeta.size.d / 2));
        rawOffset = -x;
      } else if (wall === 'E') {
        dist = Math.abs(x - (baseMeta.size.w / 2));
        rawOffset = z;
      } else if (wall === 'W') {
        dist = Math.abs(x - (-baseMeta.size.w / 2));
        rawOffset = -z;
      }
      candidates.push({ wall, dist, rawOffset });
    }

    candidates.sort((a, b) => a.dist - b.dist);
    for (const cand of candidates) {
      const half = wallHalf(baseMeta, cand.wall);
      const minOff = -half + f.w / 2;
      const maxOff = half - f.w / 2;
      const clamped = clamp(cand.rawOffset, minOff, maxOff);
      const snappedOffset = snap(clamped, free);

      const testFrame = { ...f, wall: cand.wall, offset: snappedOffset };
      delete testFrame.x;
      delete testFrame.z;

      // Kiểm tra fits với các vật khác
      const otherFrames = (edit.frames || []).filter((it) => it.id !== frameId);
      const tempMeta = { ...baseMeta, doors: edit.doors ?? baseMeta.doors, frames: otherFrames };

      if (fits(tempMeta, 'frame', testFrame)) {
        return {
          ...edit,
          frames: edit.frames.map((it) => (it.id === frameId ? testFrame : it)),
        };
      }

      // Dò nhẹ xung quanh nếu vướng
      for (let step = 1; step <= 10; step++) {
        for (const dir of [1, -1]) {
          const tryOff = snap(clamped + dir * step * 0.05, free);
          if (tryOff >= minOff && tryOff <= maxOff) {
            const tryFrame = { ...testFrame, offset: tryOff };
            if (fits(tempMeta, 'frame', tryFrame)) {
              return {
                ...edit,
                frames: edit.frames.map((it) => (it.id === frameId ? tryFrame : it)),
              };
            }
          }
        }
      }
    }
    return edit;
  }

  // 2. Khung tường trên sảnh tầng
  if (isShell && f.kind !== 'standee' && Array.isArray(baseMeta?.walkable)) {
    const poly = baseMeta.walkable;
    const n = poly.length;
    let bestDist = Infinity;
    let bestProj = null;
    let bestNormal = null;

    for (let i = 0; i < n; i++) {
      const p1 = poly[i];
      const p2 = poly[(i + 1) % n];
      const d = pointSegDist(x, z, p1[0], p1[1], p2[0], p2[1]);
      if (d < bestDist) {
        bestDist = d;
        bestProj = pointSegProject(x, z, p1[0], p1[1], p2[0], p2[1]);
        const dx = p2[0] - p1[0];
        const dz = p2[1] - p1[1];
        const L = Math.hypot(dx, dz);
        const ux = dx / (L || 1);
        const uz = dz / (L || 1);
        const n1x = -uz;
        const n1z = ux;
        const mx = (p1[0] + p2[0]) / 2;
        const mz = (p1[1] + p2[1]) / 2;
        const isInside = pointInPolygon([mx + n1x * 0.5, mz + n1z * 0.5], poly);
        bestNormal = isInside ? [n1x, n1z] : [-n1x, -n1z];
      }
    }

    if (!free && bestDist <= 1.8 && bestProj && bestNormal) {
      const rot = Math.round((Math.atan2(-bestNormal[0], bestNormal[1]) * 180) / Math.PI);
      const normRot = (rot % 360 + 360) % 360;
      return {
        ...edit,
        frames: edit.frames.map((it) =>
          it.id === frameId ? { ...it, x: r3(bestProj[0]), z: r3(bestProj[1]), rot: normRot } : it,
        ),
      };
    }

    return {
      ...edit,
      frames: edit.frames.map((it) =>
        it.id === frameId ? { ...it, x: snap(x, free), z: snap(z, free) } : it,
      ),
    };
  }

  // 3. Standee (trong phòng hoặc sảnh)
  if (f.kind === 'standee') {
    let nx = snap(x, free);
    let nz = snap(z, free);
    if (!isShell && baseMeta?.size) {
      const halfW = baseMeta.size.w / 2 - WALL_T - 0.4;
      const halfD = baseMeta.size.d / 2 - WALL_T - 0.4;
      nx = clamp(nx, -halfW, halfW);
      nz = clamp(nz, -halfD, halfD);
    }
    return {
      ...edit,
      frames: edit.frames.map((it) =>
        it.id === frameId ? { ...it, x: r3(nx), z: r3(nz) } : it,
      ),
    };
  }

  // Trường hợp mặc định khác
  return {
    ...edit,
    frames: edit.frames.map((it) =>
      it.id === frameId ? { ...it, x: snap(x, free), z: snap(z, free) } : it,
    ),
  };
}
