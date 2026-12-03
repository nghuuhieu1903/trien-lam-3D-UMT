import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { loadPiece, instantiatePiece } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { validateMeta, validateBuild, doorLocal } from '../../lib/rooms/contract.js';
import { assembleFloor } from '../../lib/world/assembleFloor.js';
import { toWorld, rectsOverlap, rectCorners, pointInPolygon, polygonContainsRect } from '../../lib/geometry/rect.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
const floors = JSON.parse(readFileSync(new URL('../../storage-seed/data/layout.json', import.meta.url), 'utf8')).floors;
const asRect = (c) => ({ x: c.x, z: c.z, w: c.w, d: c.d, rot: c.rot || 0 });
const isColumn = (c) => Math.abs(c.w - 0.85) < 0.1 && Math.abs(c.d - 0.85) < 0.1;

// Khung sảnh của các lầu cùng toà nhà với lầu 2: lầu 3 (không có sơ đồ riêng) và lầu 9 (public/panos/lau_9.jpg).
// Thang máy trùng lầu 2 được kiểm tra ở tests/world/elevator.test.js.
const HALLS = [
  { floorId: '3', rooms: ['libhall', 'winlab', 'imac', 'studio'], image: null },
  { floorId: '9', rooms: ['auditorium'], image: '/panos/lau_9.jpg' },
];

async function assemble(floorId, withRooms = true) {
  const seed = floors[floorId];
  const ctx = { ...createRoomCtx(THREE), shellScale: seed.shellScale };
  const piece = await loadPiece(url('public', 'floors', floorId, 'shell.js'), { isShell: true });
  const shell = instantiatePiece(THREE, ctx, piece, { id: 'floor' + floorId });
  const rooms = {};
  if (withRooms) {
    for (const pl of seed.rooms) {
      const p = await loadPiece(url('public', 'rooms', `${pl.id}.js`), { expectedId: pl.id });
      rooms[pl.id] = instantiatePiece(THREE, ctx, p, { id: pl.id });
    }
  }
  return { seed, ctx, piece, shell, rooms, a: assembleFloor(THREE, ctx, { floorId, shell, rooms, floorLayout: seed }) };
}

describe.each(HALLS)('hall shell of floor $floorId', ({ floorId, rooms: roomIds, image }) => {
  it('is a valid shell (validateMeta isShell, validateBuild)', async () => {
    const { piece, shell, ctx } = await assemble(floorId, false);
    expect(piece.errors).toEqual([]);
    expect(validateMeta(piece.meta, { isShell: true }).errors).toEqual([]);
    const v = validateBuild(piece.meta, piece.build(THREE, ctx), THREE);
    expect(v.errors).toEqual([]);
    expect(v.warnings).toEqual([]);
    expect(shell.isPlaceholder).toBe(false);
  });

  it('fits the rooms of the seed layout: validateFloor reports nothing', async () => {
    const { seed, rooms, a } = await assemble(floorId);
    expect(seed.shellScale).toBe(1);
    expect(seed.plan.image).toBe(image);
    expect(seed.rooms.map((r) => r.id).sort()).toEqual([...roomIds].sort());
    for (const id of roomIds) expect(rooms[id].isPlaceholder, id).toBe(false);
    expect(a.issues).toEqual([]);
  });
});

describe('floor 3', () => {
  it('leaves a central corridor ≥ 4 m wide between the two rows of rooms', async () => {
    const { seed, rooms } = await assemble('3');
    // biên Bắc–Nam của từng phòng (phòng chỉ xoay 0 / 180 nên size.d là chiều Bắc–Nam)
    const spans = seed.rooms.map((pl) => {
      expect([0, 180]).toContain(pl.rot || 0);
      const d = rooms[pl.id].meta.size.d;
      return { id: pl.id, z0: pl.z - d / 2, z1: pl.z + d / 2 };
    });
    const byZ = [...spans].sort((p, q) => p.z0 + p.z1 - (q.z0 + q.z1));
    const north = byZ.slice(0, 2);
    const south = byZ.slice(2);
    const gap = Math.min(...south.map((s) => s.z0)) - Math.max(...north.map((s) => s.z1));
    expect(gap).toBeGreaterThanOrEqual(4 - 1e-9);
  });
});

