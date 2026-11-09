import { describe, it, expect } from 'vitest';
import {
  toWorld,
  rectCorners,
  rectEdges,
  rectsOverlap,
  rectGap,
  pointInPolygon,
  polygonContainsRect,
} from '../../lib/geometry/rect.js';

const room = (x, z = 0, rot = 0, w = 10, d = 10) => ({ x, z, w, d, rot });

describe('toWorld', () => {
  it('rotates 90 degrees', () => {
    const [x, z] = toWorld([1, 0], { x: 0, z: 0, rot: 90 });
    expect(x).toBeCloseTo(0);
    expect(z).toBeCloseTo(1);
  });
  it('rotates 180 degrees with offset', () => {
    const [x, z] = toWorld([0, -1], { x: 5, z: 5, rot: 180 });
    expect(x).toBeCloseTo(5);
    expect(z).toBeCloseTo(6);
  });
});

describe('rectCorners / rectEdges', () => {
  it('returns 4 corners and 4 edges', () => {
    const c = rectCorners(room(0));
    expect(c).toHaveLength(4);
    expect(c).toContainEqual([-5, -5]);
    expect(c).toContainEqual([5, 5]);
    const e = rectEdges(room(0));
    expect(e).toHaveLength(4);
    e.forEach((s) => expect(s).toHaveLength(4));
  });
});

describe('rectsOverlap / rectGap', () => {
  it('touching edges do not overlap', () => {
    expect(rectsOverlap(room(0), room(10))).toBe(false);
    expect(rectGap(room(0), room(10))).toBeCloseTo(0);
  });
  it('overlapping at x:9', () => {
    expect(rectsOverlap(room(0), room(9))).toBe(true);
    expect(rectGap(room(0), room(9))).toBe(0);
  });
  it('gap 1.5 at x:11.5', () => {
    expect(rectsOverlap(room(0), room(11.5))).toBe(false);
    expect(rectGap(room(0), room(11.5))).toBeCloseTo(1.5);
  });
  it('rotated corner pokes in', () => {
    expect(rectsOverlap(room(0), room(12, 0, 45))).toBe(true);
  });
});

describe('pointInPolygon / polygonContainsRect', () => {
  const sq = [[-10, -10], [10, -10], [10, 10], [-10, 10]];
  it('point in polygon', () => {
    expect(pointInPolygon([0, 0], sq)).toBe(true);
    expect(pointInPolygon([11, 0], sq)).toBe(false);
  });
  it('contains rotated rect', () => {
    expect(polygonContainsRect(sq, room(0, 0, 45))).toBe(true);
    expect(polygonContainsRect(sq, room(6, 0, 45))).toBe(false);
  });
  it('rect flush against the polygon edge is contained', () => {
    expect(polygonContainsRect(sq, room(5, 0))).toBe(true); // right edge at x=10
    expect(polygonContainsRect(sq, room(-5, -5))).toBe(true); // flush in a corner
    expect(pointInPolygon([10, 3], sq)).toBe(true);
  });
  it('rot 45 rect flush against a 45 degree polygon edge is contained', () => {
    const diamond = [[0, -20], [20, 0], [0, 20], [-20, 0]];
    // rect 10x10 at rot 45 has half-diagonal 7.071; centre on the axis so a side lies on the edge
    const k = 20 / Math.SQRT2 - 5; // distance from origin to edge = 14.142; rect half-side 5
    const c = k / Math.SQRT2;
    expect(polygonContainsRect(diamond, { x: c, z: c, w: 10, d: 10, rot: 45 })).toBe(true);
    expect(polygonContainsRect(diamond, { x: c + 0.5, z: c + 0.5, w: 10, d: 10, rot: 45 })).toBe(false);
  });
  it('concave L polygon: rect with all corners inside but spanning the notch is not contained', () => {
    const L = [[0, 0], [20, 0], [20, 10], [10, 10], [10, 20], [0, 20]];
    expect(polygonContainsRect(L, { x: 5, z: 5, w: 8, d: 8, rot: 0 })).toBe(true);
    expect(polygonContainsRect(L, { x: 9, z: 9, w: 16, d: 16, rot: 0 })).toBe(false);
    // corners (1,1),(17,1),(17,17)? out; use rect whose 4 corners are inside the L yet crosses the notch
    expect(polygonContainsRect(L, { x: 10, z: 10, w: 8, d: 8, rot: 45 })).toBe(false);
  });
});
