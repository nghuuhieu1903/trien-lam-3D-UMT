// Vỏ kiến trúc ngoại thất thực tế của Trường Đại học Quản lý và Công nghệ TP.HCM (UMT) — Khớp cả 4 góc ảnh:
// - Cốt đường nhựa xung quanh tại Y = -2.4 m; Khối đế Tầng 1 đứng trên bệ bán hầm Y = -2.4..0.0 m.
// - Lối vào chính phía Tây: bậc tam cấp đá granite trắng, 4 bồn cây giật cấp với cây xanh chống cọc 3 chân,
//   biển xanh UMT, góc kính cong xanh biếc không cột chắn giữa góc, mái hiên trắng đua rộng + lan can & vườn treo + 7 cọ.
// - Mặt Nam bán hầm: tường xám đậm + lan can sắt + cửa hầm xe rộng với cột trắng, dải đèn trần & vạch gờ vàng-đen.
// - Đối diện đường dạo bên Đông-Nam: bờ kè đá 4 bậc giật cấp trồng cỏ xanh & hàng cây.
// - Cổng trường phía Tây-Nam: tường đá "UMT | UNIVERSITY OF MANAGEMENT AND TECHNOLOGY...", 4 đèn hắt,
//   cụm cọ quạt, cổng lùa nan sắt đen, nhà bảo vệ mái bằng & hàng 3 cây cao thân thẳng bên phải.
// - Khối tháp 9 tầng (Y = 5..45 m) & tầng mái (45..51.5 m) chữ 3D "UMT" + logo 3 màu.

import { walkable as buildingWalkable } from './building.js';

const GROUND_Y = -2.4;
const PODIUM_H = 10.0; // Khối đế Tầng 1 trần cao gấp đôi (10.0 m)
const TOWER_SHIFT = PODIUM_H - 5.0;

const PODIUM_HOLE = [
  [-32.2, -34.3],
  [32.0, -34.3],
  [32.0, 34.6],
  [-32.2, 34.6],
];

function createCanvas2D(w, h) {
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return { canvas: c, g: c.getContext('2d'), isReal: true };
  }
  const noop = () => {};
  const stubG = new Proxy(
    {
      fillStyle: '#000',
      strokeStyle: '#000',
      font: '10px sans-serif',
      lineWidth: 1,
      textAlign: 'left',
      textBaseline: 'alphabetic',
      createLinearGradient: () => ({ addColorStop: noop }),
      createRadialGradient: () => ({ addColorStop: noop }),
      measureText: (t = '') => ({ width: String(t).length * 8 }),
    },
    {
      get(target, prop) {
        if (prop in target) return target[prop];
        if (typeof prop === 'symbol' || prop === 'then') return undefined;
        return noop;
      },
      set(target, prop, value) {
        target[prop] = value;
        return true;
      },
    },
  );
  return { canvas: { width: w, height: h, style: {}, getContext: () => stubG }, g: stubG, isReal: false };
}

function makeCanvasTex(THREE, w, h, draw, { repeat = null, srgb = true } = {}) {
  const { canvas, g, isReal } = createCanvas2D(w, h);
  if (isReal) draw(g, w, h);
  const tex = new THREE.CanvasTexture(isReal ? canvas : undefined);
  if (srgb && 'SRGBColorSpace' in THREE) tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  return tex;
}

function makeSeededRandom(seed = 2026) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

function roundedSwPerimeter({ minX, maxX, minZ, maxZ, swRadius = 4.5, segs = 16 }) {
  const r = Math.max(0.5, swRadius);
  const cx = minX + r;
  const cz = maxZ - r;
  const pts = [
    [minX, minZ],
    [maxX, minZ],
    [maxX, maxZ],
    [cx, maxZ],
  ];
  for (let i = 1; i < segs; i++) {
    const t = (Math.PI / 2) * (i / segs);
    pts.push([cx - Math.sin(t) * r, cz + Math.cos(t) * r]);
  }
  pts.push([minX, cz]);
  return pts;
}

function mergeBufferGeos(THREE, geos) {
  const valid = geos.filter((g) => g && g.attributes?.position?.count > 0);
  if (!valid.length) return new THREE.BufferGeometry();

  let vCount = 0;
  let iCount = 0;
  for (const g of valid) {
    vCount += g.attributes.position.count;
    iCount += g.index ? g.index.count : g.attributes.position.count;
  }

  const pos = new Float32Array(vCount * 3);
  const norm = new Float32Array(vCount * 3);
  const uv = new Float32Array(vCount * 2);
  const idx = new Uint32Array(iCount);

  let vOff = 0;
  let iOff = 0;
  for (const g of valid) {
    const pAttr = g.attributes.position;
    const nAttr = g.attributes.normal;
    const uAttr = g.attributes.uv;
    const n = pAttr.count;
    pos.set(pAttr.array, vOff * 3);
    if (nAttr) norm.set(nAttr.array, vOff * 3);
    if (uAttr) uv.set(uAttr.array, vOff * 2);
    if (g.index) {
      const gi = g.index.array;
      for (let k = 0; k < gi.length; k++) idx[iOff + k] = gi[k] + vOff;
      iOff += gi.length;
    } else {
      for (let k = 0; k < n; k++) idx[iOff + k] = vOff + k;
      iOff += n;
    }
    vOff += n;
    g.dispose();
  }

  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  return out;
}

function wallBoxGeo(THREE, a, b, h, t, y0 = 0, overlap = 0.04) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const g = new THREE.BoxGeometry(L + overlap, h, t);
  g.rotateY(-Math.atan2(b[1] - a[1], b[0] - a[0]));
  g.translate((a[0] + b[0]) / 2, y0 + h / 2, (a[1] + b[1]) / 2);
  return g;
}

function extrudeRingSlab(THREE, outerPts, holePtsList, thickness, y0, mat, name = 'slab') {
  const shape = new THREE.Shape(outerPts.map(([x, z]) => new THREE.Vector2(x, -z)));
  for (const hole of holePtsList) {
    shape.holes.push(new THREE.Path(hole.map(([x, z]) => new THREE.Vector2(x, -z))));
  }
  const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false, curveSegments: 8 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = y0;
  mesh.name = name;
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}

function createUmtSignGroup(THREE, { scale = 1, matNavy, matRed, matGreen, matBlue, name = 'UMT_Sign' }) {
  const g = new THREE.Group();
  g.name = name;
  g.userData.unityKeepTogether = true;
  const depth = 0.36 * scale;
  const H = 3.8 * scale;
  const W = 2.65 * scale;
  const st = 0.56 * scale;
  const extrude = (shape, mat, mName, xOff) => {
    const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.04 * scale, bevelSize: 0.03 * scale, bevelSegments: 2 });
    const m = new THREE.Mesh(geo, mat);
    m.name = mName;
    m.position.x = xOff;
    m.castShadow = true;
    g.add(m);
    return m;
  };

  const uShape = new THREE.Shape();
  uShape.moveTo(0, H);
  uShape.lineTo(st, H);
  uShape.lineTo(st, st * 1.35);
  uShape.quadraticCurveTo(W * 0.5, st * 0.65, W - st, st * 1.35);
  uShape.lineTo(W - st, H);
  uShape.lineTo(W, H);
  uShape.lineTo(W, H * 0.32);
  uShape.quadraticCurveTo(W, 0, W * 0.5, 0);
  uShape.quadraticCurveTo(0, 0, 0, H * 0.32);
  uShape.closePath();
  extrude(uShape, matNavy, 'Letter_U', -W * 1.78);

  const mW = W * 1.24;
  const mShape = new THREE.Shape();
  mShape.moveTo(0, 0);
  mShape.lineTo(0, H);
  mShape.lineTo(st * 1.05, H);
  mShape.lineTo(mW * 0.5, H * 0.36);
  mShape.lineTo(mW - st * 1.05, H);
  mShape.lineTo(mW, H);
  mShape.lineTo(mW, 0);
  mShape.lineTo(mW - st * 0.9, 0);
  mShape.lineTo(mW - st * 0.9, H * 0.68);
  mShape.lineTo(mW * 0.5, H * 0.08);
  mShape.lineTo(st * 0.9, H * 0.68);
  mShape.lineTo(st * 0.9, 0);
  mShape.closePath();
  extrude(mShape, matNavy, 'Letter_M', -W * 0.58);

  const tShape = new THREE.Shape();
  tShape.moveTo(0, H);
  tShape.lineTo(W, H);
  tShape.lineTo(W, H - st);
  tShape.lineTo(W * 0.5 + st * 0.5, H - st);
  tShape.lineTo(W * 0.5 + st * 0.5, 0);
  tShape.lineTo(W * 0.5 - st * 0.5, 0);
  tShape.lineTo(W * 0.5 - st * 0.5, H - st);
  tShape.lineTo(0, H - st);
  tShape.closePath();
  extrude(tShape, matNavy, 'Letter_T', W * 0.84);

  const logoX = W * 1.98;
  const s = 0.72 * scale;
  const arm = 0.28 * scale;

  const greenL = new THREE.Shape();
  greenL.moveTo(0, H - s);
  greenL.lineTo(s * 0.75, H - s);
  greenL.lineTo(s * 0.75, H - s * 0.15);
  greenL.lineTo(s * 0.45, H - s * 0.15);
  greenL.lineTo(s * 0.45, H - s + arm);
  greenL.lineTo(0, H - s + arm);
  greenL.closePath();
  extrude(greenL, matGreen, 'Logo_Chevron_Green', logoX);

  const blueL = new THREE.Shape();
  blueL.moveTo(s * 0.85, H - s);
  blueL.lineTo(s * 1.65, H - s);
  blueL.lineTo(s * 1.65, H - s + arm);
  blueL.lineTo(s * 1.15, H - s + arm);
  blueL.lineTo(s * 1.15, H - s * 0.08);
  blueL.lineTo(s * 0.85, H - s * 0.08);
  blueL.closePath();
  extrude(blueL, matBlue, 'Logo_Chevron_Blue', logoX);

  const redL = new THREE.Shape();
  redL.moveTo(s * 0.25, H - s * 1.12);
  redL.lineTo(s * 1.05, H - s * 1.12);
  redL.lineTo(s * 1.05, H - s * 1.92);
  redL.lineTo(s * 0.75, H - s * 1.92);
  redL.lineTo(s * 0.75, H - s * 1.42);
  redL.lineTo(s * 0.25, H - s * 1.42);
  redL.closePath();
  extrude(redL, matRed, 'Logo_Chevron_Red', logoX);

  return g;
}

