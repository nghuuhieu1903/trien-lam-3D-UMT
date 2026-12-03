import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { loadPiece, instantiatePiece } from '../../lib/rooms/loader.js';
import { assembleFloor } from '../../lib/world/assembleFloor.js';
import { readFileSync } from 'node:fs';
import { createElevatorMachine, buildElevatorCabin, inRect, withTimeout, CABIN } from '../../lib/world/elevator.js';
import { rectsOverlap, rectEdges, polygonContainsRect } from '../../lib/geometry/rect.js';

// Chạy máy trạng thái thêm `seconds` giây theo bước nhỏ.
const run = (m, seconds, where, step = 0.05) => {
  for (let i = Math.round(seconds / step); i > 0; i--) m.update(step, where);
};
const NEAR = { inside: false, near: true };
const INSIDE = { inside: true, near: true };
const AWAY = { inside: false, near: false };

// Đưa máy về trạng thái cửa mở, người đứng trong cabin.
const openInside = () => {
  const m = createElevatorMachine();
  run(m, 1, INSIDE);
  expect(m.state).toBe('open');
  return m;
};

describe('createElevatorMachine', () => {
  it('starts closed with the doors shut', () => {
    const m = createElevatorMachine();
    expect(m.state).toBe('closed');
    expect(m.doorT).toBe(0);
  });

  it('opens when standing near the door: open after 0.8 s', () => {
    const m = createElevatorMachine();
    m.update(0.05, NEAR);
    expect(m.state).toBe('opening');
    run(m, 0.7, NEAR); // 15 × 0,05 = 0,75 giây
    expect(m.state).toBe('opening');
    m.update(0.05, NEAR); // đúng 0,8 giây (16 × 0,05)
    expect(m.state).toBe('open');
    expect(m.doorT).toBe(1);
  });

  it('closes again after walking away from the cabin', () => {
    const m = createElevatorMachine();
    run(m, 1, NEAR);
    m.update(0.05, AWAY);
    expect(m.state).toBe('closing');
    run(m, 1, AWAY);
    expect(m.state).toBe('closed');
    expect(m.doorT).toBe(0);
  });

  it('select() while standing outside the cabin does nothing', () => {
    const m = createElevatorMachine();
    run(m, 1, NEAR);
    m.select('2');
    expect(m.state).toBe('open');
    expect(m.target).toBe(null);
    run(m, 3, NEAR);
    expect(m.state).toBe('open');
    expect(m.events).not.toContain('travel');
  });

  it('select() inside: closing, travelling, waits for arrived() AND minTravel, then arriving, open', () => {
    const m = openInside();
    m.select('2');
    expect(m.state).toBe('closing');
    expect(m.target).toBe('2');
    run(m, 0.8, INSIDE);
    expect(m.state).toBe('travelling');
    expect(m.doorT).toBe(0);
    run(m, 0.5, INSIDE);
    m.arrived(); // tầng mới tải xong ở giây 0,5
    expect(m.state).toBe('travelling');
    run(m, 0.9, INSIDE); // giây 1,4
    expect(m.state).toBe('travelling');
    run(m, 0.15, INSIDE); // giây 1,55
    expect(m.state).toBe('arriving');
    expect(m.events).toContain('travel');
    expect(m.events).toContain('arrive');
    run(m, 0.9, INSIDE);
    expect(m.state).toBe('open');
    expect(m.target).toBe(null);
  });

  it('keeps travelling past minTravel until arrived() is called', () => {
    const m = openInside();
    m.select('3');
    run(m, 0.8 + 4, INSIDE);
    expect(m.state).toBe('travelling');
    m.arrived();
    m.update(0.05, INSIDE);
    expect(m.state).toBe('arriving');
  });

  it('failed() while travelling reopens the doors on the old floor and emits loadFailed', () => {
    const m = openInside();
    m.select('2');
    run(m, 0.8 + 0.3, INSIDE);
    expect(m.state).toBe('travelling');
    m.failed();
    run(m, 0.9, INSIDE);
    expect(m.state).toBe('open');
    expect(m.doorT).toBe(1);
    expect(m.target).toBe(null);
    expect(m.events).toContain('loadFailed');
    expect(m.events).not.toContain('arrive');
  });

  it('failed() during closing (load failed fast) also reopens and emits loadFailed', () => {
    const m = openInside();
    m.select('2');
    run(m, 0.2, INSIDE);
    expect(m.state).toBe('closing');
    m.failed();
    run(m, 1, INSIDE);
    expect(m.state).toBe('open');
    expect(m.events).toContain('loadFailed');
    expect(m.events).not.toContain('travel');
  });

  it('failed() while arriving (new floor could not be built) reopens on the old floor', () => {
    const m = openInside();
    m.select('2');
    m.arrived();
    run(m, 0.8 + 1.5, INSIDE);
    expect(m.state).toBe('arriving');
    m.failed();
    expect(m.target).toBe(null);
    run(m, 0.9, INSIDE);
    expect(m.state).toBe('open');
    expect(m.events).toContain('loadFailed');
  });

  it('arrived()/failed() with nothing selected are ignored', () => {
    const m = openInside();
    m.arrived();
    m.failed();
    run(m, 1, INSIDE);
    expect(m.state).toBe('open');
    expect(m.events).not.toContain('loadFailed');
  });

  it('ignores a second select() while a trip is under way', () => {
    const m = openInside();
    m.select('2');
    run(m, 0.3, INSIDE);
    m.select('9');
    expect(m.target).toBe('2');
  });

  it('respects custom doorTime and minTravel', () => {
    const m = createElevatorMachine({ doorTime: 0.2, minTravel: 0.4 });
    run(m, 0.25, INSIDE);
    expect(m.state).toBe('open');
    m.select('2');
    m.arrived();
    run(m, 0.25, INSIDE);
    expect(m.state).toBe('travelling');
    run(m, 0.4, INSIDE);
    expect(m.state).toBe('arriving');
  });
});

