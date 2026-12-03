import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { loadPiece, instantiatePiece } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { validateMeta, validateBuild } from '../../lib/rooms/contract.js';
import { assembleFloor } from '../../lib/world/assembleFloor.js';
import { rectGap, rectsOverlap, pointInPolygon, polygonContainsRect } from '../../lib/geometry/rect.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
const seed = JSON.parse(readFileSync(new URL('../../storage-seed/data/layout.json', import.meta.url), 'utf8')).floors['2'];

const loadShell = () => loadPiece(url('public', 'floors', '2', 'shell.js'), { isShell: true });
const setup = async () => {
  const piece = await loadShell();
  const ctx = { ...createRoomCtx(THREE), shellScale: seed.shellScale };
  const built = piece.build(THREE, ctx);
  return { piece, meta: piece.meta, built, ctx };
};
const near = (c, x, z, tol = 1e-6) => Math.abs(c.x - x) <= tol && Math.abs(c.z - z) <= tol;
const asRect = (c) => ({ x: c.x, z: c.z, w: c.w, d: c.d, rot: c.rot || 0 });

// Tâm các cột (ô vuông đen) đo trên public/panos/lau_2.jpg, đơn vị px của ảnh (1045 × 957).
const DRAWN_COLUMNS_PX = [
  [480.9, 103.8], [723.0, 101.8],
  [239.0, 293.7], [482.0, 290.6], [724.3, 289.5],
  [240.3, 481.7], [482.8, 479.6], [725.1, 477.5],
  [241.5, 671.1], [483.9, 668.4], [725.8, 666.2],
  [242.2, 859.3], [484.6, 856.5], [726.8, 854.6],
];

