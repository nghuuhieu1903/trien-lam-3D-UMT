// Stand-in room used when a room file is missing or breaks the contract.
import { WALL_T, WALLS, FRAME_INSET, frameLocal, wallIntervals } from './contract.js';

export function placeholderMeta(id, name = id) {
  return {
    id,
    name,
    size: { w: 10, d: 10, h: 3.2 },
    doors: [{ id: 'main', wall: 'S', offset: 0, width: 2.0, height: 2.6 }],
    frames: [
      { id: 'f1', wall: 'N', offset: -2, y: 1.7, w: 1.6, h: 1.1 },
      { id: 'f2', wall: 'N', offset: 2, y: 1.7, w: 1.6, h: 1.1 },
      { id: 'f3', wall: 'E', offset: -2, y: 1.7, w: 1.6, h: 1.1 },
      { id: 'f4', wall: 'E', offset: 2, y: 1.7, w: 1.6, h: 1.1 },
    ],
    spawn: { x: 0, z: 3, facing: 'N' },
  };
}

// Point on the inner side of a wall: s along the wall (offset convention), t inward from the outline.
function wallPoint(meta, wall, s, t) {
  const { w, d } = meta.size;
  if (wall === 'N') return [s, -d / 2 + t];
  if (wall === 'E') return [w / 2 - t, s];
  if (wall === 'S') return [-s, d / 2 - t];
  return [-w / 2 + t, -s];
}

const ALONG_X = { N: true, S: true, E: false, W: false };
const FACING_ROT = { N: 0, E: -Math.PI / 2, S: Math.PI, W: Math.PI / 2 };

function addBox(THREE, parent, mat, sx, sy, sz, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

function buildWalls(THREE, group, meta, mat) {
  const { h } = meta.size;
  for (const wall of WALLS) {
    const half = (ALONG_X[wall] ? meta.size.w : meta.size.d) / 2;
    // Walls are centred on the outline. N/S run half a thickness past each corner to close it;
    // E/W stop at the inner faces of N/S so corners do not z-fight.
    const lo = ALONG_X[wall] ? -half - WALL_T / 2 : -half + WALL_T / 2;
    const hi = ALONG_X[wall] ? half + WALL_T / 2 : half - WALL_T / 2;
    const ext = (v) => (v <= -half + 1e-6 ? lo : v >= half - 1e-6 ? hi : Math.min(Math.max(v, lo), hi));
    const pieces = wallIntervals(meta, wall)
      .map(([a, b]) => [ext(a), ext(b), 0, h])
      .filter(([a, b]) => b - a > 1e-6);
    for (const dr of meta.doors || []) {
      if (dr.wall !== wall || dr.height >= h) continue;
      const off = dr.offset || 0;
      pieces.push([off - dr.width / 2, off + dr.width / 2, dr.height, h]);
    }
    for (const [a, b, y0, y1] of pieces) {
      const [x, z] = wallPoint(meta, wall, (a + b) / 2, 0);
      const len = b - a;
      const sx = ALONG_X[wall] ? len : WALL_T;
      const sz = ALONG_X[wall] ? WALL_T : len;
      addBox(THREE, group, mat, sx, y1 - y0, sz, x, (y0 + y1) / 2, z);
    }
  }
}

function buildFrame(THREE, ctx, group, colliders, meta, f) {
  const p = frameLocal(meta, f);
  const holder = new THREE.Group();
  holder.position.set(p.x, 0, p.z);
  holder.rotation.y = p.rotY;
  const border = ctx.toon(ctx.palette.navy);
  if ((f.kind || 'wall') === 'standee') {
    addBox(THREE, holder, border, f.w + 0.2, 0.06, 0.4, 0, 0.03, 0);
    addBox(THREE, holder, border, f.w + 0.1, f.h + 0.1, 0.04, 0, p.y, -0.03);
    addBox(THREE, holder, border, 0.08, p.y, 0.08, 0, p.y / 2, -0.08);
    const rad = ((f.rot || 0) * Math.PI) / 180;
    const c = Math.abs(Math.cos(rad));
    const s = Math.abs(Math.sin(rad));
    const fw = f.w + 0.2;
    const fd = 0.4;
    colliders.push({ x: f.x, z: f.z, w: fw * c + fd * s, d: fw * s + fd * c });
  } else {
    // thin border between the wall's inner face and the frame plane
    addBox(THREE, holder, border, f.w + 0.1, f.h + 0.1, 0.014, 0, p.y, -FRAME_INSET / 2 + 0.001);
  }
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(f.w, f.h), ctx.toon('#DADADA'));
  plane.name = `frame:${f.id}`;
  plane.position.set(0, p.y, 0);
  holder.add(plane);
  group.add(holder);
}

function signTexture(THREE, ctx, title, message) {
  const canvas = ctx.createCanvas(512, 256);
  const g = canvas.getContext('2d');
  g.fillStyle = ctx.palette.navy;
  g.fillRect(0, 0, 512, 256);
  g.fillStyle = ctx.palette.red;
  g.fillRect(0, 216, 512, 40);
  g.fillStyle = ctx.palette.white;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 44px sans-serif';
  g.fillText(message, 256, 90);
  g.font = '30px sans-serif';
  g.fillText(title, 256, 160);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildPlaceholder(THREE, ctx, meta, message = 'Phòng đang cập nhật') {
  const group = new THREE.Group();
  group.name = `placeholder:${meta.id}`;
  const colliders = [];
  const { w, d } = meta.size;

  addBox(THREE, group, ctx.toon(ctx.palette.floor), w, 0.1, d, 0, -0.05, 0);
  buildWalls(THREE, group, meta, ctx.toon(ctx.palette.wall));
  for (const f of meta.frames || []) buildFrame(THREE, ctx, group, colliders, meta, f);

  // Sign on the first wall that has no door and no wall frame.
  const busy = new Set([
    ...(meta.doors || []).map((dr) => dr.wall),
    ...(meta.frames || []).filter((f) => (f.kind || 'wall') === 'wall').map((f) => f.wall),
  ]);
  const signWall = ['W', 'E', 'N', 'S'].find((wl) => !busy.has(wl)) || 'W';
  const signLen = Math.min(3, (ALONG_X[signWall] ? w : d) - 1);
  const mat = ctx.toon(ctx.palette.white, { map: signTexture(THREE, ctx, meta.name || meta.id, message) });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(signLen, signLen / 2), mat);
  const [sx, sz] = wallPoint(meta, signWall, 0, WALL_T / 2 + 0.02);
  sign.position.set(sx, 1.8, sz);
  sign.rotation.y = FACING_ROT[signWall];
  group.add(sign);

  // A few low traffic cones (below 0.5 m, so no colliders needed).
  const cones = new THREE.InstancedMesh(
    new THREE.ConeGeometry(0.16, 0.45, 8),
    ctx.toon('#F28C28'),
    3,
  );
  const m = new THREE.Matrix4();
  [[-1, -1], [0, -1.5], [1, -1]].forEach(([x, z], i) => {
    m.makeTranslation(x, 0.225, z);
    cones.setMatrixAt(i, m);
  });
  group.add(cones);

  return { group, colliders };
}