describe('buildElevatorCabin', () => {
  const ctx = () => ({ ...createRoomCtx(THREE), shellScale: 1 });

  it('builds a 2.4 m cabin whose door faces north at rot 0', () => {
    const c = buildElevatorCabin(THREE, ctx(), { x: 2, z: 50, rot: 0 });
    expect(c.group.position.x).toBe(2);
    expect(c.group.position.z).toBe(50);
    expect(inRect(2, 50, c.insideRect)).toBe(true);
    expect(inRect(2, 48, c.frontRect)).toBe(true); // trước cửa = phía Bắc (z nhỏ hơn)
    expect(inRect(2, 52, c.frontRect)).toBe(false);
    expect(inRect(2, 48, c.insideRect)).toBe(false);
    const box = new THREE.Box3().setFromObject(c.group);
    expect(box.max.x - box.min.x).toBeCloseTo(2.4, 1);
    expect(box.max.z - box.min.z).toBeCloseTo(2.4, 1);
  });

  it('turns the door with rot (clockwise degrees, like rooms)', () => {
    const c = buildElevatorCabin(THREE, ctx(), { x: 0, z: 0, rot: 90 });
    expect(inRect(2, 0, c.frontRect)).toBe(true); // rot 90: cửa nhìn sang phía Đông
    expect(inRect(-2, 0, c.frontRect)).toBe(false);
  });

  it('walls collide but leave a 1.8 m door gap; the door segment closes it', () => {
    const c = buildElevatorCabin(THREE, ctx(), { x: 0, z: 0, rot: 0 });
    expect(c.colliders.length).toBeGreaterThanOrEqual(4);
    const crossesDoorLine = ([ax, az, bx, bz]) => Math.min(az, bz) <= -1.1 && Math.max(az, bz) >= -1.3 && Math.max(Math.abs(ax), Math.abs(bx)) < 0.89;
    expect(c.colliders.some(crossesDoorLine)).toBe(false);
    const [ax, , bx] = c.doorSegment;
    expect(Math.abs(bx - ax)).toBeCloseTo(1.8, 5);
  });

  it('the door opening is at least 2.6 m high, panel stays under the 3.2 m cut', () => {
    const c = buildElevatorCabin(THREE, ctx(), { x: 0, z: 0, rot: 0 });
    expect(CABIN.doorH).toBeGreaterThanOrEqual(2.6);
    const leaf = new THREE.Box3().setFromObject(c.group.getObjectByName('door-left'));
    expect(leaf.max.y - leaf.min.y).toBeGreaterThanOrEqual(2.6 - 1e-6); // hình khối lưu float32
    // không có gì của cabin chắn khoảng cửa (|x| < 0,9, mặt trước) dưới 2,6 m, trừ hai cánh cửa
    c.group.updateMatrixWorld(true);
    const blockers = c.group.children.filter((o) => o.isMesh && !o.name.startsWith('door-')).filter((o) => {
      const b = new THREE.Box3().setFromObject(o);
      return b.min.z < -1.1 && b.max.x > -0.9 + 1e-6 && b.min.x < 0.9 - 1e-6 && b.min.y < 2.6 - 1e-6 && b.max.y > 0.05;
    });
    expect(blockers.map((o) => o.name || o.geometry.type)).toEqual([]);
    const panel = new THREE.Box3().setFromObject(c.group.getObjectByName('floor-panel'));
    expect(panel.min.y).toBeGreaterThanOrEqual(2.6 - 1e-6);
    expect(panel.max.y).toBeLessThan(3.2);
  });

  it('setDoors slides the two leaves apart, clearing the 1.8 m opening', () => {
    const c = buildElevatorCabin(THREE, ctx(), { x: 0, z: 0, rot: 0 });
    const left = c.group.getObjectByName('door-left');
    const right = c.group.getObjectByName('door-right');
    const box = (o) => new THREE.Box3().setFromObject(o);
    c.setDoors(0);
    expect(box(left).max.x).toBeCloseTo(0, 2);
    expect(box(right).min.x).toBeCloseTo(0, 2);
    c.setDoors(1);
    expect(box(left).max.x).toBeLessThanOrEqual(-0.9 + 1e-6);
    expect(box(right).min.x).toBeGreaterThanOrEqual(0.9 - 1e-6);
  });
});

