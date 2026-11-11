// Cửa phòng của bố cục khởi tạo (storage-seed/data/layout.json): với mọi tầng có khung tầng thật, ghép tầng với các
// phòng của bố cục rồi kiểm tra đi bộ được (lưới 0,25 m, khoảng cách tới tường = PLAYER_CLEARANCE như tour) từ sảnh
// thang máy (tầng 1: cả cửa vào chính) tới trước mọi cửa phòng và qua cửa vào trong phòng.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { readFileSync, existsSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { loadPiece, instantiatePiece } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { doorLocal, LIMITS } from '../../lib/rooms/contract.js';
import { assembleFloor } from '../../lib/world/assembleFloor.js';
import { toWorld, pointInPolygon } from '../../lib/geometry/rect.js';
import { PLAYER_CLEARANCE } from '../../lib/world/player.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
const floors = JSON.parse(readFileSync(new URL('../../storage-seed/data/layout.json', import.meta.url), 'utf8')).floors;
const FLOOR_IDS = Object.keys(floors).filter((id) => existsSync(path.resolve('public', 'floors', id, 'shell.js')));

async function assemble(floorId, seed = floors[floorId]) {
  const ctx = { ...createRoomCtx(THREE), shellScale: seed.shellScale };
  const piece = await loadPiece(url('public', 'floors', floorId, 'shell.js'), { isShell: true });
  const shell = instantiatePiece(THREE, ctx, piece, { id: 'floor' + floorId });
  const rooms = {};
  for (const pl of seed.rooms) {
    const file = path.resolve('public', 'rooms', `${pl.id}.js`);
    if (!existsSync(file)) continue; // phòng chưa có file: tour dựng hộp giữ chỗ, không kiểm tra cửa
    const p = await loadPiece(url(file), { expectedId: pl.id });
    rooms[pl.id] = instantiatePiece(THREE, ctx, p, { id: pl.id });
  }
  return { seed, shell, rooms, a: assembleFloor(THREE, ctx, { floorId, shell, rooms, floorLayout: seed }) };
}

const STEP = 0.25;

// Lưới đi được: ô nằm trong walkable và cách mọi đoạn va chạm của tầng ≥ PLAYER_CLEARANCE.
function walkGrid(a, R = PLAYER_CLEARANCE) {
  const xs = a.walkable.map((p) => p[0]);
  const zs = a.walkable.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const z0 = Math.min(...zs);
  const nx = Math.ceil((Math.max(...xs) - x0) / STEP) + 1;
  const nz = Math.ceil((Math.max(...zs) - z0) / STEP) + 1;
  const free = new Uint8Array(nx * nz);
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) free[j * nx + i] = pointInPolygon([x0 + i * STEP, z0 + j * STEP], a.walkable) ? 1 : 0;
  for (const [ax, az, bx, bz] of a.segments) {
    const dx = bx - ax;
    const dz = bz - az;
    const len2 = dx * dx + dz * dz || 1;
    const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - R - x0) / STEP));
    const i1 = Math.min(nx - 1, Math.ceil((Math.max(ax, bx) + R - x0) / STEP));
    const j0 = Math.max(0, Math.floor((Math.min(az, bz) - R - z0) / STEP));
    const j1 = Math.min(nz - 1, Math.ceil((Math.max(az, bz) + R - z0) / STEP));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const px = x0 + i * STEP;
        const pz = z0 + j * STEP;
        const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / len2));
        if (Math.hypot(px - ax - t * dx, pz - az - t * dz) < R) free[j * nx + i] = 0;
      }
    }
  }
  const idx = (x, z) => {
    const i = Math.round((x - x0) / STEP);
    const j = Math.round((z - z0) / STEP);
    return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i;
  };
  // ô trống gần (x, z) nhất trong bán kính tol, hoặc -1
  const nearestFree = (x, z, tol = 0.35) => {
    let best = -1;
    let bestD = Infinity;
    const r = Math.ceil(tol / STEP) + 1;
    const ci = Math.round((x - x0) / STEP);
    const cj = Math.round((z - z0) / STEP);
    for (let j = cj - r; j <= cj + r; j++) {
      for (let i = ci - r; i <= ci + r; i++) {
        if (i < 0 || j < 0 || i >= nx || j >= nz || !free[j * nx + i]) continue;
        const d = Math.hypot(x0 + i * STEP - x, z0 + j * STEP - z);
        if (d <= tol && d < bestD) { bestD = d; best = j * nx + i; }
      }
    }
    return best;
  };
  const flood = (start) => {
    const seen = new Uint8Array(nx * nz);
    if (start < 0) return seen;
    const queue = [start];
    seen[start] = 1;
    for (let q = 0; q < queue.length; q++) {
      const k = queue[q];
      const i = k % nx;
      for (const n of [i > 0 ? k - 1 : -1, i < nx - 1 ? k + 1 : -1, k - nx, k + nx]) {
        if (n >= 0 && n < free.length && free[n] && !seen[n]) { seen[n] = 1; queue.push(n); }
      }
    }
    return seen;
  };
  return { free, idx, nearestFree, flood };
}

