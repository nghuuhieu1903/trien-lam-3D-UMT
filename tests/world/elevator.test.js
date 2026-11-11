import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { loadPiece, instantiatePiece } from '../../lib/rooms/loader.js';
import { assembleFloor } from '../../lib/world/assembleFloor.js';
import { createElevatorMachine, buildElevatorCabin, inRect } from '../../lib/world/elevator.js';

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
    run(m, 0.7, NEAR);
    expect(m.state).toBe('opening');
    run(m, 0.1, NEAR);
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
    expect(Math.abs(hall.anchors.elevator.z - f1.anchors.elevator.z)).toBeLessThanOrEqual(0.01);
  });

  it('floor 1: the elevator anchor stands in front of the cabin door', async () => {
    const f1 = await assemble(['public', 'floors', '1', 'shell.js'], 1.75);
    const cabin = buildElevatorCabin(THREE, { ...createRoomCtx(THREE) }, f1.elevators[0]);
    expect(inRect(f1.anchors.elevator.x, f1.anchors.elevator.z, cabin.frontRect)).toBe(true);
  });
});