describe('smoke fixture hall-elevator', () => {
  const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
  const assemble = async (file, shellScale) => {
    const ctx = { ...createRoomCtx(THREE), shellScale };
    const piece = await loadPiece(url(...file), { isShell: true });
    expect(piece.errors).toEqual([]);
    const shell = instantiatePiece(THREE, ctx, piece);
    expect(shell.isPlaceholder).toBe(false);
    return assembleFloor(THREE, ctx, { floorId: 'x', shell, rooms: {}, floorLayout: { shellScale, rooms: [], connections: [] } });
  };

  it('is a valid shell whose elevator sits where floor 1 has it (x 1.75)', async () => {
    const hall = await assemble(['tests', 'fixtures', 'floors', 'hall-elevator.js'], 1);
    const f1 = await assemble(['public', 'floors', '1', 'shell.js'], 1.75);
    expect(Math.abs(hall.elevators[0].x - f1.elevators[0].x)).toBeLessThanOrEqual(0.01);
    expect(Math.abs(hall.elevators[0].z - f1.elevators[0].z)).toBeLessThanOrEqual(0.01);
    expect(Math.abs(hall.anchors.elevator.x - f1.anchors.elevator.x)).toBeLessThanOrEqual(0.01);
    expect(Math.abs(hall.anchors.elevator.z - f1.anchors.elevator.z)).toBeLessThanOrEqual(0.01);
  });

  it('floor 1: the elevator anchor stands in front of the cabin door', async () => {
    const f1 = await assemble(['public', 'floors', '1', 'shell.js'], 1.75);
    const cabin = buildElevatorCabin(THREE, { ...createRoomCtx(THREE) }, f1.elevators[0]);
    expect(inRect(f1.anchors.elevator.x, f1.anchors.elevator.z, cabin.frontRect)).toBe(true);
  });
});

describe('floor 1: the cabin fits the shell and the seed layout', () => {
  const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
  const seed = JSON.parse(readFileSync(new URL('../../storage-seed/data/layout.json', import.meta.url), 'utf8')).floors['1'];

  it('cabin + 2.2 m in front of the door lie inside walkable and clear of shell colliders and rooms', async () => {
    const ctx = { ...createRoomCtx(THREE), shellScale: seed.shellScale };
    const shellP = await loadPiece(url('public', 'floors', '1', 'shell.js'), { isShell: true });
    const shell = instantiatePiece(THREE, ctx, shellP);
    const rooms = {};
    for (const pl of seed.rooms) {
      const p = await loadPiece(url('public', 'rooms', `${pl.id}.js`), { expectedId: pl.id });
      rooms[pl.id] = instantiatePiece(THREE, ctx, p, { id: pl.id });
    }
    const a = assembleFloor(THREE, ctx, { floorId: '1', shell, rooms, floorLayout: seed });
    const e = a.elevators[0];
    const cabin = buildElevatorCabin(THREE, ctx, e);
    const body = { x: e.x, z: e.z, w: CABIN.w, d: CABIN.d, rot: e.rot };
    // chừa nửa bề dày tường bao (0,3 m) quanh cabin
    const bodyWithWall = { ...body, w: body.w + 0.3, d: body.d + 0.3 };
    expect(polygonContainsRect(a.walkable, bodyWithWall)).toBe(true);
    expect(polygonContainsRect(a.walkable, cabin.frontRect)).toBe(true);
    for (const c of shell.colliders) {
      const r = { x: c.x, z: c.z, w: c.w, d: c.d, rot: 0 };
      expect(rectsOverlap(r, body)).toBe(false);
      expect(rectsOverlap(r, cabin.frontRect)).toBe(false);
    }
    for (const pl of seed.rooms) {
      const { w, d } = rooms[pl.id].meta.size;
      const r = { x: pl.x, z: pl.z, w, d, rot: pl.rot || 0 };
      expect(rectsOverlap(r, body), pl.id).toBe(false);
      expect(rectsOverlap(r, cabin.frontRect), pl.id).toBe(false);
    }
    // không đoạn tường nào của khung tầng cắt qua cabin hay khoảng trước cửa
    const hit = a.segments.filter(([x1, z1, x2, z2]) => [body, cabin.frontRect].some((r) => inRect((x1 + x2) / 2, (z1 + z2) / 2, r)));
    expect(hit).toEqual([]);
    expect(rectEdges(body).length).toBe(4);
  });
});