// -> danh sách lỗi (rỗng = mọi cửa của mọi phòng đều đi ra vào được)
function doorProblems(floorId, { seed, rooms, a }) {
  const problems = a.issues.map((i) => `validateFloor ${i.code}: ${i.message}`);
  const check = (ok, msg) => { if (!ok) problems.push(msg); };
  const g = walkGrid(a);
  const starts = [['thang máy', a.anchors.elevator]];
  if (floorId === '1') starts.push(['cửa vào chính', a.anchors.entrance]);
  for (const [label, p] of starts) {
    const start = p ? g.nearestFree(p.x, p.z) : -1;
    check(start >= 0, `${label}: không đứng được ở điểm xuất phát`);
    if (start < 0) continue;
    const seen = g.flood(start);
    const reached = (x, z) => {
      const k = g.nearestFree(x, z);
      return k >= 0 && seen[k] === 1;
    };
    for (const pl of seed.rooms) {
      const room = rooms[pl.id];
      if (!room || room.isPlaceholder) continue;
      const { meta } = room;
      for (const dr of meta.doors) {
        const dl = doorLocal(meta, dr);
        const name = `${label} → ${pl.id}.${dr.id}`;
        // khoảng trước cửa (sâu LIMITS.minWalkway): giữa và hai bên ở nửa vùng, giữa ở mép ngoài
        const [tx, tz] = [-dl.nz, dl.nx];
        const half = Math.max(0, dr.width / 2 - PLAYER_CLEARANCE);
        for (const [s, depth] of [[0, LIMITS.minWalkway / 2], [0, LIMITS.minWalkway], [-half, LIMITS.minWalkway / 2], [half, LIMITS.minWalkway / 2]]) {
          const [x, z] = toWorld([dl.x + dl.nx * depth + tx * s, dl.z + dl.nz * depth + tz * s], pl);
          const at = `(${x.toFixed(2)}, ${z.toFixed(2)})`;
          check(pointInPolygon([x, z], a.walkable), `${name}: trước cửa ${at} nằm ngoài sàn`);
          check(reached(x, z), `${name}: không tới được trước cửa ${at}`);
        }
        // qua cửa vào trong phòng
        const [ix, iz] = toWorld([dl.x - dl.nx * 1.2, dl.z - dl.nz * 1.2], pl);
        check(reached(ix, iz), `${name}: không qua cửa vào trong được (${ix.toFixed(2)}, ${iz.toFixed(2)})`);
      }
      if (meta.spawn) {
        const [sx, sz] = toWorld([meta.spawn.x, meta.spawn.z], pl);
        check(reached(sx, sz), `${label} → điểm vào ${pl.id}: không tới được`);
      }
    }
  }
  return problems;
}

describe.each(FLOOR_IDS)('seed layout floor %s: room doors', (floorId) => {
  it('validateFloor reports nothing; every door has a walkable front reachable on foot and leads into its room', async () => {
    const floor = await assemble(floorId);
    expect(doorProblems(floorId, floor)).toEqual([]);
  });
});

describe('door check itself', () => {
  it('catches a floor-3 studio turned with its door onto the south railing (the old stale layout)', async () => {
    const seed = structuredClone(floors['3']);
    seed.rooms.find((r) => r.id === 'studio').rot = 0;
    const problems = doorProblems('3', await assemble('3', seed));
    expect(problems).toContain('validateFloor DOOR_BLOCKED: Cửa main của Phòng Studio UMT bị chắn');
    expect(problems.some((p) => p.startsWith('thang máy → studio.main: không qua cửa vào trong'))).toBe(true);
  });

  it('catches a door opening onto a column and into another room, also by walking (not only validateFloor)', async () => {
    const seed = structuredClone(floors['3']);
    // libhall dời về x 0: cửa Nam ra ngay cột (0, 0) của hành lang, phòng đè lên winlab (cửa winlab mở vào libhall)
    seed.rooms.find((r) => r.id === 'libhall').x = 0;
    const problems = doorProblems('3', await assemble('3', seed));
    expect(problems.some((p) => p.startsWith('thang máy → libhall.main: không tới được trước cửa'))).toBe(true);
    expect(problems.some((p) => p.startsWith('thang máy → winlab.main: không qua cửa vào trong'))).toBe(true);
  });
});