describe('floor 2 shell – Phòng Vinh Danh', () => {
  it('is a valid shell and builds clean', async () => {
    const { piece, meta, built } = await setup();
    expect(piece.errors).toEqual([]);
    expect(validateMeta(meta, { isShell: true }).errors).toEqual([]);
    const v = validateBuild(meta, built, THREE);
    expect(v.errors).toEqual([]);
    expect(v.warnings).toEqual([]);
  });

  it('has exactly 40 wall frames w1…w40 and 30 standees t1…t30 (0.8 × 2 m)', async () => {
    const { meta } = await setup();
    const walls = meta.frames.filter((f) => (f.kind || 'wall') === 'wall');
    const standees = meta.frames.filter((f) => f.kind === 'standee');
    expect(meta.frames.length).toBe(70);
    expect(walls.map((f) => f.id)).toEqual(Array.from({ length: 40 }, (_, i) => `w${i + 1}`));
    expect(standees.map((f) => f.id)).toEqual(Array.from({ length: 30 }, (_, i) => `t${i + 1}`));
    for (const s of standees) {
      expect(s.w).toBe(0.8);
      expect(s.h).toBe(2);
    }
  });

  it('every standee has a collider; any two are ≥ 1.5 m apart and all lie inside walkable', async () => {
    const { meta, built } = await setup();
    const standees = meta.frames.filter((f) => f.kind === 'standee');
    const rects = standees.map((s) => {
      const c = built.colliders.find((k) => near(k, s.x, s.z));
      expect(c, s.id).toBeTruthy();
      return { id: s.id, r: asRect(c) };
    });
    for (let i = 0; i < rects.length; i++) {
      expect(polygonContainsRect(meta.walkable, rects[i].r), rects[i].id).toBe(true);
      for (let j = i + 1; j < rects.length; j++) {
        expect(rectGap(rects[i].r, rects[j].r), `${rects[i].id}-${rects[j].id}`).toBeGreaterThanOrEqual(1.5);
      }
    }
    // standee cũng chừa lối ≥ 1,5 m tới cột và tường
    const others = built.colliders.filter((c) => !standees.some((s) => near(c, s.x, s.z)));
    for (const { id, r } of rects) {
      for (const o of others) expect(rectGap(r, asRect(o)), `${id} – vật cản (${o.x.toFixed(1)}, ${o.z.toFixed(1)})`).toBeGreaterThanOrEqual(1.5);
    }
  });

  it('standees stand in clusters (each has ≥ 2 neighbours within 4 m)', async () => {
    const { meta } = await setup();
    const st = meta.frames.filter((f) => f.kind === 'standee');
    for (const s of st) {
      const n = st.filter((o) => o !== s && Math.hypot(o.x - s.x, o.z - s.z) < 4).length;
      expect(n, s.id).toBeGreaterThanOrEqual(2);
    }
  });

  it('wall frames hang on a wall and face into the walkable hall', async () => {
    const { meta, built } = await setup();
    const walls = meta.frames.filter((f) => (f.kind || 'wall') === 'wall');
    const solids = built.colliders.map(asRect);
    for (const f of walls) {
      const rad = (f.rot * Math.PI) / 180;
      const [nx, nz] = [-Math.sin(rad), Math.cos(rad)];
      // ngay sau khung (0,2 m) là tường: nằm trong một collider hoặc ra khỏi walkable
      const bx = f.x - nx * 0.2;
      const bz = f.z - nz * 0.2;
      const behindWall = !pointInPolygon([bx, bz], meta.walkable) || solids.some((r) => rectsOverlap(r, { x: bx, z: bz, w: 0.05, d: 0.05 }));
      expect(behindWall, f.id).toBe(true);
      // 1,2 m trước khung là chỗ đứng xem: trong walkable, không vướng vật cản
      const fx = f.x + nx * 1.2;
      const fz = f.z + nz * 1.2;
      expect(pointInPolygon([fx, fz], meta.walkable), f.id).toBe(true);
      expect(solids.some((r) => rectsOverlap(r, { x: fx, z: fz, w: 0.6, d: 0.6 })), f.id).toBe(false);
      expect(f.y - f.h / 2).toBeGreaterThan(0.5);
      expect(f.y + f.h / 2).toBeLessThan(3.2); // dưới mặt cắt trần của camera
    }
    // các khung trên cùng một tường không chồng nhau, cách nhau ≥ 0,4 m
    for (let i = 0; i < walls.length; i++) {
      for (let j = i + 1; j < walls.length; j++) {
        const a = walls[i];
        const b = walls[j];
        if (a.rot !== b.rot) continue;
        const rad = (a.rot * Math.PI) / 180;
        const along = Math.abs((b.x - a.x) * Math.cos(rad) + (b.z - a.z) * Math.sin(rad));
        const across = Math.abs(-(b.x - a.x) * Math.sin(rad) + (b.z - a.z) * Math.cos(rad));
        if (across > 0.1) continue;
        expect(along - (a.w + b.w) / 2, `${a.id}-${b.id}`).toBeGreaterThanOrEqual(0.4);
      }
    }
  });

  it('declares one elevator, the center anchor inside walkable and the elevator anchor in front of it', async () => {
    const { meta } = await setup();
    expect(meta.elevators.length).toBe(1);
    expect(pointInPolygon([meta.anchors.center.x, meta.anchors.center.z], meta.walkable)).toBe(true);
    expect(pointInPolygon([meta.anchors.elevator.x, meta.anchors.elevator.z], meta.walkable)).toBe(true);
  });

  it('builds the drawing: the plan overlay puts every drawn column on a column collider', async () => {
    const { built } = await setup();
    expect(seed.shellScale).toBe(1);
    const plan = seed.plan;
    expect(plan.image).toBe('/panos/lau_2.jpg');
    expect([plan.imageW, plan.imageH]).toEqual([1045, 957]);
    expect(plan.rotation).toBe(0);
    for (const [px, py] of DRAWN_COLUMNS_PX) {
      const x = plan.offsetX + px / plan.pxPerMeter;
      const z = plan.offsetZ + py / plan.pxPerMeter;
      const col = built.colliders.find((c) => Math.abs(c.w - 0.85) < 0.1 && Math.abs(c.d - 0.85) < 0.1 && Math.hypot(c.x - x, c.z - z) < 0.25);
      expect(col, `cột (${px}, ${py}) px → (${x.toFixed(2)}, ${z.toFixed(2)}) m`).toBeTruthy();
    }
  });

  it('assembles with no furniture: only walls, columns and standees collide inside the hall', async () => {
    const { piece, ctx, meta } = await setup();
    const shell = instantiatePiece(THREE, ctx, piece, { id: 'floor2' });
    expect(shell.isPlaceholder).toBe(false);
    const a = assembleFloor(THREE, ctx, { floorId: '2', shell, rooms: {}, floorLayout: seed });
    expect(a.issues).toEqual([]);
    expect(a.frames.filter((f) => f.kind === 'standee').length).toBe(30);
    expect(a.frames.length).toBe(70);
    // vật cản = cột (0,85 m) + tường (dày ≤ 0,3 m) + standee; không có bàn ghế
    const standeeAt = (c) => meta.frames.some((f) => f.kind === 'standee' && near(c, f.x, f.z));
    const odd = shell.colliders.filter((c) => !standeeAt(c) && !(Math.abs(c.w - 0.85) < 0.1 && Math.abs(c.d - 0.85) < 0.1) && Math.min(c.w, c.d) > 0.3);
    expect(odd).toEqual([]);
  });
});