function buildPalmTree(THREE, {
  name,
  x,
  y,
  z,
  height = 5.6,
  crownScale = 1.0,
  leanX = 0.25,
  leanZ = 0.2,
  seed = 1,
  matTrunk,
  matFrondA,
  matFrondB,
}) {
  const rand = makeSeededRandom(seed);
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, y, z);
  g.userData.unityKeepTogether = true;

  const segs = 6;
  const trunkGeos = [];
  for (let i = 0; i < segs; i++) {
    const t0 = i / segs;
    const t1 = (i + 1) / segs;
    const rBot = 0.22 - t0 * 0.07;
    const rTop = 0.22 - t1 * 0.07;
    const segH = height / segs;
    const seg = new THREE.CylinderGeometry(rTop, rBot, segH + 0.06, 7);
    seg.translate(leanX * t0 * t0, (t0 + t1) * 0.5 * height, leanZ * t0 * t0);
    trunkGeos.push(seg);
  }
  const trunkMesh = new THREE.Mesh(mergeBufferGeos(THREE, trunkGeos), matTrunk);
  trunkMesh.name = `${name}_Trunk`;
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  g.add(trunkMesh);

  const frondsA = [];
  const frondsB = [];
  const frondCount = 20;
  for (let k = 0; k < frondCount; k++) {
    const ang = (k / frondCount) * Math.PI * 2 + rand() * 0.22;
    const tier = k % 3;
    const pitch = tier === 0 ? 0.54 + rand() * 0.16 : tier === 1 ? 0.14 + rand() * 0.2 : -0.3 + rand() * 0.22;
    const len = (1.7 + rand() * 0.5) * crownScale;
    const w = (0.32 + rand() * 0.12) * crownScale;

    for (const sOff of [-0.25, 0, 0.25]) {
      const blade = new THREE.BoxGeometry(w, 0.045, len * 0.72);
      blade.translate(0, 0, len * 0.36);
      blade.rotateY(sOff);
      blade.rotateX(-pitch);
      blade.rotateY(ang);
      blade.translate(leanX, height - 0.1, leanZ);
      (k % 2 === 0 ? frondsA : frondsB).push(blade);

      const tip = new THREE.BoxGeometry(w * 0.7, 0.04, len * 0.46);
      tip.translate(0, 0, len * 0.85);
      tip.rotateY(sOff * 1.15);
      tip.rotateX(-pitch + 0.5);
      tip.rotateY(ang);
      tip.translate(leanX, height - 0.1, leanZ);
      (k % 2 === 0 ? frondsB : frondsA).push(tip);
    }
  }

  const fA = new THREE.Mesh(mergeBufferGeos(THREE, frondsA), matFrondA);
  fA.name = `${name}_Fronds_Dark`;
  fA.castShadow = true;
  g.add(fA);

  const fB = new THREE.Mesh(mergeBufferGeos(THREE, frondsB), matFrondB);
  fB.name = `${name}_Fronds_Light`;
  fB.castShadow = true;
  g.add(fB);

  return g;
}

function buildTallShadeTree(THREE, { name, x, y = GROUND_Y, z, height = 14.2, spread = 1.0, seed = 913, matTrunk, matLeafDark, matLeafBright }) {
  const g = new THREE.Group();
  g.name = name;
  g.position.set(x, y, z);
  g.userData.unityKeepTogether = true;

  const trunkGeos = [];
  const lower = new THREE.CylinderGeometry(0.16 * spread, 0.26 * spread, height * 0.56, 8);
  lower.translate(0, height * 0.28, 0);
  trunkGeos.push(lower);

  const branches = [
    [-0.55 * spread, height * 0.70, 0.32 * spread, 0.24, -0.14, height * 0.42],
    [0.65 * spread, height * 0.74, -0.28 * spread, -0.28, 0.12, height * 0.40],
    [0.08 * spread, height * 0.84, 0.42 * spread, -0.06, -0.20, height * 0.36],
  ];
  for (const [bx, by, bz, rz, rx, bl] of branches) {
    const br = new THREE.CylinderGeometry(0.06 * spread, 0.13 * spread, bl, 6);
    br.rotateZ(rz);
    br.rotateX(rx);
    br.translate(bx, by, bz);
    trunkGeos.push(br);
  }
  const trunkMesh = new THREE.Mesh(mergeBufferGeos(THREE, trunkGeos), matTrunk);
  trunkMesh.name = `${name}_Trunk`;
  trunkMesh.castShadow = true;
  g.add(trunkMesh);

  const darkClusters = [];
  const brightClusters = [];
  const rand = makeSeededRandom(seed);
  for (let i = 0; i < 24; i++) {
    const t = i / 24;
    const rad = (0.75 + rand() * 0.8) * spread;
    const px = (rand() - 0.5) * 4.2 * spread;
    const py = height * (0.58 + t * 0.42) + (rand() - 0.5) * 0.9;
    const pz = (rand() - 0.5) * 3.8 * spread;
    const ball = new THREE.IcosahedronGeometry(rad, 0);
    ball.scale(1.25, 0.58, 1.1);
    ball.translate(px, py, pz);
    (i % 2 === 0 ? darkClusters : brightClusters).push(ball);
  }

  const c1 = new THREE.Mesh(mergeBufferGeos(THREE, darkClusters), matLeafDark);
  c1.name = `${name}_Canopy_Dark`;
  c1.castShadow = true;
  g.add(c1);

  const c2 = new THREE.Mesh(mergeBufferGeos(THREE, brightClusters), matLeafBright);
  c2.name = `${name}_Canopy_Bright`;
  c2.castShadow = true;
  g.add(c2);

  return g;
}

// Cây non trồng trong bồn đá có khung 3 cọc gỗ chống giống Ảnh 4
function buildStakedPlanterTree(THREE, { name, x, y, z, height = 5.6, seed = 401, matTrunk, matStake, matLeafDark, matLeafBright }) {
  const g = buildTallShadeTree(THREE, {
    name,
    x,
    y,
    z,
    height,
    spread: 0.72,
    seed,
    matTrunk,
    matLeafDark,
    matLeafBright,
  });

  const stakeGeos = [];
  for (let k = 0; k < 3; k++) {
    const ang = (k / 3) * Math.PI * 2 + 0.35;
    const bx = Math.cos(ang) * 0.92;
    const bz = Math.sin(ang) * 0.92;
    const tx = Math.cos(ang) * 0.14;
    const tz = Math.sin(ang) * 0.14;
    const dx = tx - bx;
    const dy = 2.65;
    const dz = tz - bz;
    const len = Math.hypot(dx, dy, dz);
    const pole = new THREE.CylinderGeometry(0.045, 0.055, len, 6);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(dx, dy, dz).normalize());
    pole.applyQuaternion(q);
    pole.translate((bx + tx) * 0.5, dy * 0.5, (bz + tz) * 0.5);
    stakeGeos.push(pole);
  }
  const ring = new THREE.TorusGeometry(0.18, 0.035, 5, 10);
  ring.rotateX(Math.PI / 2);
  ring.translate(0, 2.55, 0);
  stakeGeos.push(ring);

  const stakes = new THREE.Mesh(mergeBufferGeos(THREE, stakeGeos), matStake);
  stakes.name = `${name}_TripodStakes`;
  stakes.castShadow = true;
  g.add(stakes);

  return g;
}

