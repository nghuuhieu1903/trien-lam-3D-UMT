import { describe, it, expect } from 'vitest';
import {
  snapPosition, snapRotation, findDoorSnap, createHistory, planToWorld, worldToPlan, calibratePlan,
  reconcileConnections, addConnection, placeRoom,
} from '../../lib/layout/editor.js';

const door = (id, wall, offset = 0) => ({ id, wall, offset, width: 2, height: 2.6 });
const meta = (doors) => ({ size: { w: 10, d: 10, h: 3 }, doors });
const A = { id: 'A', meta: meta([door('east', 'E')]), x: 0, z: 0, rot: 0 };
// Cửa W của B nằm ở x = bx - 5; cửa E của A ở x = 5.
const B = (bx, doors = [door('west', 'W')]) => ({ id: 'B', meta: meta(doors), x: bx, z: 0, rot: 0 });

describe('snapPosition', () => {
  it('rounds to the 0.25 m grid by default', () => {
    expect(snapPosition(1.1)).toBe(1);
    expect(snapPosition(1.13)).toBe(1.25);
    expect(snapPosition(-0.1)).toBe(0);
    expect(Object.is(snapPosition(-0.1), -0)).toBe(false);
  });
  it('takes another grid', () => {
    expect(snapPosition(1.4, 1)).toBe(1);
  });
});

describe('snapRotation', () => {
  it('rounds to multiples of 45 and wraps to 0–359', () => {
    expect(snapRotation(30)).toBe(45);
    expect(snapRotation(-10)).toBe(0);
    expect(snapRotation(370)).toBe(0);
    expect(snapRotation(-45)).toBe(315);
    expect(snapRotation(359)).toBe(0);
    expect(Object.is(snapRotation(-10), -0)).toBe(false);
  });
  it('free mode only wraps', () => {
    expect(snapRotation(200, true)).toBe(200);
    expect(snapRotation(-10, true)).toBe(350);
    expect(snapRotation(360, true)).toBe(0);
  });
});

describe('findDoorSnap', () => {
  it('finds E and W doors 0.2 m apart, with the move that makes them coincide', () => {
    const s = findDoorSnap(A, [B(10.2)]);
    expect(s.connection).toEqual({ a: 'A.east', b: 'B.west' });
    expect(s.dx).toBeCloseTo(0.2);
    expect(s.dz).toBeCloseTo(0);
  });
  it('returns null at 0.5 m', () => {
    expect(findDoorSnap(A, [B(10.5)])).toBeNull();
  });
  it('returns null when the doors face the same way', () => {
    expect(findDoorSnap(A, [B(10.2, [door('e2', 'E')])])).toBeNull();
    const twin = { id: 'C', meta: meta([door('e', 'E')]), x: 0.1, z: 0, rot: 0 };
    expect(findDoorSnap(A, [twin])).toBeNull();
  });
  it('accepts exactly the threshold', () => {
    expect(findDoorSnap(A, [B(10.3)])).not.toBeNull();
    expect(findDoorSnap(A, [B(10.31)])).toBeNull();
  });
  it('uses world normals of rotated rooms', () => {
    // B xoay 180: cửa E của nó quay về phía tây, tâm cửa ở x = bx - 5.
    const r = { id: 'B', meta: meta([door('e', 'E')]), x: 10.1, z: 0, rot: 180 };
    expect(findDoorSnap(A, [r]).connection).toEqual({ a: 'A.east', b: 'B.e' });
    // B xoay 90: cửa W quay về phía bắc, không đối diện cửa E của A.
    const q = { id: 'B', meta: meta([door('w', 'W')]), x: 5.1, z: 5, rot: 90 };
    expect(findDoorSnap(A, [q])).toBeNull();
  });
  it('picks the nearest pair and ignores the moving room itself', () => {
    const near = { id: 'N', meta: meta([door('w', 'W')]), x: 10.1, z: 0, rot: 0 };
    const far = { id: 'F', meta: meta([door('w', 'W')]), x: 10.25, z: 0, rot: 0 };
    expect(findDoorSnap(A, [far, near, A]).connection.b).toBe('N.w');
  });
  it('skips rooms without a usable meta', () => {
    expect(findDoorSnap(A, [{ id: 'X', x: 10, z: 0, rot: 0 }])).toBeNull();
    expect(findDoorSnap({ ...A, meta: null }, [B(10)])).toBeNull();
  });
});

describe('createHistory', () => {
  it('push 3, undo 2, redo 1 lands on the second state', () => {
    const h = createHistory('s0');
    h.push('s1');
    h.push('s2');
    h.push('s3');
    h.undo();
    h.undo();
    expect(h.state).toBe('s1');
    h.redo();
    expect(h.state).toBe('s2');
  });
  it('reports canUndo / canRedo and ignores undo at the ends', () => {
    const h = createHistory(1);
    expect(h.canUndo).toBe(false);
    expect(h.canRedo).toBe(false);
    expect(h.undo()).toBe(1);
    expect(h.redo()).toBe(1);
    h.push(2);
    expect(h.canUndo).toBe(true);
    h.undo();
    expect(h.canRedo).toBe(true);
  });
  it('push clears the redo branch', () => {
    const h = createHistory(1);
    h.push(2);
    h.undo();
    h.push(3);
    expect(h.canRedo).toBe(false);
    expect(h.state).toBe(3);
  });
  it('keeps at most 100 undo steps', () => {
    const h = createHistory(0);
    for (let i = 1; i <= 150; i++) h.push(i);
    let n = 0;
    while (h.canUndo) {
      h.undo();
      n++;
    }
    expect(n).toBe(100);
    expect(h.state).toBe(50);
  });
});

