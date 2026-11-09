// Rotated rectangles in the floor plan's XZ plane.
// rot is in degrees, clockwise when viewing the plan from above (+X right, +Z down).

const EPS = 1e-9;

export function toWorld([lx, lz], { x, z, rot = 0 }) {
  const t = (rot * Math.PI) / 180;
  const c = Math.cos(t);
  const s = Math.sin(t);
  return [x + lx * c - lz * s, z + lx * s + lz * c];
}

export function rectCorners(rect) {
  const hw = rect.w / 2;
  const hd = rect.d / 2;
  return [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map((p) => toWorld(p, rect));
}

export function rectEdges(rect) {
  const c = rectCorners(rect);
  return c.map((p, i) => {
    const q = c[(i + 1) % 4];
    return [p[0], p[1], q[0], q[1]];
  });
}

function axes(rect) {
  const t = ((rect.rot || 0) * Math.PI) / 180;
  return [[Math.cos(t), Math.sin(t)], [-Math.sin(t), Math.cos(t)]];
}

function project(corners, [ax, az]) {
  let min = Infinity;
  let max = -Infinity;
  for (const [x, z] of corners) {
    const v = x * ax + z * az;
    if (v < min) min = v;
    if (v > max) max = v;
  }
  return [min, max];
}

// SAT. Edge-only contact is NOT an overlap.
export function rectsOverlap(a, b) {
  const ca = rectCorners(a);
  const cb = rectCorners(b);
  for (const axis of [...axes(a), ...axes(b)]) {
    const [aMin, aMax] = project(ca, axis);
    const [bMin, bMax] = project(cb, axis);
    if (aMax <= bMin + EPS || bMax <= aMin + EPS) return false;
  }
  return true;
}

function pointSegDist(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const len2 = dx * dx + dz * dz;
  let t = len2 === 0 ? 0 : ((px - ax) * dx + (pz - az) * dz) / len2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

// Smallest distance between the outlines of two non-overlapping rects (0 if overlapping).
export function rectGap(a, b) {
  if (rectsOverlap(a, b)) return 0;
  const ea = rectEdges(a);
  const eb = rectEdges(b);
  let best = Infinity;
  for (const [ax, az, bx, bz] of ea) {
    for (const [cx, cz] of rectCorners(b)) best = Math.min(best, pointSegDist(cx, cz, ax, az, bx, bz));
  }
  for (const [ax, az, bx, bz] of eb) {
    for (const [cx, cz] of rectCorners(a)) best = Math.min(best, pointSegDist(cx, cz, ax, az, bx, bz));
  }
  return best < EPS ? 0 : best;
}

const TOUCH = 1e-6;

// Ray casting; poly is [[x,z], ...]. A point on the boundary (within TOUCH) counts as inside.
export function pointInPolygon([x, z], poly) {
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    if (pointSegDist(x, z, poly[j][0], poly[j][1], poly[i][0], poly[i][1]) <= TOUCH) return true;
  }
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i];
    const [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

function segmentsCross(p, q) {
  const [ax, az, bx, bz] = p;
  const [cx, cz, dx, dz] = q;
  const d1 = (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
  const d2 = (bx - ax) * (dz - az) - (bz - az) * (dx - ax);
  const d3 = (dx - cx) * (az - cz) - (dz - cz) * (ax - cx);
  const d4 = (dx - cx) * (bz - cz) - (dz - cz) * (bx - cx);
  return d1 * d2 < -EPS && d3 * d4 < -EPS;
}

// True when every corner is inside and no polygon edge properly crosses a rect edge
// (the second check matters for concave polygons).
export function polygonContainsRect(poly, rect) {
  if (!rectCorners(rect).every((c) => pointInPolygon(c, poly))) return false;
  const re = rectEdges(rect);
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i];
    const q = poly[(i + 1) % poly.length];
    const pe = [p[0], p[1], q[0], q[1]];
    if (re.some((e) => segmentsCross(pe, e))) return false;
  }
  // A polygon vertex strictly inside the rect (concave notch) also breaks containment.
  const t = ((rect.rot || 0) * Math.PI) / 180;
  const c = Math.cos(t);
  const sn = Math.sin(t);
  for (const [px, pz] of poly) {
    const dx = px - rect.x;
    const dz = pz - rect.z;
    const lx = dx * c + dz * sn;
    const lz = -dx * sn + dz * c;
    if (Math.abs(lx) < rect.w / 2 - TOUCH && Math.abs(lz) < rect.d / 2 - TOUCH) return false;
  }
  return true;
}