export function buildUmtCampusExterior(THREE, options = {}) {
  const root = new THREE.Group();
  root.name = 'UMT_Exterior_Architecture';

  const rand = makeSeededRandom(7731);

  const matTowerWhite = new THREE.MeshStandardMaterial({ color: '#eff3f7', roughness: 0.68, metalness: 0.04 });
  const matCoreWall = new THREE.MeshStandardMaterial({ color: '#e8edf2', roughness: 0.75, metalness: 0.03 });
  const matLouverWhite = new THREE.MeshStandardMaterial({ color: '#f6f8fb', roughness: 0.52, metalness: 0.10 });
  const matPodiumCol = new THREE.MeshStandardMaterial({ color: '#ebe2d0', roughness: 0.76, metalness: 0.03 });
  const matDarkFrame = new THREE.MeshStandardMaterial({ color: '#2b333d', roughness: 0.48, metalness: 0.42 });
  const matPlinthCharcoal = new THREE.MeshStandardMaterial({ color: '#464e56', roughness: 0.82, metalness: 0.08 });
  const matSkyGlass = new THREE.MeshStandardMaterial({ color: '#78bfe3', roughness: 0.14, metalness: 0.25, transparent: true, opacity: 0.54 });
  const matPodiumGlass = new THREE.MeshStandardMaterial({ color: '#1b4f7e', roughness: 0.09, metalness: 0.42, transparent: true, opacity: 0.90 });
  const matTowerGlass = new THREE.MeshStandardMaterial({ color: '#5c93ba', roughness: 0.16, metalness: 0.28 });
  const matAsphalt = new THREE.MeshStandardMaterial({ color: '#4e545c', roughness: 0.92, metalness: 0.02 });
  const matSidewalk = new THREE.MeshStandardMaterial({ color: '#d7dce2', roughness: 0.84, metalness: 0.02 });
  const matRoadLine = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.7, metalness: 0.0 });
  const matGrass = new THREE.MeshStandardMaterial({ color: '#5ea33c', roughness: 0.94, metalness: 0.0 });
  const matTerrace = new THREE.MeshStandardMaterial({ color: '#cdd4dc', roughness: 0.84, metalness: 0.04 });
  const matTrunk = new THREE.MeshStandardMaterial({ color: '#6b5344', roughness: 0.92, metalness: 0.0 });
  const matStake = new THREE.MeshStandardMaterial({ color: '#c4ab82', roughness: 0.85, metalness: 0.0 });
  const matVineDark = new THREE.MeshStandardMaterial({ color: '#336b2c', roughness: 0.88, metalness: 0.0 });
  const matVineMid = new THREE.MeshStandardMaterial({ color: '#4e943a', roughness: 0.84, metalness: 0.0 });
  const matVineBright = new THREE.MeshStandardMaterial({ color: '#73b846', roughness: 0.80, metalness: 0.0 });
  const matGarageDark = new THREE.MeshStandardMaterial({ color: '#1d242b', roughness: 0.9, metalness: 0.05 });

  const matNavySign = new THREE.MeshStandardMaterial({ color: '#184b96', roughness: 0.35, metalness: 0.18 });
  const matRed = new THREE.MeshStandardMaterial({ color: '#e31c30', roughness: 0.35, metalness: 0.15 });
  const matGreen = new THREE.MeshStandardMaterial({ color: '#2db56f', roughness: 0.35, metalness: 0.15 });
  const matBlue = new THREE.MeshStandardMaterial({ color: '#0095da', roughness: 0.35, metalness: 0.15 });

  const graniteTex = makeCanvasTex(THREE, 1024, 512, (g, w, h) => {
    g.fillStyle = '#c9cfd4';
    g.fillRect(0, 0, w, h);
    const r = makeSeededRandom(314);
    for (let i = 0; i < 6500; i++) {
      const v = Math.floor(155 + r() * 70);
      g.fillStyle = `rgb(${v},${v + 2},${v + 4})`;
      g.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
    }
    g.strokeStyle = 'rgba(70,80,92,0.36)';
    g.lineWidth = 2;
    for (let x = 128; x < w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 128; y < h; y += 128) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  });
  const matGranite = new THREE.MeshStandardMaterial({ map: graniteTex, roughness: 0.65, metalness: 0.04 });

  const weatheredStoneTex = makeCanvasTex(THREE, 512, 256, (g, w, h) => {
    g.fillStyle = '#a9adb0';
    g.fillRect(0, 0, w, h);
    const r = makeSeededRandom(552);
    for (let i = 0; i < 3200; i++) {
      const v = Math.floor(125 + r() * 70);
      g.fillStyle = `rgba(${v},${v + 1},${v},0.4)`;
      g.fillRect(r() * w, r() * h, 2 + r() * 5, 2 + r() * 4);
    }
    g.strokeStyle = 'rgba(55,60,66,0.32)';
    g.lineWidth = 2;
    for (let x = 64; x < w; x += 64) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
  }, { repeat: [4, 1] });
  const matStoneRetaining = new THREE.MeshStandardMaterial({ map: weatheredStoneTex, roughness: 0.85, metalness: 0.02 });

  const wallPlaqueTex = makeCanvasTex(THREE, 2048, 512, (g, w, h) => {
    g.fillStyle = '#c8ced2';
    g.fillRect(0, 0, w, h);
    const r = makeSeededRandom(991);
    for (let i = 0; i < 4500; i++) {
      const v = Math.floor(175 + r() * 48);
      g.fillStyle = `rgba(${v},${v + 2},${v + 4},0.45)`;
      g.fillRect(r() * w, r() * h, 2, 2);
    }
    g.fillStyle = '#153b7a';
    g.font = '800 58px "Segoe UI", Arial, sans-serif';
    g.fillText('UNIVERSITY OF', 825, 165);
    g.fillText('MANAGEMENT AND TECHNOLOGY,', 825, 240);
    g.fillText('HO CHI MINH CITY', 825, 315);

    g.font = '700 35px "Segoe UI", Arial, sans-serif';
    g.fillStyle = '#1d3257';
    g.fillText('60CL Street, Cat Lai Ward, Thu Duc City, HCMC', 225, 442);
    g.fillText('+84 28 3636 9119', 1185, 442);
    g.fillText('umt.edu.vn', 1640, 442);

    g.fillStyle = '#15509e'; g.beginPath(); g.arc(185, 430, 18, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#e31c30'; g.beginPath(); g.arc(1148, 430, 18, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#0095da'; g.beginPath(); g.arc(1605, 430, 18, 0, Math.PI * 2); g.fill();
  });
  const matWallPlaque = new THREE.MeshStandardMaterial({ map: wallPlaqueTex, roughness: 0.55, metalness: 0.04 });

  const westSignTex = makeCanvasTex(THREE, 1024, 192, (g, w, h) => {
    g.fillStyle = '#2563a6';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#ffffff';
    g.font = '900 44px "Segoe UI", Arial, sans-serif';
    g.fillText('UMT', 46, 86);
    g.font = '700 30px "Segoe UI", Arial, sans-serif';
    g.fillText('TRƯỜNG ĐẠI HỌC QUẢN LÝ VÀ CÔNG NGHỆ', 225, 80);
    g.fillText('THÀNH PHỐ HỒ CHÍ MINH', 225, 128);
  });
  const matWestSign = new THREE.MeshStandardMaterial({ map: westSignTex, roughness: 0.38, metalness: 0.12 });

  const hazardTex = makeCanvasTex(THREE, 512, 64, (g, w, h) => {
    g.fillStyle = '#facc15';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#18181b';
    for (let x = -64; x < w + 64; x += 64) {
      g.beginPath();
      g.moveTo(x, h);
      g.lineTo(x + 32, h);
      g.lineTo(x + 64, 0);
      g.lineTo(x + 32, 0);
      g.closePath();
      g.fill();
    }
  }, { repeat: [6, 1] });
  const matHazardStripe = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.6, metalness: 0.05 });

  // =========================================================================
  // 1. MẶT SÂN ĐƯỜNG NHỰA (Y = -2.4 m), VẠCH KẺ ĐƯỜNG & BỜ KÈ ĐÁ GIẬT CẤP (ẢNH 2 & 4)
  // =========================================================================
  const groundGroup = new THREE.Group();
  groundGroup.name = 'Campus_Ground';

  const groundOuter = [
    [-95, -90],
    [95, -90],
    [95, 105],
    [-95, 105],
  ];
  const plazaSlab = extrudeRingSlab(THREE, groundOuter, [PODIUM_HOLE], 0.18, GROUND_Y - 0.18, matAsphalt, 'Campus_Asphalt_Plaza');
  groundGroup.add(plazaSlab);

  // Vỉa hè & sân gạch lát bao quanh khối đế Tầng 1 ở cốt đường Y = -2.4 m (đặc biệt rộng ở sảnh Tây & góc bo SW)
  const apronPerim = roundedSwPerimeter({ minX: -41.5, maxX: 37.5, minZ: -38.0, maxZ: 40.5, swRadius: 9.2, segs: 16 });
  const podiumApron = extrudeRingSlab(THREE, apronPerim, [PODIUM_HOLE], 0.12, GROUND_Y, matSidewalk, 'Podium_Sidewalk_Apron');
  groundGroup.add(podiumApron);

  // Vạch sơn đôi màu trắng bo cong ngoài lề đường góc Tây-Nam (giống Ảnh 4)
  const lineGeos = [];
  apronPerim.forEach((a, i) => {
    const b = apronPerim[(i + 1) % apronPerim.length];
    if (a[0] > 35 || b[0] > 35 || a[1] < -35 || b[1] < -35) return;
    lineGeos.push(wallBoxGeo(THREE, [a[0] * 1.028, a[1] * 1.028], [b[0] * 1.028, b[1] * 1.028], 0.03, 0.16, GROUND_Y + 0.01));
    lineGeos.push(wallBoxGeo(THREE, [a[0] * 1.042, a[1] * 1.042], [b[0] * 1.042, b[1] * 1.042], 0.03, 0.14, GROUND_Y + 0.01));
  });
  const roadLinesMesh = new THREE.Mesh(mergeBufferGeos(THREE, lineGeos), matRoadLine);
  roadLinesMesh.name = 'Road_Edge_Double_Lines';
  groundGroup.add(roadLinesMesh);

  // Đường dạo vỉa hè & thảm cỏ trước cổng trường (Y = -2.4 m)
  const frontWalkway = new THREE.Mesh(new THREE.BoxGeometry(36.0, 0.12, 5.2), matSidewalk);
  frontWalkway.name = 'Front_Gate_Sidewalk';
  frontWalkway.position.set(-38.0, GROUND_Y + 0.05, 63.0);
  frontWalkway.rotation.y = -0.34;
  frontWalkway.receiveShadow = true;
  groundGroup.add(frontWalkway);

  const frontLawn = new THREE.Mesh(new THREE.BoxGeometry(19.0, 0.14, 2.5), matGrass);
  frontLawn.name = 'Front_Gate_Lawn';
  frontLawn.position.set(-43.0, GROUND_Y + 0.06, 59.5);
  frontLawn.rotation.y = -0.34;
  frontLawn.receiveShadow = true;
  groundGroup.add(frontLawn);

  // Bờ kè đá 4 bậc giật cấp trồng cỏ xanh & cây đối diện lối hầm (Ảnh 2 — phía Đông & Đông-Nam)
  const terraceGroup = new THREE.Group();
  terraceGroup.name = 'Campus_Stepped_Terraces';
  const tierWallGeos = [];
  const tierGrassGeos = [];
  const baseZSouth = 44.5;
  const baseXEast = 40.5;
  for (let tier = 0; tier < 4; tier++) {
    const h = 0.85;
    const stepD = 1.95;
    const yBottom = GROUND_Y + tier * h;
    // Dải kè phía Nam-Đông chạy song song đường xe (từ X = +8 -> +46)
    const wallS = new THREE.BoxGeometry(38.0 + tier * 2.0, h, 0.28);
    wallS.translate(27.0 + tier * 1.0, yBottom + h / 2, baseZSouth + tier * stepD);
    tierWallGeos.push(wallS);

    const grassS = new THREE.BoxGeometry(38.0 + tier * 2.0, 0.14, stepD - 0.1);
    grassS.translate(27.0 + tier * 1.0, yBottom + h - 0.04, baseZSouth + (tier + 0.5) * stepD);
    tierGrassGeos.push(grassS);

    // Dải kè nối vuông góc dọc phía Đông (từ Z = -8 -> +44)
    const wallE = new THREE.BoxGeometry(0.28, h, 52.0);
    wallE.translate(baseXEast + tier * stepD, yBottom + h / 2, 18.0);
    tierWallGeos.push(wallE);

    const grassE = new THREE.BoxGeometry(stepD - 0.1, 0.14, 52.0);
    grassE.translate(baseXEast + (tier + 0.5) * stepD, yBottom + h - 0.04, 18.0);
    tierGrassGeos.push(grassE);
  }
  const tierWallsMesh = new THREE.Mesh(mergeBufferGeos(THREE, tierWallGeos), matStoneRetaining);
  tierWallsMesh.name = 'Stepped_Stone_Retaining_Walls';
  tierWallsMesh.castShadow = true;
  tierWallsMesh.receiveShadow = true;
  terraceGroup.add(tierWallsMesh);

  const tierGrassMesh = new THREE.Mesh(mergeBufferGeos(THREE, tierGrassGeos), matGrass);
  tierGrassMesh.name = 'Stepped_Grass_Strips';
  tierGrassMesh.receiveShadow = true;
  terraceGroup.add(tierGrassMesh);

  // Cây & hàng cọ trên bờ kè giật cấp phía Đông-Nam (Ảnh 2)
  const terraceTopY = GROUND_Y + 4 * 0.85;
  [
    [16.0, 50.8, 6.0, 1.05, 301],
    [23.5, 50.8, 6.2, 1.10, 302],
    [31.0, 50.8, 5.8, 1.05, 303],
    [45.5, 38.0, 6.1, 1.10, 304],
    [45.5, 24.0, 6.4, 1.12, 305],
  ].forEach(([tx, tz, th, tcs, tseed], idx) => {
    terraceGroup.add(buildPalmTree(THREE, {
      name: `Terrace_Slope_Palm_${idx + 1}`,
      x: tx,
      y: terraceTopY,
      z: tz,
      height: th,
      crownScale: tcs,
      leanX: 0.1,
      leanZ: -0.15,
      seed: tseed,
      matTrunk,
      matFrondA: matVineDark,
      matFrondB: matVineMid,
    }));
  });
  [
    [12.0, 51.4, 9.5, 0.85, 311],
    [38.5, 51.4, 10.5, 0.90, 312],
    [46.5, 14.0, 10.2, 0.90, 313],
  ].forEach(([sx, sz, sh, sp, sseed], idx) => {
    terraceGroup.add(buildTallShadeTree(THREE, {
      name: `Terrace_Slope_Tree_${idx + 1}`,
      x: sx,
      y: terraceTopY,
      z: sz,
      height: sh,
      spread: sp,
      seed: sseed,
      matTrunk,
      matLeafDark: matVineDark,
      matLeafBright: matVineMid,
    }));
  });
  groundGroup.add(terraceGroup);
  root.add(groundGroup);

  // =========================================================================
  // 2. TƯỜNG CỔNG ĐÁ "UMT | UNIVERSITY OF MANAGEMENT..." (ẢNH 1 & 3 — CỐT ĐƯỜNG Y = -2.4 M)
  // =========================================================================
  const entranceGroup = new THREE.Group();
  entranceGroup.name = 'Campus_Entrance_Wall';
  entranceGroup.position.set(-42.2, GROUND_Y, 58.2);
  entranceGroup.rotation.y = -0.34;
  entranceGroup.userData.unityKeepTogether = true;

  const wallW = 16.4;
  const wallH = 2.95;
  const wallD = 0.65;
  const graniteBody = new THREE.Mesh(new THREE.BoxGeometry(wallW, wallH, wallD), matGranite);
  graniteBody.name = 'Entrance_Granite_Wall';
  graniteBody.position.set(0, wallH / 2, 0);
  graniteBody.castShadow = true;
  graniteBody.receiveShadow = true;
  entranceGroup.add(graniteBody);

  const wallFrontPlaque = new THREE.Mesh(new THREE.BoxGeometry(wallW - 0.12, wallH - 0.12, 0.04), matWallPlaque);
  wallFrontPlaque.name = 'Entrance_Typography_Plaque';
  wallFrontPlaque.position.set(0, wallH / 2, wallD / 2 + 0.025);
  entranceGroup.add(wallFrontPlaque);

  const wallSign3D = createUmtSignGroup(THREE, {
    scale: 0.245,
    matNavy: matNavySign,
    matRed,
    matGreen,
    matBlue,
    name: 'Entrance_UMT_Logo3D',
  });
  wallSign3D.position.set(-4.65, 1.56, wallD / 2 + 0.06);
  entranceGroup.add(wallSign3D);

  const leftHedge = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.3, 0.9), matVineDark);
  leftHedge.name = 'Entrance_Left_Hedge';
  leftHedge.position.set(-wallW / 2 - 2.1, 1.15, 0.15);
  leftHedge.castShadow = true;
  entranceGroup.add(leftHedge);

  // 4 đèn hắt chân tường dọc thảm cỏ (giống Ảnh 3)
  for (let i = 0; i < 4; i++) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.26), matDarkFrame);
    lamp.name = `Entrance_Uplight_${i + 1}`;
    lamp.position.set(-5.6 + i * 3.7, 0.14, wallD / 2 + 0.55);
    entranceGroup.add(lamp);
  }
  root.add(entranceGroup);

  const gatePalmsGroup = new THREE.Group();
  gatePalmsGroup.name = 'Campus_Gate_Palms';
  [
    [-49.0, 52.8, 6.4, 1.35, -0.3, 0.2, 101],
    [-45.8, 53.8, 7.2, 1.48, -0.15, 0.3, 102],
    [-42.7, 54.9, 6.7, 1.38, 0.1, 0.25, 103],
    [-39.8, 55.9, 5.8, 1.25, 0.22, 0.15, 104],
    [-37.0, 56.9, 5.4, 1.15, 0.28, -0.1, 105],
    [-34.4, 57.8, 5.1, 1.1, 0.32, 0.18, 106],
  ].forEach(([px, pz, h, cs, lx, lz, seed], i) => {
    gatePalmsGroup.add(buildPalmTree(THREE, {
      name: `Gate_Palm_${i + 1}`,
      x: px,
      y: GROUND_Y,
      z: pz,
      height: h,
      crownScale: cs,
      leanX: lx,
      leanZ: lz,
      seed,
      matTrunk,
      matFrondA: matVineDark,
      matFrondB: matVineMid,
    }));
  });
  root.add(gatePalmsGroup);

  // =========================================================================
  // 3. CỔNG TRƯỢT NAN SẮT ĐEN ĐẶC ĐẸP (ẢNH 3)
  // =========================================================================
  const eventGateGroup = new THREE.Group();
  eventGateGroup.name = 'Campus_Event_Gate';
  eventGateGroup.position.set(-30.2, GROUND_Y, 62.4);
  eventGateGroup.rotation.y = -0.34;
  eventGateGroup.userData.unityKeepTogether = true;

  const gateGeos = [];
  const gateW = 9.0;
  const gateH = 2.55;
  gateGeos.push(new THREE.BoxGeometry(gateW, 0.12, 0.16).translate(0, gateH - 0.06, 0));
  gateGeos.push(new THREE.BoxGeometry(gateW, 0.14, 0.16).translate(0, 0.12, 0));
  gateGeos.push(new THREE.BoxGeometry(0.14, gateH, 0.18).translate(-gateW / 2, gateH / 2, 0));
  gateGeos.push(new THREE.BoxGeometry(0.14, gateH, 0.18).translate(gateW / 2, gateH / 2, 0));
  for (let gx = -gateW / 2 + 0.28; gx < gateW / 2 - 0.2; gx += 0.24) {
    gateGeos.push(new THREE.BoxGeometry(0.075, gateH - 0.22, 0.09).translate(gx, gateH / 2, 0));
  }
  const gateMesh = new THREE.Mesh(mergeBufferGeos(THREE, gateGeos), matDarkFrame);
  gateMesh.name = 'Sliding_Steel_Gate';
  gateMesh.castShadow = true;
  eventGateGroup.add(gateMesh);
  root.add(eventGateGroup);

  // =========================================================================
  // 4. NHÀ BẢO VỆ, TƯỜNG CÁNH & HÀNG 3 CÂY ĐẠI LỘ BÊN PHẢI (ẢNH 1 & 3)
  // =========================================================================
  const guardGroup = new THREE.Group();
  guardGroup.name = 'Campus_Guardhouse';
  guardGroup.position.set(-21.6, GROUND_Y, 65.4);
  guardGroup.rotation.y = -0.34;
  guardGroup.userData.unityKeepTogether = true;

  const boothBody = new THREE.Mesh(new THREE.BoxGeometry(4.0, 2.75, 3.3), matDarkFrame);
  boothBody.name = 'Guardhouse_Body';
  boothBody.position.set(0, 1.38, 0);
  boothBody.castShadow = true;
  guardGroup.add(boothBody);

  const boothRoof = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.34, 4.3), matDarkFrame);
  boothRoof.name = 'Guardhouse_Canopy_Roof';
  boothRoof.position.set(-0.2, 2.88, 0.2);
  boothRoof.castShadow = true;
  guardGroup.add(boothRoof);

  const boothWinFront = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.35, 0.08), matPodiumGlass);
  boothWinFront.name = 'Guardhouse_Window_Front';
  boothWinFront.position.set(0, 1.75, 1.66);
  guardGroup.add(boothWinFront);

  const boothWinLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.35, 2.6), matPodiumGlass);
  boothWinLeft.name = 'Guardhouse_Window_Left';
  boothWinLeft.position.set(-2.01, 1.75, 0);
  guardGroup.add(boothWinLeft);

  const wingWall = new THREE.Mesh(new THREE.BoxGeometry(6.8, 2.05, 0.48), matGranite);
  wingWall.name = 'Guardhouse_Wing_Wall';
  wingWall.position.set(5.1, 1.02, -0.3);
  wingWall.castShadow = true;
  guardGroup.add(wingWall);

  const rightHedge = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.95, 1.05), matVineDark);
  rightHedge.name = 'Entrance_Right_Hedge';
  rightHedge.position.set(11.0, 0.98, -0.35);
  rightHedge.castShadow = true;
  guardGroup.add(rightHedge);
  root.add(guardGroup);

  const courtyardTreesGroup = new THREE.Group();
  courtyardTreesGroup.name = 'Campus_Courtyard_Trees';
  [
    [-12.8, 63.2, 15.2, 0.92, 921],
    [-9.2, 59.5, 14.0, 0.85, 922],
    [-5.8, 55.8, 13.0, 0.80, 923],
  ].forEach(([tx, tz, th, sp, sd], idx) => {
    courtyardTreesGroup.add(buildTallShadeTree(THREE, {
      name: `Courtyard_Avenue_Tree_${idx + 1}`,
      x: tx,
      y: GROUND_Y,
      z: tz,
      height: th,
      spread: sp,
      seed: sd,
      matTrunk,
      matLeafDark: matVineDark,
      matLeafBright: matVineMid,
    }));
  });
  root.add(courtyardTreesGroup);

  // =========================================================================
  // 5. KHỐI ĐẾ TẦNG 1 + BỆ BÁN HẦM, CỬA HẦM XE, TAM CẤP SẢNH TÂY & KÍNH CONG XANH (ẢNH 2 & 4)
  // =========================================================================
  const podiumGroup = new THREE.Group();
  podiumGroup.name = 'Podium_Floor1_Facade';

  const podiumPerim = roundedSwPerimeter({
    minX: -32.1,
    maxX: 31.9,
    minZ: -34.2,
    maxZ: 34.5,
    swRadius: 5.6,
    segs: 16,
  });

  // 5A. Bệ bán hầm Y = -2.4 .. 0.0 m (chừa cửa hầm xe rộng ở góc Đông-Nam X = 14..31, Z = 22..34.5)
  const plinthGeos = [];
  podiumPerim.forEach((a, i) => {
    const b = podiumPerim[(i + 1) % podiumPerim.length];
    // Cắt khoảng hở cửa hầm xe ở đoạn Nam gần SE (a[0] >= 12 tại Z ≈ 34.5)
    const isGarageFront = Math.abs(a[1] - 34.5) < 0.2 && Math.abs(b[1] - 34.5) < 0.2;
    if (isGarageFront) {
      // Phần tường bán hầm từ X = -26.5 -> +14.0 (mở thông cửa hầm xe X = +14.0 -> +31.9)
      plinthGeos.push(wallBoxGeo(THREE, [14.0, 34.5], b, 2.22, 0.42, GROUND_Y));
    } else {
      plinthGeos.push(wallBoxGeo(THREE, a, b, 2.22, 0.42, GROUND_Y));
    }
  });
  const plinthWallMesh = new THREE.Mesh(mergeBufferGeos(THREE, plinthGeos), matPlinthCharcoal);
  plinthWallMesh.name = 'Podium_SemiBasement_Plinth';
  plinthWallMesh.castShadow = true;
  plinthWallMesh.receiveShadow = true;
  podiumGroup.add(plinthWallMesh);

  // Lan can sắt dọc phía trên bệ bán hầm mặt Nam & góc bo SW (giống Ảnh 4)
  const railPostGeos = [];
  for (let x = -25.5; x <= 31.2; x += 0.45) {
    railPostGeos.push(new THREE.BoxGeometry(0.04, 1.05, 0.04).translate(x, 0.525, 34.55));
  }
  railPostGeos.push(new THREE.BoxGeometry(57.2, 0.06, 0.06).translate(2.8, 1.06, 34.55));
  const plinthRail = new THREE.Mesh(mergeBufferGeos(THREE, railPostGeos), matDarkFrame);
  plinthRail.name = 'Podium_South_Plinth_Guardrail';
  podiumGroup.add(plinthRail);

  // 5B. Lối vào Tầng Hầm Xe (SE South face, X = 14.2 .. 31.5, Y = -2.4 .. -0.15 m — giống Ảnh 2)
  const garageGroup = new THREE.Group();
  garageGroup.name = 'Basement_Garage_Bay';
  const garageFloor = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.16, 14.5), matSidewalk);
  garageFloor.name = 'Garage_Interior_Floor';
  garageFloor.position.set(22.8, GROUND_Y + 0.08, 27.6);
  garageGroup.add(garageFloor);

  const garageBack = new THREE.Mesh(new THREE.BoxGeometry(17.5, 2.2, 0.35), matGarageDark);
  garageBack.name = 'Garage_Interior_BackWall';
  garageBack.position.set(22.8, GROUND_Y + 1.1, 20.5);
  garageGroup.add(garageBack);

  const garageWestWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.2, 14.0), matGarageDark);
  garageWestWall.name = 'Garage_Interior_WestWall';
  garageWestWall.position.set(14.1, GROUND_Y + 1.1, 27.4);
  garageGroup.add(garageWestWall);

  const garageEastWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, 2.2, 14.0), matGarageDark);
  garageEastWall.name = 'Garage_Interior_EastWall';
  garageEastWall.position.set(31.55, GROUND_Y + 1.1, 27.4);
  garageGroup.add(garageEastWall);

  // Trần hầm & dải đèn huỳnh quang phát sáng bên trong cửa hầm (Ảnh 2)
  const garageCeiling = new THREE.Mesh(new THREE.BoxGeometry(17.5, 0.18, 14.0), matGarageDark);
  garageCeiling.name = 'Garage_Interior_Ceiling';
  garageCeiling.position.set(22.8, -0.22, 27.4);
  garageGroup.add(garageCeiling);

  const matGarageLight = new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#e2f1ff', emissiveIntensity: 0.9, roughness: 0.3 });
  for (const lz of [25.5, 29.5, 32.8]) {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(11.0, 0.08, 0.3), matGarageLight);
    strip.name = `Garage_LightStrip_${lz}`;
    strip.position.set(22.8, -0.34, lz);
    garageGroup.add(strip);
  }

  const garageColGeos = [];
  for (const gx of [14.4, 21.8, 29.8]) {
    garageColGeos.push(new THREE.BoxGeometry(0.85, 2.35, 0.85).translate(gx, GROUND_Y + 1.18, 34.1));
  }
  const garageLintel = new THREE.BoxGeometry(18.0, 0.42, 0.95);
  garageLintel.translate(22.8, -0.18, 34.25);
  garageColGeos.push(garageLintel);
  const garageColsMesh = new THREE.Mesh(mergeBufferGeos(THREE, garageColGeos), matCoreWall);
  garageColsMesh.name = 'Garage_White_Columns';
  garageGroup.add(garageColsMesh);

  // Vạch cảnh báo sọc vàng-đen nổi rõ trên mặt sàn cửa hầm xe (Ảnh 2)
  const hazardCurb = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.08, 0.72), matHazardStripe);
  hazardCurb.name = 'Garage_Hazard_Threshold';
  hazardCurb.position.set(22.8, GROUND_Y + 0.15, 34.85);
  garageGroup.add(hazardCurb);
  podiumGroup.add(garageGroup);

  // 5C. Bậc tam cấp sảnh chính phía Tây & 4 bồn cây đá granite giật cấp + cây chống cọc 3 chân (Ảnh 4)
  const westStepsGeos = [];
  const numSteps = 8;
  for (let s = 0; s < numSteps; s++) {
    const sh = 2.4 / numSteps;
    const stepX = -32.2 - (numSteps - s) * 0.72;
    const stepW = (numSteps - s) * 0.72 + 1.2;
    const sg = new THREE.BoxGeometry(stepW, sh, 12.2);
    sg.translate(-32.1 - stepW * 0.5, GROUND_Y + (s + 0.5) * sh, 10.0);
    westStepsGeos.push(sg);
    void stepX;
  }
  // Bậc hiên sát cửa kính tầng 1
  westStepsGeos.push(new THREE.BoxGeometry(2.6, 2.38, 12.4).translate(-33.4, -1.21, 10.0));
  const westStepsMesh = new THREE.Mesh(mergeBufferGeos(THREE, westStepsGeos), matSidewalk);
  westStepsMesh.name = 'West_Entrance_Granite_Steps';
  westStepsMesh.receiveShadow = true;
  podiumGroup.add(westStepsMesh);

  // Biển xanh UMT nằm ngang trên mái hiên cửa chính phía Tây (Ảnh 4)
  const westSignBoard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.92, 10.8), matWestSign);
  westSignBoard.name = 'West_Entrance_Blue_Sign';
  westSignBoard.position.set(-32.45, 2.92, 10.0);
  podiumGroup.add(westSignBoard);

  // 4 bồn hoa đá granite giật cấp phía Tây & góc bo Tây-Nam (Ảnh 4)
  const planterSpecs = [
    { name: 'Granite_Planter_NW', x: -35.8, z: 2.0, w: 3.6, d: 3.4, topY: -0.4, treeH: 5.5, seed: 411 },
    { name: 'Granite_Planter_SW1', x: -35.4, z: 18.2, w: 3.8, d: 3.4, topY: -0.25, treeH: 5.8, seed: 412 },
    { name: 'Granite_Planter_SW2', x: -34.8, z: 23.6, w: 4.0, d: 3.6, topY: 0.15, treeH: 6.2, seed: 413 },
    { name: 'Granite_Planter_SWCorner', x: -33.0, z: 29.2, w: 4.4, d: 4.2, topY: 0.55, treeH: 6.8, seed: 414 },
  ];
  planterSpecs.forEach((p) => {
    const ph = p.topY - GROUND_Y;
    const box = new THREE.Mesh(new THREE.BoxGeometry(p.w, ph, p.d), matGranite);
    box.name = p.name;
    box.position.set(p.x, GROUND_Y + ph * 0.5, p.z);
    box.castShadow = true;
    box.receiveShadow = true;
    podiumGroup.add(box);

    const lowStep = new THREE.Mesh(new THREE.BoxGeometry(p.w + 1.1, ph * 0.45, p.d + 0.8), matGranite);
    lowStep.name = `${p.name}_LowerTier`;
    lowStep.position.set(p.x - 0.55, GROUND_Y + ph * 0.225, p.z + 0.35);
    lowStep.receiveShadow = true;
    podiumGroup.add(lowStep);

    const shrub = new THREE.Mesh(new THREE.IcosahedronGeometry(0.9, 1), matVineBright);
    shrub.scale.set(1.5, 0.55, 1.4);
    shrub.name = `${p.name}_Grass`;
    shrub.position.set(p.x, p.topY + 0.22, p.z);
    podiumGroup.add(shrub);

    podiumGroup.add(buildStakedPlanterTree(THREE, {
      name: `Staked_${p.name}_Tree`,
      x: p.x,
      y: p.topY,
      z: p.z,
      height: p.treeH,
      seed: p.seed,
      matTrunk,
      matStake,
      matLeafDark: matVineDark,
      matLeafBright: matVineMid,
    }));
  });

  // 5D. Mặt vách kính xanh biếc Tầng 1 thông tầng (Y = 0.0..9.82 m) + mullions lưới kính mịn (KHÔNG cột chặn góc bo!)
  const podSillGeos = [];
  const podGlassGeos = [];
  const podMullionGeos = [];
  podiumPerim.forEach((a, i) => {
    const b = podiumPerim[(i + 1) % podiumPerim.length];
    const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
    podSillGeos.push(wallBoxGeo(THREE, a, b, 0.16, 0.20, 0));
    podGlassGeos.push(wallBoxGeo(THREE, a, b, PODIUM_H - 0.34, 0.08, 0.16));
    // Thanh đố ngang chia lưới kính khối đế thông tầng
    for (const my of [1.65, 3.25, 4.90, 6.55, 8.20]) {
      podMullionGeos.push(wallBoxGeo(THREE, a, b, 0.06, 0.13, my));
    }

    const divCount = Math.max(1, Math.round(segLen / 1.85));
    for (let d = 0; d <= divCount; d++) {
      const f = d / divCount;
      const mx = a[0] + (b[0] - a[0]) * f;
      const mz = a[1] + (b[1] - a[1]) * f;
      const mul = new THREE.BoxGeometry(0.085, PODIUM_H - 0.28, 0.12);
      mul.translate(mx, PODIUM_H * 0.5 - 0.04, mz);
      podMullionGeos.push(mul);
    }
  });

  const podFrameMesh = new THREE.Mesh(mergeBufferGeos(THREE, [...podSillGeos, ...podMullionGeos]), matDarkFrame);
  podFrameMesh.name = 'Podium_Curtain_Mullions';
  podFrameMesh.castShadow = true;
  podiumGroup.add(podFrameMesh);

  const podGlassMesh = new THREE.Mesh(mergeBufferGeos(THREE, podGlassGeos), matPodiumGlass);
  podGlassMesh.name = 'Podium_Curtain_Glass';
  podiumGroup.add(podGlassMesh);

  // Hệ cột vuông lớn màu kem dọc mặt tiền (chỉ đặt ngoài góc cong SW, giữ góc kính cong trơn mượt)
  const podColCoords = [
    [-31.9, -27.5], [-31.9, -17.5], [-31.9, -7.5], [-31.9, 2.5], [-31.9, 17.5], [-31.9, 27.6],
    [-25.4, 34.3], [-15.5, 34.3], [-5.5, 34.3], [4.5, 34.3], [14.5, 34.3], [24.5, 34.3],
    [31.7, 25.0], [31.7, 13.0], [31.7, 0.0], [31.7, -13.0], [31.7, -26.0],
  ];
  podColCoords.forEach(([cx, cz], idx) => {
    const colH = PODIUM_H - 0.14;
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.88, colH, 0.88), matPodiumCol);
    col.name = `Podium_Column_${idx + 1}`;
    col.position.set(cx, colH * 0.5, cz);
    col.castShadow = true;
    col.receiveShadow = true;
    podiumGroup.add(col);
  });

  // 5E. Mái hiên trắng đua rộng trên đỉnh Tầng 1 (Y = 9.78 .. 10.34 m)
  const towerInnerHole = buildingWalkable().map(([x, z]) => [x, z]);
  const overhangOuter = roundedSwPerimeter({
    minX: -33.25,
    maxX: 33.0,
    minZ: -35.2,
    maxZ: 35.65,
    swRadius: 6.75,
    segs: 16,
  });
  const terraceSlab = extrudeRingSlab(
    THREE,
    overhangOuter,
    [towerInnerHole],
    0.56,
    PODIUM_H - 0.22,
    matTowerWhite,
    'Podium_Terrace_Overhang_Fascia',
  );
  podiumGroup.add(terraceSlab);

  // Mặt sàn sân thượng màu xám sáng trên đỉnh mái hiên
  const terraceDeck = extrudeRingSlab(
    THREE,
    overhangOuter,
    [towerInnerHole],
    0.06,
    PODIUM_H + 0.34,
    matTerrace,
    'Podium_Terrace_Deck',
  );
  podiumGroup.add(terraceDeck);
  root.add(podiumGroup);

  // =========================================================================
  // 6. LAN CAN SẮT SÂN THƯỢNG + VƯỜN TREO XANH RỦ NHẸ TRÊN VIỀN + 7 CỌ (Y = 5.34 m)
  // =========================================================================
  const gardenGroup = new THREE.Group();
  gardenGroup.name = 'Podium_Hanging_Garden';

  // Lan can sắt mảnh dọc mép ngoài mái hiên Tầng 2 (giống Ảnh 4)
  const roofRailGeos = [];
  overhangOuter.forEach((a, i) => {
    const b = overhangOuter[(i + 1) % overhangOuter.length];
    const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
    roofRailGeos.push(wallBoxGeo(THREE, a, b, 0.06, 0.07, 6.18 + TOWER_SHIFT));
    const posts = Math.max(1, Math.floor(segLen / 0.85));
    for (let k = 0; k <= posts; k++) {
      const f = k / posts;
      roofRailGeos.push(new THREE.BoxGeometry(0.04, 0.84, 0.04).translate(a[0] + (b[0] - a[0]) * f, 5.76 + TOWER_SHIFT, a[1] + (b[1] - a[1]) * f));
    }
  });
  const roofRailMesh = new THREE.Mesh(mergeBufferGeos(THREE, roofRailGeos), matDarkFrame);
  roofRailMesh.name = 'Podium_Terrace_Railing';
  gardenGroup.add(roofRailMesh);

  // Bồn hoa & lá xanh rủ nhẹ phía sau mép trắng (không che mất dải mái hiên trắng bên dưới!)
  const vinePerim = roundedSwPerimeter({
    minX: -32.45,
    maxX: 32.15,
    minZ: -34.4,
    maxZ: 34.85,
    swRadius: 5.95,
    segs: 14,
  });
  const vineBuckets = [[], [], []];
  const vineMats = [matVineDark, matVineMid, matVineBright];
  vinePerim.forEach((a, i) => {
    const b = vinePerim[(i + 1) % vinePerim.length];
    const segLen = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const steps = Math.max(2, Math.round(segLen / 0.72));
    for (let s = 0; s < steps; s++) {
      const f = (s + 0.5) / steps;
      const vx = a[0] + (b[0] - a[0]) * f;
      const vz = a[1] + (b[1] - a[1]) * f;
      const bucket = s % 3;
      const topBush = new THREE.IcosahedronGeometry(0.40 + rand() * 0.25, 0);
      topBush.scale(1.2, 0.78, 1.2);
      topBush.translate(vx, 5.75 + TOWER_SHIFT + rand() * 0.28, vz);
      vineBuckets[bucket].push(topBush);

      const dropLen = 0.65 + rand() * 0.55;
      const hangDrop = new THREE.ConeGeometry(0.22 + rand() * 0.14, dropLen, 5);
      hangDrop.rotateX(Math.PI);
      hangDrop.translate(vx * 1.008, 5.42 + TOWER_SHIFT - dropLen * 0.35, vz * 1.008);
      vineBuckets[(bucket + 1) % 3].push(hangDrop);
    }
  });
  ['Dark', 'Mid', 'Bright'].forEach((tone, idx) => {
    const m = new THREE.Mesh(mergeBufferGeos(THREE, vineBuckets[idx]), vineMats[idx]);
    m.name = `Hanging_Foliage_${tone}`;
    m.castShadow = true;
    gardenGroup.add(m);
  });

  // 7 cây cọ trên sân hiên Tầng 2 (nằm giữa ban công tầng 1 và vách tháp 9 tầng)
  [
    [-28.8, -4.0, 5.6, 1.12, -0.15, 0.1, 201],
    [-28.8, 7.5, 6.0, 1.16, -0.18, 0.14, 202],
    [-28.6, 18.5, 6.2, 1.18, -0.2, 0.2, 203],
    [-26.5, 29.8, 6.1, 1.18, -0.15, 0.22, 204],
    [-14.5, 31.5, 5.9, 1.15, 0.1, 0.18, 205],
    [-2.0, 31.5, 5.8, 1.12, 0.15, 0.15, 206],
    [10.5, 31.5, 5.6, 1.10, 0.12, 0.2, 207],
  ].forEach(([px, pz, h, cs, lx, lz, seed], idx) => {
    gardenGroup.add(buildPalmTree(THREE, {
      name: `Terrace_Palm_${idx + 1}`,
      x: px,
      y: 5.38 + TOWER_SHIFT,
      z: pz,
      height: h,
      crownScale: cs,
      leanX: lx,
      leanZ: lz,
      seed,
      matTrunk,
      matFrondA: matVineDark,
      matFrondB: matVineMid,
    }));
  });
  root.add(gardenGroup);

  // =========================================================================
  // 7. LÕI THANG TÂY-BẮC & LÕI KỸ THUẬT ĐÔNG-NAM (MỞ RỘNG KHÍT TỶ LỆ THÁP TRÊN KHỐI ĐẾ)
  // =========================================================================
  const stairCoreGroup = new THREE.Group();
  stairCoreGroup.name = 'Tower_StairCore_NW';
  const nwCorePts = [
    [-28.8, -21.0],
    [-24.2, -25.8],
    [-22.4, -24.2],
    [-22.4, -2.5],
    [-28.4, -2.5],
    [-28.8, -4.8],
  ];
  stairCoreGroup.add(extrudeRingSlab(THREE, nwCorePts, [], 42.2, PODIUM_H, matCoreWall, 'NW_Core_Body'));

  // Đường gân sọc đứng kiến trúc trên mặt lõi thang bên trái (giống Ảnh 4)
  const coreRibGeos = [];
  for (let z = -22.0; z <= -3.5; z += 1.35) {
    coreRibGeos.push(new THREE.BoxGeometry(0.10, 41.8, 0.12).translate(-28.84, 26.0 + TOWER_SHIFT, z));
  }
  const coreRibsMesh = new THREE.Mesh(mergeBufferGeos(THREE, coreRibGeos), matTowerWhite);
  coreRibsMesh.name = 'NW_Core_Vertical_Fluting';
  stairCoreGroup.add(coreRibsMesh);

  const stairGlassGeos = [];
  for (let fl = 0; fl < 8; fl++) {
    const win = new THREE.BoxGeometry(0.16, 3.2, 1.85);
    win.translate(-28.86, PODIUM_H + fl * 5.0 + 2.4, -12.5);
    stairGlassGeos.push(win);
  }
  const stairGlass = new THREE.Mesh(mergeBufferGeos(THREE, stairGlassGeos), matTowerGlass);
  stairGlass.name = 'NW_Core_WindowSlots';
  stairCoreGroup.add(stairGlass);

  const nwTopGlass = new THREE.Mesh(new THREE.BoxGeometry(5.8, 1.1, 0.12), matSkyGlass);
  nwTopGlass.name = 'NW_Core_Roof_Rail';
  nwTopGlass.position.set(-25.6, 47.7 + TOWER_SHIFT, -2.7);
  stairCoreGroup.add(nwTopGlass);
  root.add(stairCoreGroup);

  const seCoreGroup = new THREE.Group();
  seCoreGroup.name = 'Tower_ServiceCore_SE';
  const seCorePts = [
    [19.2, -26.4],
    [27.2, -26.4],
    [27.2, 28.0],
    [19.2, 28.0],
  ];
  seCoreGroup.add(extrudeRingSlab(THREE, seCorePts, [], 42.4, PODIUM_H, matCoreWall, 'SE_Core_Body'));
  root.add(seCoreGroup);

  // =========================================================================
  // 8. KHỐI THÁP TẦNG 2 -> TẦNG 9 (MỞ RỘNG RA X ≈ -25.2..+26.6, Z ≈ -26.0..+27.6)
  // =========================================================================
  const towerInnerPts = buildingWalkable().map(([x, z]) => [x, z]);
  const towerOuterPerim = roundedSwPerimeter({
    minX: -25.2,
    maxX: 26.6,
    minZ: -26.0,
    maxZ: 27.6,
    swRadius: 5.2,
    segs: 16,
  });

  const floorPatterns = [
    { w1: 'open',   w2: 'louver', s1: 'louver', s2: 'open',   s3: 'window' },
    { w1: 'louver', w2: 'louver', s1: 'open',   s2: 'louver', s3: 'louver' },
    { w1: 'louver', w2: 'open',   s1: 'louver', s2: 'louver', s3: 'window' },
    { w1: 'open',   w2: 'louver', s1: 'louver', s2: 'open',   s3: 'louver' },
    { w1: 'louver', w2: 'louver', s1: 'open',   s2: 'louver', s3: 'window' },
    { w1: 'louver', w2: 'open',   s1: 'louver', s2: 'louver', s3: 'louver' },
    { w1: 'open',   w2: 'louver', s1: 'louver', s2: 'open',   s3: 'window' },
    { w1: 'louver', w2: 'open',   s1: 'open',   s2: 'louver', s3: 'window' },
  ];

  const louverSpacing = 0.56;
  const addLouverFinAlongSegment = (geos, a, b, y0, h, outShift = 0) => {
    const dx = b[0] - a[0];
    const dz = b[1] - a[1];
    const L = Math.hypot(dx, dz);
    if (L < 0.25) return;
    const yaw = -Math.atan2(dz, dx);
    const nx = -dz / L;
    const nz = dx / L;
    const count = Math.max(1, Math.floor(L / louverSpacing));
    for (let k = 0; k <= count; k++) {
      const f = count === 0 ? 0.5 : k / count;
      const fx = a[0] + dx * f + nx * outShift;
      const fz = a[1] + dz * f + nz * outShift;
      const fin = new THREE.BoxGeometry(0.085, h, 0.34);
      fin.rotateY(yaw);
      fin.translate(fx, y0 + h / 2, fz);
      geos.push(fin);
    }
  };

  for (let i = 0; i < 8; i++) {
    const flNum = i + 2;
    const yBase = PODIUM_H + i * 5.0;
    const pat = floorPatterns[i];
    const flGroup = new THREE.Group();
    flGroup.name = `Tower_Facade_F${flNum}`;

    const bandGeos = [];
    const balGlassGeos = [];
    const backWallGeos = [];
    const louverGeos = [];

    towerOuterPerim.forEach((a, sIdx) => {
      const b = towerOuterPerim[(sIdx + 1) % towerOuterPerim.length];
      bandGeos.push(wallBoxGeo(THREE, a, b, 0.50, 0.36, yBase));
      bandGeos.push(wallBoxGeo(THREE, a, b, 0.30, 0.34, yBase + 4.70));
    });

    const deckSlab = extrudeRingSlab(
      THREE,
      towerOuterPerim,
      [towerInnerPts],
      0.22,
      yBase,
      matTowerWhite,
      `F${flNum}_Balcony_Deck`,
    );
    flGroup.add(deckSlab);

    // Góc bo Tây-Nam R = 5.2 m
    const swCurvePts = [];
    const swSegs = 16;
    const rSw = 5.2;
    const cxSw = -25.2 + rSw;
    const czSw = 27.6 - rSw;
    for (let s = 0; s <= swSegs; s++) {
      const ang = (Math.PI / 2) * (s / swSegs);
      swCurvePts.push([cxSw - Math.cos(ang) * rSw, czSw + Math.sin(ang) * rSw]);
    }
    for (let s = 0; s < swSegs; s++) {
      const a = swCurvePts[s];
      const b = swCurvePts[s + 1];
      addLouverFinAlongSegment(louverGeos, a, b, yBase + 0.50, 4.20, 0.14);
      balGlassGeos.push(wallBoxGeo(THREE, a, b, 1.35, 0.08, yBase + 0.50));
    }

    // Mặt Tây (từ Z = -2.5 -> +22.4)
    const westBays = [
      { key: pat.w1, a: [-25.2, -2.5], b: [-25.2, 10.0] },
      { key: pat.w2, a: [-25.2, 10.0], b: [-25.2, 22.4] },
    ];
    for (const bay of westBays) {
      balGlassGeos.push(wallBoxGeo(THREE, bay.a, bay.b, 1.32, 0.08, yBase + 0.50));
      if (bay.key === 'louver') {
        addLouverFinAlongSegment(louverGeos, bay.a, bay.b, yBase + 0.50, 4.20, 0.12);
      } else {
        backWallGeos.push(wallBoxGeo(THREE, [bay.a[0] + 1.2, bay.a[1]], [bay.b[0] + 1.2, bay.b[1]], 3.6, 0.12, yBase + 1.1));
        bandGeos.push(wallBoxGeo(THREE, [bay.a[0] + 1.15, bay.a[1]], [bay.b[0] + 1.15, bay.b[1]], 0.65, 0.18, yBase + 0.50));
      }
    }

    // Mặt Nam (từ X = -20.0 -> +19.2)
    const southBays = [
      { key: pat.s1, a: [-20.0, 27.6], b: [-7.0, 27.6] },
      { key: pat.s2, a: [-7.0, 27.6], b: [6.5, 27.6] },
      { key: pat.s3, a: [6.5, 27.6], b: [19.2, 27.6] },
    ];
    for (const bay of southBays) {
      if (bay.key === 'louver') {
        balGlassGeos.push(wallBoxGeo(THREE, bay.a, bay.b, 1.32, 0.08, yBase + 0.50));
        addLouverFinAlongSegment(louverGeos, bay.a, bay.b, yBase + 0.50, 4.20, 0.12);
      } else if (bay.key === 'open') {
        balGlassGeos.push(wallBoxGeo(THREE, bay.a, bay.b, 1.32, 0.08, yBase + 0.50));
        backWallGeos.push(wallBoxGeo(THREE, [bay.a[0], bay.a[1] - 1.2], [bay.b[0], bay.b[1] - 1.2], 3.6, 0.12, yBase + 1.1));
        bandGeos.push(wallBoxGeo(THREE, [bay.a[0], bay.a[1] - 1.15], [bay.b[0], bay.b[1] - 1.15], 0.65, 0.18, yBase + 0.50));
      } else {
        bandGeos.push(wallBoxGeo(THREE, bay.a, bay.b, 1.35, 0.24, yBase + 0.50));
        backWallGeos.push(wallBoxGeo(THREE, bay.a, bay.b, 2.85, 0.12, yBase + 1.85));
      }
    }

    if (flNum >= 4 && flNum <= 8) {
      flGroup.add(extrudeRingSlab(THREE, towerInnerPts, [], 0.24, yBase + 0.02, matTowerWhite, `F${flNum}_Core_Floor`));
      const midCurtain = [
        [[-15.2, -19.2], [17.5, -19.2]],
        [[17.5, -19.2], [17.5, 19.2]],
        [[17.5, 19.2], [-12.6, 19.2]],
        [[-12.6, 19.2], [-15.2, 16.5]],
        [[-15.2, 16.5], [-15.2, -19.2]],
      ];
      midCurtain.forEach(([ca, cb]) => {
        backWallGeos.push(wallBoxGeo(THREE, ca, cb, 4.7, 0.2, yBase + 0.2));
      });
    }

    if (flNum === 9) {
      towerOuterPerim.forEach((a, sIdx) => {
        const b = towerOuterPerim[(sIdx + 1) % towerOuterPerim.length];
        bandGeos.push(wallBoxGeo(THREE, a, b, 0.55, 0.65, yBase + 4.75));
      });
    }

    if (bandGeos.length) {
      const bandMesh = new THREE.Mesh(mergeBufferGeos(THREE, bandGeos), matTowerWhite);
      bandMesh.name = `F${flNum}_White_Slabs`;
      bandMesh.castShadow = true;
      bandMesh.receiveShadow = true;
      flGroup.add(bandMesh);
    }
    if (louverGeos.length) {
      const louverMesh = new THREE.Mesh(mergeBufferGeos(THREE, louverGeos), matLouverWhite);
      louverMesh.name = `F${flNum}_Louvers`;
      louverMesh.castShadow = true;
      louverMesh.userData.unityKeepTogether = true;
      flGroup.add(louverMesh);
    }
    if (balGlassGeos.length) {
      const glassMesh = new THREE.Mesh(mergeBufferGeos(THREE, balGlassGeos), matSkyGlass);
      glassMesh.name = `F${flNum}_Balcony_Glass`;
      flGroup.add(glassMesh);
    }
    if (backWallGeos.length) {
      const backMesh = new THREE.Mesh(mergeBufferGeos(THREE, backWallGeos), matTowerGlass);
      backMesh.name = `F${flNum}_Inner_CurtainWall`;
      flGroup.add(backMesh);
    }

    root.add(flGroup);
  }

  // =========================================================================
  // 9. TẦNG MÁI & BỘ CHỮ NỔI "UMT" ĐỈNH TÒA NHÀ (Y = 45.0..51.5 m)
  // =========================================================================
  const crownGroup = new THREE.Group();
  crownGroup.name = 'Rooftop_UMT_Crown';

  const crownPerim = roundedSwPerimeter({
    minX: -23.0,
    maxX: 25.0,
    minZ: -24.0,
    maxZ: 25.5,
    swRadius: 3.8,
    segs: 12,
  });
  crownGroup.add(extrudeRingSlab(THREE, crownPerim, [], 6.4, PODIUM_H + 40.0, matTowerWhite, 'Rooftop_Penthouse_Body'));

  const ribGeos = [];
  for (let z = -22.5; z <= 21.0; z += 1.45) {
    ribGeos.push(new THREE.BoxGeometry(0.14, 6.2, 0.18).translate(-23.08, 48.2 + TOWER_SHIFT, z));
  }
  for (let x = -18.5; x <= 23.5; x += 1.55) {
    ribGeos.push(new THREE.BoxGeometry(0.18, 6.2, 0.14).translate(x, 48.2 + TOWER_SHIFT, 25.58));
  }
  const ribsMesh = new THREE.Mesh(mergeBufferGeos(THREE, ribGeos), matCoreWall);
  ribsMesh.name = 'Rooftop_Vertical_Ribs';
  crownGroup.add(ribsMesh);

  const roofSign = createUmtSignGroup(THREE, {
    scale: 1.15,
    matNavy: matNavySign,
    matRed,
    matGreen,
    matBlue,
    name: 'UMT_Rooftop_Sign',
  });
  roofSign.rotation.y = -Math.PI / 2;
  roofSign.position.set(-23.15, 46.2 + TOWER_SHIFT, 11.2);
  crownGroup.add(roofSign);

  root.add(crownGroup);

  return { group: root };
}
