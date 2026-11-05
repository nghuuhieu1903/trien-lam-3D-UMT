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
});