// Tâm các cột (ô vuông đen) đo trên public/panos/lau_9.jpg (1086 × 990 px). Các cột trong khối Hội trường bị
// ghế khán phòng che trên bản vẽ nên chỉ đo được 11 cột.
const DRAWN_COLUMNS_9_PX = [
  [506.0, 118.0], [751.9, 116.5],
  [262.5, 310.7], [754.3, 308.0],
  [263.2, 505.0], [755.4, 502.3],
  [263.4, 696.5], [755.4, 693.4],
  [264.3, 888.5], [508.4, 886.6], [756.4, 885.2],
];
// Dải Giảng đường / sân khấu trên bản vẽ lau_9.jpg: y 740 → 890 px.
const STAGE_BAND_PX = [740, 890];

describe('floor 9 – Sảnh lớn + Hội trường (lau_9.jpg)', () => {
  const plan = floors['9'].plan;
  const toM = (px, py) => [plan.offsetX + px / plan.pxPerMeter, plan.offsetZ + py / plan.pxPerMeter];
  const auditoriumRect = (seed, rooms) => {
    const pl = seed.rooms.find((r) => r.id === 'auditorium');
    const { w, d } = rooms.auditorium.meta.size;
    return { x: pl.x, z: pl.z, w, d, rot: pl.rot };
  };
  const northEdge = (r) => Math.min(...rectCorners(r).map((c) => c[1]));

  it('plan overlay: lau_9.jpg calibrated, every drawn column is a shell column or lies inside the placed hall', async () => {
    const { seed, shell, rooms } = await assemble('9');
    expect(plan.image).toBe('/panos/lau_9.jpg');
    expect([plan.imageW, plan.imageH]).toEqual([1086, 990]);
    expect(plan.rotation).toBe(0);
    const hall = auditoriumRect(seed, rooms);
    let onCollider = 0;
    for (const [px, py] of DRAWN_COLUMNS_9_PX) {
      const [x, z] = toM(px, py);
      const col = shell.colliders.find((c) => isColumn(c) && Math.hypot(c.x - x, c.z - z) < 0.25);
      if (col) onCollider++;
      else expect(rectsOverlap(hall, { x, z, w: 0.85, d: 0.85 }), `cột (${px}, ${py}) px → (${x.toFixed(2)}, ${z.toFixed(2)}) m`).toBe(true);
    }
    expect(onCollider).toBeGreaterThanOrEqual(8);
    // không cột nào của khung tầng nằm trong hội trường
    for (const c of shell.colliders) expect(rectsOverlap(hall, asRect(c)), `(${c.x.toFixed(2)}, ${c.z.toFixed(2)})`).toBe(false);
  });

  it('places the auditorium with its stage/LED in the drawn Giảng đường and its door onto the Sảnh lớn', async () => {
    const { seed, rooms, a } = await assemble('9');
    const pl = seed.rooms.find((r) => r.id === 'auditorium');
    const hall = auditoriumRect(seed, rooms);
    // màn LED (khung 'screen') nằm trong dải Giảng đường và quay mặt về phía Bắc (khán đài)
    const led = a.frames.find((f) => f.key === 'auditorium' && f.frameId === 'screen');
    expect(led).toBeTruthy();
    const [, z0] = toM(0, STAGE_BAND_PX[0]);
    const [, z1] = toM(0, STAGE_BAND_PX[1]);
    expect(led.world.z).toBeGreaterThan(z0);
    expect(led.world.z).toBeLessThan(z1);
    const n = led.mesh.getWorldDirection(new THREE.Vector3());
    expect(n.z).toBeLessThan(-0.99);
    // cửa chính mở ra Sảnh lớn: hướng Bắc, khoảng trước cửa (1,5 m) nằm trong walkable, phía Bắc hội trường
    const meta = rooms.auditorium.meta;
    for (const dr of meta.doors) {
      const dl = doorLocal(meta, dr);
      const [dx, dz] = toWorld([dl.x, dl.z], pl);
      const [ox, oz] = toWorld([dl.x + dl.nx * 1.5, dl.z + dl.nz * 1.5], pl);
      expect(oz - dz, dr.id).toBeCloseTo(-1.5, 6);
      expect(Math.abs(ox - dx), dr.id).toBeLessThan(1e-6);
      expect(pointInPolygon([ox, oz], a.walkable), dr.id).toBe(true);
      expect(oz).toBeLessThan(northEdge(hall));
    }
  });

  it('hangs 25 wall frames w1…w25 in clusters on the Sảnh and corridor walls, each with a clear viewing spot', async () => {
    const { seed, rooms, piece, shell } = await assemble('9');
    const meta = piece.meta;
    expect(meta.frames.every((f) => (f.kind || 'wall') === 'wall')).toBe(true);
    expect(meta.frames.map((f) => f.id)).toEqual(Array.from({ length: 25 }, (_, i) => `w${i + 1}`));
    const solids = shell.colliders.map(asRect);
    const hall = auditoriumRect(seed, rooms);
    for (const f of meta.frames) {
      const rad = (f.rot * Math.PI) / 180;
      const [nx, nz] = [-Math.sin(rad), Math.cos(rad)];
      const bx = f.x - nx * 0.2;
      const bz = f.z - nz * 0.2;
      const behindWall = !pointInPolygon([bx, bz], meta.walkable) || solids.some((r) => rectsOverlap(r, { x: bx, z: bz, w: 0.05, d: 0.05 }));
      expect(behindWall, f.id).toBe(true);
      const spot = { x: f.x + nx * 1.2, z: f.z + nz * 1.2, w: 0.6, d: 0.6 };
      expect(pointInPolygon([spot.x, spot.z], meta.walkable), f.id).toBe(true);
      expect(solids.some((r) => rectsOverlap(r, spot)), f.id).toBe(false);
      expect(rectsOverlap(hall, spot), f.id).toBe(false);
      expect(f.y - f.h / 2).toBeGreaterThan(0.5);
      expect(f.y + f.h / 2).toBeLessThan(3.2);
      // thành cụm: mỗi khung có khung khác cùng tường trong vòng 2,5 m
      const mates = meta.frames.filter((o) => o !== f && o.rot === f.rot && Math.hypot(o.x - f.x, o.z - f.z) < 2.5);
      expect(mates.length, f.id).toBeGreaterThanOrEqual(1);
    }
    const ws = meta.frames;
    for (let i = 0; i < ws.length; i++) {
      for (let j = i + 1; j < ws.length; j++) {
        const [p, q] = [ws[i], ws[j]];
        if (p.rot !== q.rot) continue;
        const rad = (p.rot * Math.PI) / 180;
        const along = Math.abs((q.x - p.x) * Math.cos(rad) + (q.z - p.z) * Math.sin(rad));
        const across = Math.abs(-(q.x - p.x) * Math.sin(rad) + (q.z - p.z) * Math.cos(rad));
        if (across > 0.1) continue;
        expect(along - (p.w + q.w) / 2, `${p.id}-${q.id}`).toBeGreaterThanOrEqual(0.4);
      }
    }
  });

  it('roofs the Sảnh lớn up to the auditorium door (no open strip in front of it)', async () => {
    const { seed, rooms, shell, a } = await assemble('9');
    const hall = auditoriumRect(seed, rooms);
    expect(a.ceiling).toBeTruthy();
    shell.group.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(a.ceiling);
    expect(box.max.z).toBeGreaterThanOrEqual(northEdge(hall) - 1e-6);
    expect(box.min.y).toBeCloseTo(5.0, 6);

    const rc = new THREE.Raycaster();
    const up = new THREE.Vector3(0, 1, 0);
    const xs = a.walkable.map((p) => p[0]);
    const zs = a.walkable.map((p) => p[1]);
    let checked = 0;
    const open = [];
    for (let x = Math.min(...xs) + 0.3; x < Math.max(...xs); x += 1.5) {
      for (let z = Math.min(...zs) + 0.3; z < Math.max(...zs); z += 1.5) {
        if (!pointInPolygon([x, z], a.walkable)) continue;
        if (rectsOverlap(hall, { x, z, w: 0.4, d: 0.4 })) continue;
        rc.set(new THREE.Vector3(x, 1.6, z), up);
        checked++;
        if (!rc.intersectObject(a.ceiling, false).length) open.push([x.toFixed(1), z.toFixed(1)]);
      }
    }
    expect(checked).toBeGreaterThan(50);
    expect(open, `open corridor points: ${JSON.stringify(open.slice(0, 10))}`).toEqual([]);
  });

  it('reaches every part of the floor on foot from the elevator: Sảnh, the covered north corridor, east corridor, south corridor', async () => {
    const { a } = await assemble('9');
    // lưới 0,25 m, bán kính nhân vật 0,42 m, va chạm = mọi đoạn tường của tầng đã ghép (khung tầng + phòng)
    const STEP = 0.25;
    const R = 0.42;
    const xs = a.walkable.map((p) => p[0]);
    const zs = a.walkable.map((p) => p[1]);
    const [x0, z0] = [Math.min(...xs), Math.min(...zs)];
    const nx = Math.ceil((Math.max(...xs) - x0) / STEP);
    const nz = Math.ceil((Math.max(...zs) - z0) / STEP);
    const segDist = (px, pz, [ax, az, bx, bz]) => {
      const dx = bx - ax;
      const dz = bz - az;
      const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(px - ax - t * dx, pz - az - t * dz);
    };
    const free = (i, j) => {
      const px = x0 + i * STEP;
      const pz = z0 + j * STEP;
      return pointInPolygon([px, pz], a.walkable) && a.segments.every((sg) => segDist(px, pz, sg) >= R);
    };
    const cell = (x, z) => [Math.round((x - x0) / STEP), Math.round((z - z0) / STEP)];
    const seen = new Set();
    const start = cell(a.anchors.elevator.x, a.anchors.elevator.z);
    expect(free(...start)).toBe(true);
    const queue = [start];
    seen.add(start.join(','));
    while (queue.length) {
      const [i, j] = queue.pop();
      for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k = `${i + di},${j + dj}`;
        if (i + di < 0 || j + dj < 0 || i + di > nx || j + dj > nz || seen.has(k) || !free(i + di, j + dj)) continue;
        seen.add(k);
        queue.push([i + di, j + dj]);
      }
    }
    const reach = (x, z) => seen.has(cell(x, z).join(','));
    expect(reach(2.5, -12.5), 'Sảnh lớn').toBe(true);
    expect(reach(5, -18.3), 'hành lang có mái che (Bắc)').toBe(true);
    expect(reach(14, 2), 'hành lang Đông').toBe(true);
    expect(reach(0, 18), 'hành lang không có mái che (Nam)').toBe(true);
    expect(reach(-13.3, 4), 'dải phía Tây').toBe(true);
  });

  it('has no furniture: only walls (≤ 0.3 m thick) and columns collide; anchors lie in walkable outside the hall', async () => {
    const { seed, rooms, piece, shell } = await assemble('9');
    expect(shell.colliders.filter((c) => !isColumn(c) && Math.min(c.w, c.d) > 0.3)).toEqual([]);
    const hall = auditoriumRect(seed, rooms);
    for (const [k, p] of Object.entries(piece.meta.anchors)) {
      expect(pointInPolygon([p.x, p.z], piece.meta.walkable), k).toBe(true);
      expect(rectsOverlap(hall, { x: p.x, z: p.z, w: 0.6, d: 0.6 }), k).toBe(false);
    }
    expect(polygonContainsRect(piece.meta.walkable, hall)).toBe(true);
  });
});
