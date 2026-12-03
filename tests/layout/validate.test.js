import { describe, it, expect } from 'vitest';
import { validateFloor } from '../../lib/layout/validate.js';

const walkable = [[-20, -20], [20, -20], [20, 20], [-20, 20]];
const meta = (name, doors = [{ id: 'main', wall: 'S', offset: 0, width: 3, height: 3 }]) => ({
  name,
  size: { w: 10, d: 10, h: 4 },
  doors,
});
const room = (id, x, z, rot = 0, doors) => ({ id, meta: meta(`Phòng ${id}`, doors), x, z, rot });
const run = (rooms, extra = {}) => validateFloor({ walkable, shellObstacles: [], connections: [], rooms, ...extra });
const codes = (issues, id) => issues.filter((i) => i.roomId === id).map((i) => i.code).sort();

describe('validateFloor', () => {
  it('no issues when rooms are well apart', () => {
    expect(run([room('A', -10, -8), room('B', 10, -8)])).toEqual([]);
  });
  it('OVERLAP on both rooms', () => {
    const r = run([room('A', -3, -8), room('B', 3, -8)]);
    expect(codes(r, 'A')).toContain('OVERLAP');
    expect(codes(r, 'B')).toContain('OVERLAP');
    expect(r.find((i) => i.roomId === 'A' && i.code === 'OVERLAP').message).toBe('Phòng A chồng lên Phòng B');
  });
  it('OVERLAP with a shell obstacle reported on the room only', () => {
    const r = run([room('A', -10, -8)], { shellObstacles: [{ x: -10, z: -8, w: 2, d: 2 }] });
    expect(codes(r, 'A')).toContain('OVERLAP');
    expect(r.every((i) => i.roomId === 'A')).toBe(true);
  });
  it('TIGHT_GAP for each room when 1 m apart', () => {
    const r = run([room('A', -10.5, -8), room('B', 0.5, -8)]);
    expect(codes(r, 'A')).toEqual(['TIGHT_GAP']);
    expect(codes(r, 'B')).toEqual(['TIGHT_GAP']);
    expect(r[0].message).toMatch(/hẹp hơn 1\.5 m/);
  });
  it('S door facing the outer wall is DOOR_BLOCKED', () => {
    const r = run([room('A', 0, 14)]); // south edge at z=19, zone to 20.5
    expect(codes(r, 'A')).toEqual(['DOOR_BLOCKED']);
    expect(r[0].message).toBe('Cửa main của Phòng A bị chắn');
  });
  it('door clearance rotates with the room', () => {
    // rot 90: S door normal becomes -X; room at x=-14 -> west edge -19, zone to -20.5
    expect(codes(run([room('A', -14, 0, 90)]), 'A')).toEqual(['DOOR_BLOCKED']);
    expect(run([room('A', 14, 0, 90)])).toEqual([]);
  });
  it('door blocked by another room', () => {
    const r = run([room('A', -10, -8), room('B', -10, 3.5)]); // B top at -1.5; A south edge -3, zone to -1.5 touches only
    expect(r.filter((i) => i.code === 'DOOR_BLOCKED')).toEqual([]);
    const r2 = run([room('A', -10, -8), room('B', -10, 2.5)]); // B top -2.5 -> inside zone, gap 0.5
    expect(codes(r2, 'A')).toContain('DOOR_BLOCKED');
  });
  it('flush rooms joined by a connection give no issues', () => {
    const rooms = [
      room('A', -5, -8, 0, [{ id: 'e', wall: 'E', offset: 0, width: 3, height: 3 }]),
      room('B', 5, -8, 0, [{ id: 'w', wall: 'W', offset: 0, width: 3, height: 3 }]),
    ];
    expect(run(rooms, { connections: [{ a: 'A.e', b: 'B.w' }] })).toEqual([]);
    expect(codes(run(rooms), 'A')).toContain('DOOR_BLOCKED');
  });
  it('connected rooms exempt from TIGHT_GAP but still OVERLAP', () => {
    const rooms = [room('A', -10.5, -8), room('B', 0.5, -8)];
    const conn = [{ a: 'A.main', b: 'B.main' }];
    expect(run(rooms, { connections: conn }).filter((i) => i.code === 'TIGHT_GAP')).toEqual([]);
    const r = run([room('A', -3, -8), room('B', 3, -8)], { connections: conn });
    expect(codes(r, 'A')).toContain('OVERLAP');
  });
  it('rot 45 room crossing the walkable edge is OUTSIDE', () => {
    const r = run([room('A', 15, -8, 45)]);
    expect(codes(r, 'A')).toContain('OUTSIDE');
    expect(r.find((i) => i.code === 'OUTSIDE').message).toBe('Phòng A nằm ngoài sàn đi được');
  });
  it('room flush against walkable edge is not OUTSIDE', () => {
    expect(codes(run([room('A', -15, -8, 0, [])]), 'A')).toEqual([]);
  });
  it('skips rooms with invalid meta', () => {
    expect(run([{ id: 'X', meta: null, x: 0, z: 0, rot: 0 }, { id: 'Y', x: 0, z: 0 }, room('A', 0, 0)])).toEqual([]);
  });

  it('door on an open wall does not trigger DOOR_BLOCKED near boundary', () => {
    const r = {
      id: 'A',
      meta: {
        ...meta('Phòng A', [
          { id: 'n', wall: 'N', offset: 0, width: 3, height: 3 },
          { id: 'main', wall: 'S', offset: 0, width: 3, height: 3 },
        ]),
        walls: { S: { kind: 'open' } },
      },
      x: 0,
      z: 14,
      rot: 0,
    };
    expect(run([r])).toEqual([]);
  });

  it('exempts adjacent rooms with facing open walls from TIGHT_GAP (including rotated rooms)', () => {
    const a = {
      id: 'A',
      meta: { ...meta('Phòng A', []), walls: { E: { kind: 'open' } } },
      x: -5.2,
      z: 0,
      rot: 0,
    };
    const b = {
      id: 'B',
      meta: { ...meta('Phòng B', []), walls: { W: { kind: 'open' } } },
      x: 5.2,
      z: 0,
      rot: 0,
    };
    expect(run([a, b]).filter((i) => i.code === 'TIGHT_GAP')).toEqual([]);

    // Xoay B 180 độ: tường E thành quay về -X (đối diện E của A)
    const bRot = {
      id: 'B',
      meta: { ...meta('Phòng B', []), walls: { E: { kind: 'open' } } },
      x: 5.2,
      z: 0,
      rot: 180,
    };
    expect(run([a, bRot]).filter((i) => i.code === 'TIGHT_GAP')).toEqual([]);

    // Hai tường kín đối diện nhau cách 0.4 m vẫn báo TIGHT_GAP
    const closedA = { ...a, meta: meta('Phòng A', []) };
    const closedB = { ...b, meta: meta('Phòng B', []) };
    expect(codes(run([closedA, closedB]), 'A')).toContain('TIGHT_GAP');
  });

  it('reports DOOR_BLOCKED when a doorless room has its open wall completely blocked by walkable edge, and passes when clear', () => {
    const blockedOpen = {
      id: 'A',
      meta: { ...meta('Phòng A', []), walls: { S: { kind: 'open' } } },
      x: 0,
      z: 15,
      rot: 0,
    };
    const r = run([blockedOpen]);
    expect(codes(r, 'A')).toEqual(['DOOR_BLOCKED']);
    expect(r[0].message).toBe('Cạnh mở của Phòng A bị chắn lối vào');

    const clearOpen = { ...blockedOpen, z: 0 };
    expect(run([clearOpen])).toEqual([]);
  });
});