describe.each(['2', '3', '9'])('floor %s: the cabin fits the shell and the seed layout', (floorId) => {
  const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
  const seed = JSON.parse(readFileSync(new URL('../../storage-seed/data/layout.json', import.meta.url), 'utf8')).floors[floorId];

  it('cabin + 2.2 m in front of the door lie inside walkable and clear of colliders and rooms', async () => {
    const ctx = { ...createRoomCtx(THREE), shellScale: seed.shellScale };
    const shellP = await loadPiece(url('public', 'floors', floorId, 'shell.js'), { isShell: true });
    expect(shellP.errors).toEqual([]);
    const shell = instantiatePiece(THREE, ctx, shellP);
    expect(shell.isPlaceholder).toBe(false);
    const rooms = {};
    for (const pl of seed.rooms) {
      const p = await loadPiece(url('public', 'rooms', `${pl.id}.js`), { expectedId: pl.id });
      rooms[pl.id] = instantiatePiece(THREE, ctx, p, { id: pl.id });
    }
    const a = assembleFloor(THREE, ctx, { floorId, shell, rooms, floorLayout: seed });
    expect(a.elevators.length).toBe(1);
    const e = a.elevators[0];
    const cabin = buildElevatorCabin(THREE, ctx, e);
    const body = { x: e.x, z: e.z, w: CABIN.w, d: CABIN.d, rot: e.rot };
    expect(polygonContainsRect(a.walkable, { ...body, w: body.w + 0.3, d: body.d + 0.3 })).toBe(true);
    expect(polygonContainsRect(a.walkable, cabin.frontRect)).toBe(true);
    for (const c of shell.colliders) {
      const r = { x: c.x, z: c.z, w: c.w, d: c.d, rot: c.rot || 0 };
      expect(rectsOverlap(r, body)).toBe(false);
      expect(rectsOverlap(r, cabin.frontRect)).toBe(false);
    }
    for (const pl of seed.rooms) {
      const { w, d } = rooms[pl.id].meta.size;
      const r = { x: pl.x, z: pl.z, w, d, rot: pl.rot || 0 };
      expect(rectsOverlap(r, body), pl.id).toBe(false);
      expect(rectsOverlap(r, cabin.frontRect), pl.id).toBe(false);
    }
    const hit = a.segments.filter(([x1, z1, x2, z2]) => [body, cabin.frontRect].some((r) => inRect((x1 + x2) / 2, (z1 + z2) / 2, r)));
    expect(hit).toEqual([]);
    // chỗ đứng chờ (anchors.elevator) ở ngay trước cửa
    expect(inRect(a.anchors.elevator.x, a.anchors.elevator.z, cabin.frontRect)).toBe(true);
  });
});

// Cùng một giếng thang: thang máy của các lầu cùng toà nhà (2, 3, 9) trùng nhau ≤ 0,01 m (kiểm tra duy nhất ở đây).
describe('floors 2, 3 and 9 share one elevator shaft', () => {
  const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
  it('their elevators coincide within 0.01 m in world coordinates', async () => {
    const layout = JSON.parse(readFileSync(new URL('../../storage-seed/data/layout.json', import.meta.url), 'utf8')).floors;
    const world = [];
    for (const id of ['2', '3', '9']) {
      const p = await loadPiece(url('public', 'floors', id, 'shell.js'), { isShell: true });
      expect(p.errors, id).toEqual([]);
      expect(p.meta.elevators.length, id).toBe(1);
      const e = p.meta.elevators[0];
      const s = layout[id].shellScale;
      world.push({ id, x: e.x * s, z: e.z * s, rot: e.rot });
    }
    const [a, ...rest] = world;
    for (const b of rest) {
      expect(Math.abs(a.x - b.x), b.id).toBeLessThanOrEqual(0.01);
      expect(Math.abs(a.z - b.z), b.id).toBeLessThanOrEqual(0.01);
      expect(b.rot, b.id).toBe(a.rot);
    }
  });
});

describe('withTimeout', () => {
  it('passes the result through when in time', async () => {
    await expect(withTimeout(Promise.resolve(7), 50)).resolves.toBe(7);
  });
  it('rejects a promise that never settles', async () => {
    await expect(withTimeout(new Promise(() => {}), 20)).rejects.toThrow('Quá thời gian');
  });
  it('passes the original error through', async () => {
    await expect(withTimeout(Promise.reject(new Error('404')), 50)).rejects.toThrow('404');
  });
});
