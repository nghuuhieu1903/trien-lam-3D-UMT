import { describe, it, expect } from 'vitest';
import { SEATED_EYE, SEAT_RANGE, seatView, nearestSeat } from '../../lib/world/seats.js';

const seat = (id, world) => ({ key: 'auditorium', seatId: id, world });

describe('seatView – tư thế ngồi', () => {
  it('eye 1.15 m above the floor under the seat, looking along the seat facing', () => {
    expect(SEATED_EYE).toBeCloseTo(1.15, 6);
    const v = seatView({ x: 2, y: 0.78, z: -3, rot: -90 });
    expect(v.eye).toEqual({ x: 2, y: 0.78 + SEATED_EYE, z: -3 });
    // rot -90: quay mặt về +X (Đông)
    expect(v.dir.x).toBeCloseTo(1, 9);
    expect(v.dir.z).toBeCloseTo(0, 9);
    // yaw cùng quy ước state.rot của người chơi: hướng (sin yaw, cos yaw)
    expect(Math.sin(v.yaw)).toBeCloseTo(1, 9);
    expect(Math.cos(v.yaw)).toBeCloseTo(0, 9);
  });
  it('rot 0 faces south (+Z), rot 90 faces west (−X); y defaults to 0', () => {
    const s = seatView({ x: 0, z: 0, rot: 0 });
    expect(s.eye.y).toBeCloseTo(SEATED_EYE, 9);
    expect(s.dir.x).toBeCloseTo(0, 9);
    expect(s.dir.z).toBeCloseTo(1, 9);
    const w = seatView({ x: 0, y: 0, z: 0, rot: 90 });
    expect(w.dir.x).toBeCloseTo(-1, 9);
    expect(w.dir.z).toBeCloseTo(0, 9);
  });
});

describe('nearestSeat – gợi ý "Ngồi xuống"', () => {
  const seats = [
    seat('a', { x: 0, y: 0.26, z: 2, rot: -90, standX: 0, standZ: 0.75 }),
    seat('b', { x: -1.25, y: 0.52, z: 2, rot: -90, standX: -1.25, standZ: 0.75 }),
  ];
  it('measures from the stand spot, nearest wins, only within range', () => {
    const n = nearestSeat(seats, 0.1, 0.7);
    expect(n.index).toBe(0);
    expect(n.rec).toBe(seats[0]);
    expect(n.distance).toBeCloseTo(Math.hypot(0.1, 0.05), 9);
    expect(nearestSeat(seats, -1.1, 0.8).rec.seatId).toBe('b');
    // khoảng cách tính từ chỗ đứng ở lối đi, không phải từ ghế: ngay cạnh ghế (cách lối đi 1,25 m) thì không gợi ý
    expect(SEAT_RANGE).toBeLessThan(1.25);
    expect(nearestSeat(seats, 0, 2)).toBeNull();
    expect(nearestSeat(seats, 0, 0.75 + SEAT_RANGE + 0.01)).toBeNull();
    expect(nearestSeat([], 0, 0)).toBeNull();
  });
});