describe('sa bàn', () => {
  const plan = { imageW: 1600, imageH: 1590, pxPerMeter: 20, offsetX: -10, offsetZ: 5, rotation: 0 };
  it('planToWorld: top-left corner is the offset, scale is px per metre', () => {
    expect(planToWorld([0, 0], plan)).toEqual([-10, 5]);
    expect(planToWorld([200, 40], plan)).toEqual([0, 7]);
  });
  it('rotation is clockwise about the top-left corner (+X right, +Z down)', () => {
    const [x, z] = planToWorld([200, 0], { ...plan, rotation: 90 });
    expect(x).toBeCloseTo(-10);
    expect(z).toBeCloseTo(15);
  });
  it('worldToPlan is the inverse, with and without rotation', () => {
    for (const rotation of [0, 37.5, 90, 200, 315]) {
      const p = { ...plan, rotation };
      const [px, py] = worldToPlan(planToWorld([321.5, 987.25], p), p);
      expect(px).toBeCloseTo(321.5);
      expect(py).toBeCloseTo(987.25);
    }
  });
  it('calibratePlan returns px per metre', () => {
    expect(calibratePlan([0, 0], [230, 0], 10)).toBe(23);
    expect(calibratePlan([10, 10], [40, 50], 5)).toBe(10);
  });
  it('calibratePlan refuses a non-positive distance', () => {
    expect(calibratePlan([0, 0], [230, 0], 0)).toBeNull();
    expect(calibratePlan([0, 0], [230, 0], -3)).toBeNull();
    expect(calibratePlan([0, 0], [0, 0], 3)).toBeNull();
  });
});

describe('reconcileConnections', () => {
  const metas = { A: A.meta, B: B(0).meta };
  const c = { a: 'A.east', b: 'B.west' };
  const rooms = (bx) => [{ id: 'A', x: 0, z: 0, rot: 0 }, { id: 'B', x: bx, z: 0, rot: 0 }];
  it('keeps a connection within 0.3 m', () => {
    expect(reconcileConnections(rooms(10.3), metas, [c])).toEqual([c]);
  });
  it('removes one whose doors moved apart', () => {
    expect(reconcileConnections(rooms(11), metas, [c])).toEqual([]);
  });
  it('removes one whose room has left the floor', () => {
    expect(reconcileConnections(rooms(10).slice(0, 1), metas, [c])).toEqual([]);
  });
  it('removes one broken by rotation', () => {
    const r = rooms(10);
    r[1].rot = 90;
    expect(reconcileConnections(r, metas, [c])).toEqual([]);
  });
  it('keeps one it cannot judge: meta or door unknown', () => {
    expect(reconcileConnections(rooms(50), { A: A.meta }, [c])).toEqual([c]);
    expect(reconcileConnections(rooms(50), metas, [{ a: 'A.east', b: 'B.nope' }])).toEqual([{ a: 'A.east', b: 'B.nope' }]);
  });
});

describe('addConnection', () => {
  it('appends a new pair', () => {
    expect(addConnection([], { a: 'A.x', b: 'B.y' })).toEqual([{ a: 'A.x', b: 'B.y' }]);
  });
  it('does not duplicate, whatever the order', () => {
    const cs = [{ a: 'A.x', b: 'B.y' }];
    expect(addConnection(cs, { a: 'A.x', b: 'B.y' })).toBe(cs);
    expect(addConnection(cs, { a: 'B.y', b: 'A.x' })).toBe(cs);
  });
});

describe('placeRoom', () => {
  const metas = { A: A.meta, B: B(0).meta };
  const floor = (bx, connections = []) => ({
    rooms: [{ id: 'A', x: 0, z: 0, rot: 0 }, { id: 'B', x: bx, z: 0, rot: 0 }],
    connections,
  });
  const c = { a: 'B.west', b: 'A.east' };
  it('moves the room and snaps doors together, adding one connection', () => {
    const f = placeRoom(floor(30), 'B', { x: 10.2, z: 0.1 }, metas);
    const b = f.rooms.find((r) => r.id === 'B');
    expect(b.x).toBeCloseTo(10);
    expect(b.z).toBeCloseTo(0);
    expect(f.connections).toEqual([c]);
    expect(f.snapped).toEqual(c);
  });
  it('does not snap when asked not to', () => {
    const f = placeRoom(floor(30), 'B', { x: 10.2, z: 0 }, metas, { snap: false });
    expect(f.rooms[1].x).toBe(10.2);
    expect(f.connections).toEqual([]);
  });
  it('drops a connection when the room moves away, keeps other rooms in place', () => {
    const f = placeRoom(floor(10, [c]), 'B', { x: 20, z: 0 }, metas);
    expect(f.connections).toEqual([]);
    expect(f.rooms[0]).toEqual({ id: 'A', x: 0, z: 0, rot: 0 });
  });
  it('does not snap a door that is already used by another connection', () => {
    const base = floor(30, [{ a: 'A.east', b: 'Z.door' }]);
    base.rooms.push({ id: 'Z', x: 50, z: 0, rot: 0 }); // chưa có meta nên điểm nối được giữ
    const f = placeRoom(base, 'B', { x: 10.2, z: 0 }, metas);
    expect(f.rooms[1].x).toBe(10.2);
    expect(f.connections).toEqual([{ a: 'A.east', b: 'Z.door' }]);
  });
  it('rotates without snapping when only rot changes', () => {
    const f = placeRoom(floor(30), 'B', { rot: 90 }, metas, { snap: false });
    expect(f.rooms[1]).toEqual({ id: 'B', x: 30, z: 0, rot: 90 });
  });
});
