'use client';

/*
 * MÔ HÌNH 3D HOẠT HÌNH TẦNG TRỆT UMT
 * - Dựng theo sơ đồ mặt bằng: toạ độ tường/khối nhà lấy từ index.html cũ (đơn vị px của sơ đồ, 1m ≈ 23px).
 * - Đi lại bằng WASD / phím mũi tên (Shift để chạy), kéo chuột để xoay camera, cuộn để zoom,
 *   click xuống sàn để đi tới chỗ đó. Điện thoại: cần điều khiển ảo góc dưới trái.
 * - Mỗi điểm tham quan là một vòng tròn trắng phát sáng. Bấm vào (hoặc đứng gần rồi nhấn E)
 *   → bảng ảnh thật của khu đó + nút "Xem ảnh 360°".
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { TOUR_DATA, getNode, getPhotos } from '@/data/tourData';
import { tokenHex, MAP_BACKDROP } from '@/lib/tokens';
import { Map as MapIcon, Menu, X, Eye, ChevronLeft, ChevronRight } from 'lucide-react';

/* ---------------- Toạ độ sơ đồ ---------------- */
const PX = 23; // 23px trên sơ đồ = 1m
const P = (x, y) => [(x - 850) / PX, (y - 810) / PX];
const toPlan = (wx, wz) => [wx * PX + 850, wz * PX + 810];
// px của sơ đồ (index.html) → % trên ảnh so-do.jpg
const planToPct = (X, Y) => ({ x: (X * 1.206 - 2) / 19.32, y: (Y * 1.206 - 4) / 19.19 });

// Màu chính của cảnh 3D – đọc từ design token (design/tokens.json) lúc khởi tạo, giá trị dưới là dự phòng
const COLORS = {
  navy: '#1E376C',
  red: '#ED1B30',
  cyan: '#53C8E9',
  floor: '#f1ebe1',
  wall: '#f7f3ec',
  wood: '#d9a35e',
  grass: '#9fd36b',
};
const loadSceneColors = () => {
  Object.assign(COLORS, {
    navy: tokenHex('brand', COLORS.navy),
    red: tokenHex('primary', COLORS.red),
    cyan: tokenHex('accent', COLORS.cyan),
    floor: tokenHex('scene-floor', COLORS.floor),
    wall: tokenHex('scene-wall', COLORS.wall),
    wood: tokenHex('scene-wood', COLORS.wood),
    grass: tokenHex('scene-grass', COLORS.grass),
  });
};

// Tường bao (theo chiều kim đồng hồ) và các cạnh là vách kính
const OUTER = [[605,42],[1565,42],[1565,1275],[1475,1275],[1475,1385],[1320,1530],[1240,1585],[215,1585],[160,1560],[130,1500],[130,1130],[130,830],[130,655],[385,655],[385,260],[405,200],[555,55]];
const WINDOWS = new Set([0, 1, 4, 5, 10, 15, 16]);
// Khối Đông Bắc (ONE UMT Hub), khối giữa (Thư viện), khối Đông Nam (Book Store)
const BLOCK_NE = [[745,700],[860,595],[980,485],[1105,355],[1160,238],[1230,160],[1300,132],[1365,148],[1395,200],[1402,262],[1445,282],[1465,345],[1455,430],[1420,520],[1370,610],[1320,680],[1250,725],[1190,742],[1060,742],[940,742],[820,742],[760,732]];
const BLOCK_LIB = [[500,928],[545,880],[600,857],[700,855],[840,855],[980,855],[1070,857],[1108,880],[1120,918],[1100,958],[1000,1046],[900,1134],[797,1225],[700,1128],[600,1028]];
const BLOCK_SE = [[1003,1200],[1040,1150],[1100,1090],[1190,1010],[1245,975],[1300,955],[1370,950],[1430,975],[1462,1030],[1465,1110],[1465,1215],[1465,1325],[1395,1325],[1385,1380],[1355,1435],[1300,1462],[1250,1455],[1210,1410],[1180,1432],[1130,1465],[1060,1490],[990,1490],[935,1460],[905,1405],[900,1360],[915,1310],[950,1258]];
const COLUMNS = [[145,672],[145,978],[145,1288],[230,1565],[535,1565],[930,1565],[930,58],[1328,58],[535,360],[930,1290]];

let hintShown = false; // bảng hướng dẫn điều khiển chỉ hiện ở lần vào đầu tiên
const SPAWN = { plan: [300, 1380], rot: (3 * Math.PI) / 4, camYaw: -Math.PI / 4 }; // khoảng trống trước khán đài, nhìn về Đông Bắc // đứng ở lối vào, nhìn vào trong

/* ---------------- Tiện ích hình học ---------------- */
const smoothLoop = (pts, n) =>
  new THREE.CatmullRomCurve3(pts.map(([x, y]) => { const [wx, wz] = P(x, y); return new THREE.Vector3(wx, 0, wz); }), true, 'centripetal')
    .getSpacedPoints(n).slice(0, n).map((v) => [v.x, v.z]);

const pointInPoly = (x, z, poly) => {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i], [xj, zj] = poly[j];
    if (zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
};

const lerpAngle = (a, b, t) => {
  let d = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (d < -Math.PI) d += Math.PI * 2;
  return a + d * t;
};

/* ---------------- Vật liệu hoạt hình ---------------- */
let toonGradient = null;
const getToonGradient = () => {
  if (toonGradient) return toonGradient;
  const data = new Uint8Array([90, 170, 255]);
  toonGradient = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
  toonGradient.minFilter = toonGradient.magFilter = THREE.NearestFilter;
  toonGradient.needsUpdate = true;
  return toonGradient;
};
const matCache = new Map();
const toon = (color, extra = {}) => {
  const key = color + JSON.stringify(extra, (k, v) => (v && v.isTexture ? v.uuid : v));
  if (matCache.has(key)) return matCache.get(key);
  const m = new THREE.MeshToonMaterial({ color, gradientMap: getToonGradient(), ...extra });
  matCache.set(key, m);
  return m;
};

/** Chữ nổi (sprite luôn quay về camera) */
const makeLabel = (text, { bg = '#ffffff', fg = COLORS.navy, size = 1, border = null } = {}) => {
  const fontPx = 64;
  const c = document.createElement('canvas');
  const ctx = c.getContext('2d');
  ctx.font = `800 ${fontPx}px "Segoe UI", Arial, sans-serif`;
  const w = Math.ceil(ctx.measureText(text).width) + 72;
  const h = fontPx + 44;
  c.width = w; c.height = h;
  ctx.font = `800 ${fontPx}px "Segoe UI", Arial, sans-serif`;
  if (bg) {
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.roundRect(4, 4, w - 8, h - 8, (h - 8) / 2); ctx.fill();
    if (border) { ctx.lineWidth = 6; ctx.strokeStyle = border; ctx.stroke(); }
  }
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(text, w / 2, h / 2 + 3);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false }));
  const hWorld = 0.55 * size;
  s.scale.set((hWorld * w) / h, hWorld, 1);
  return s;
};

/** Ảnh phát sáng tròn (dùng cho điểm tham quan) */
let glowTex = null;
const getGlowTexture = () => {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.42, 'rgba(255,255,255,1)');
  g.addColorStop(0.5, 'rgba(255,255,255,0.55)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  ctx.beginPath(); ctx.arc(64, 64, 29, 0, Math.PI * 2); ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(30,55,108,0.55)'; ctx.stroke();
  glowTex = new THREE.CanvasTexture(c);
  return glowTex;
};

/* ---------------- Dựng thế giới ---------------- */
function buildWorld(scene) {
  const segments = []; // tường để tính va chạm [ax, az, bx, bz]
  const circles = []; // vật tròn để tính va chạm {x, z, r}
  const add = (m, shadow = true) => { if (shadow) { m.castShadow = true; m.receiveShadow = true; } scene.add(m); return m; };

  const box = (x, z, w, d, h, color, { y0 = 0, rotY = 0, mat } = {}) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat ?? toon(color));
    m.position.set(x, y0 + h / 2, z); m.rotation.y = rotY;
    return add(m);
  };
  const wall = (ax, az, bx, bz, h, mat, t = 0.3, collide = true) => {
    const L = Math.hypot(bx - ax, bz - az);
    const m = new THREE.Mesh(new THREE.BoxGeometry(L + t * 0.6, h, t), mat);
    m.position.set((ax + bx) / 2, h / 2, (az + bz) / 2);
    m.rotation.y = -Math.atan2(bz - az, bx - ax);
    add(m);
    if (collide) segments.push([ax, az, bx, bz]);
    return m;
  };
  const extrude = (pts, h, topColor, sideColor) => {
    const shape = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
    const g = new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false, curveSegments: 1 });
    const m = new THREE.Mesh(g, [toon(topColor), toon(sideColor)]);
    m.rotation.x = -Math.PI / 2;
    add(m);
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; segments.push([a[0], a[1], b[0], b[1]]); }
    return m;
  };

  // Bầu trời + sương mù
  const sky = document.createElement('canvas'); sky.width = 2; sky.height = 256;
  const sctx = sky.getContext('2d'); const sg = sctx.createLinearGradient(0, 0, 0, 256);
  sg.addColorStop(0, '#5cc2ec'); sg.addColorStop(0.6, '#bfe8fb'); sg.addColorStop(1, '#eaf8ff');
  sctx.fillStyle = sg; sctx.fillRect(0, 0, 2, 256);
  const skyTex = new THREE.CanvasTexture(sky); skyTex.colorSpace = THREE.SRGBColorSpace;
  scene.background = skyTex;
  scene.fog = new THREE.Fog('#d6f0fb', 70, 170);

  // Ánh sáng
  scene.add(new THREE.HemisphereLight('#e8f6ff', '#9fd36b', 1.6));
  const sun = new THREE.DirectionalLight('#fff4de', 2.4);
  sun.position.set(-30, 55, -25);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 140 });
  sun.shadow.bias = -0.0005;
  sun.shadow.camera.updateProjectionMatrix();
  scene.add(sun);

  // Cỏ bên ngoài
  const ground = new THREE.Mesh(new THREE.CircleGeometry(160, 48), toon(COLORS.grass));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.05; add(ground);

  // Sàn trong nhà (gạch ô vuông)
  const O = OUTER.map((p) => P(...p));
  const tile = document.createElement('canvas'); tile.width = tile.height = 128;
  const tctx = tile.getContext('2d'); tctx.fillStyle = COLORS.floor; tctx.fillRect(0, 0, 128, 128);
  tctx.strokeStyle = '#ddd3c4'; tctx.lineWidth = 3; tctx.strokeRect(0, 0, 128, 128);
  const tileTex = new THREE.CanvasTexture(tile); tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping;
  tileTex.repeat.set(1 / 2.4, 1 / 2.4); tileTex.colorSpace = THREE.SRGBColorSpace;
  const floor = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(O.map(([x, z]) => new THREE.Vector2(x, -z)))), toon('#ffffff', { map: tileTex }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = 0.01; floor.receiveShadow = true; scene.add(floor);

  // Tường bao + vách kính
  const WALL_H = 2.6;
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#a9def5', transparent: true, opacity: 0.35, roughness: 0.1 });
  O.forEach((a, i) => {
    const b = O[(i + 1) % O.length];
    if (WINDOWS.has(i)) {
      const g = wall(a[0], a[1], b[0], b[1], WALL_H, glassMat, 0.12);
      g.castShadow = false;
      wall(a[0], a[1], b[0], b[1], 0.25, toon('#3b4252'), 0.2, false).position.y = WALL_H; // khung trên
      wall(a[0], a[1], b[0], b[1], 0.15, toon('#3b4252'), 0.22, false); // chân kính
    } else {
      wall(a[0], a[1], b[0], b[1], WALL_H, toon(COLORS.wall));
      wall(a[0], a[1], b[0], b[1], 0.12, toon(COLORS.navy), 0.34, false).position.y = WALL_H; // viền xanh UMT
    }
  });

  // Cột vuông
  COLUMNS.forEach((p) => { const [x, z] = P(...p); box(x, z, 0.75, 0.75, WALL_H + 0.4, '#d5d8dc'); circles.push({ x, z, r: 0.6 }); });

  // Khối nhà
  const ne = smoothLoop(BLOCK_NE, 90), lib = smoothLoop(BLOCK_LIB, 70), se = smoothLoop(BLOCK_SE, 90);
  extrude(ne, 3.4, '#8fcf6a', '#f3eee6'); // mái phủ cỏ xanh kiểu "vườn trên mái"
  extrude(lib, 3.2, '#b98a55', '#f6f2ea');
  extrude(se, 3.2, '#8fcf6a', '#efe7da');
  // Viền đỏ chạy quanh khối (điểm nhấn kiểu SIT)
  [[ne, 3.4], [lib, 3.2], [se, 3.2]].forEach(([pts, h]) => {
    for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; wall(a[0], a[1], b[0], b[1], 0.18, toon(COLORS.red), 0.36, false).position.y = h - 0.6; }
  });

  // Bụi cây trên mái
  const bushColors = ['#4caf50', '#66bb6a', '#f39c34', '#43a047'];
  const sprinkle = (poly, n, y, seed) => {
    let s = seed; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
    let xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    for (let k = 0, tries = 0; k < n && tries < 400; tries++) {
      const x = x0 + rnd() * (x1 - x0), z = z0 + rnd() * (z1 - z0);
      if (!pointInPoly(x, z, poly)) continue;
      const r = 0.4 + rnd() * 0.45;
      const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), toon(bushColors[k % bushColors.length]));
      m.position.set(x, y + r * 0.6, z); add(m); k++;
    }
  };
  sprinkle(ne, 26, 3.4, 7); sprinkle(se, 20, 3.2, 11);

  // Cổng đỏ ONE UMT HUB (mặt Nam khối Đông Bắc)
  { const [gx] = P(850, 742); const gz = P(0, 742)[1] + 0.3;
    box(gx - 1.4, gz, 0.3, 0.3, 3.0, COLORS.red); box(gx + 1.4, gz, 0.3, 0.3, 3.0, COLORS.red); box(gx, gz, 3.1, 0.3, 0.35, COLORS.red, { y0: 2.9 }); }

  // Khán đài UMT Library (bậc thang ở mặt Tây Nam khối giữa)
  { const A = P(500, 928), B = P(797, 1225); const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const ux = (B[0] - A[0]) / L, uz = (B[1] - A[1]) / L; const Nx = -uz, Nz = ux; // pháp tuyến hướng Tây Nam
    const steps = 9, depth = 10.5, rise = 0.3, inset = 0.4, rot = -Math.atan2(uz, ux);
    for (let k = 0; k < steps; k++) {
      const d = depth - k * (depth / steps), off = 0.15 + d / 2;
      [[0.15, 0.3, COLORS.wood], [0.5, 0.4, '#7fd0ea'], [0.85, 0.3, COLORS.wood]].forEach(([f, wf, col]) => {
        const sx = A[0] + ux * (inset + (L - 2 * inset) * f) + Nx * off, sz = A[1] + uz * (inset + (L - 2 * inset) * f) + Nz * off;
        box(sx, sz, (L - 2 * inset) * wf, d, rise, col, { y0: k * rise, rotY: rot });
      });
    }
    // va chạm: hình chữ nhật khán đài
    const c1 = [A[0] + ux * inset, A[1] + uz * inset], c2 = [B[0] - ux * inset, B[1] - uz * inset];
    const c3 = [c2[0] + Nx * (depth + 0.15), c2[1] + Nz * (depth + 0.15)], c4 = [c1[0] + Nx * (depth + 0.15), c1[1] + Nz * (depth + 0.15)];
    [[c1, c4], [c4, c3], [c3, c2]].forEach(([a, b]) => segments.push([a[0], a[1], b[0], b[1]]));
    const mx = (A[0] + B[0]) / 2 + Nx * 1.2, mz = (A[1] + B[1]) / 2 + Nz * 1.2;
    const lbl = makeLabel('UMT LIBRARY', { bg: COLORS.navy, fg: '#ffffff', size: 2.2 }); lbl.position.set(mx, steps * rise + 2.4, mz); scene.add(lbl);
    // trụ xanh cạnh khán đài
    const [tx, tz] = P(535, 980); const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 4.5, 16), toon('#36a3ae')); cyl.position.set(tx, 2.25, tz); add(cyl); circles.push({ x: tx, z: tz, r: 0.6 });
  }

  // Quầy Coffee (bầu dục xoay chéo)
  { const [kx, kz] = P(612, 285), ang = 0.726;
    const counter = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1.1, 40), toon('#c98e57'));
    counter.scale.set(5.6, 1, 1.8); counter.position.set(kx, 0.55, kz); counter.rotation.y = ang; add(counter);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 0.08, 40), toon('#f5efe6'));
    top.scale.set(5.8, 1, 2.0); top.position.set(kx, 1.12, kz); top.rotation.y = ang; add(top);
    const ux = Math.cos(ang), uz = -Math.sin(ang);
    [-3.9, -2, 0, 2, 3.9].forEach((o) => circles.push({ x: kx + ux * o, z: kz + uz * o, r: Math.abs(o) > 3 ? 1.1 : 1.7 }));
    const lbl = makeLabel('COFFEE', { bg: '#6b4423', fg: '#ffffff', size: 1.6 }); lbl.position.set(kx, 4.4, kz); scene.add(lbl);
    // bàn ghế nhiều màu trước quầy
    const chairColors = ['#f9d423', '#7ed957', '#ff7a45', '#4fc3f7'];
    [[700, 420], [770, 360], [690, 500], [800, 470], [610, 450]].forEach(([px, py], i) => {
      const [x, z] = P(px, py);
      const t = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.06, 16), toon('#ffffff')); t.position.set(x, 0.75, z); add(t);
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.75, 8), toon('#333a44')); leg.position.set(x, 0.37, z); add(leg);
      [0, Math.PI].forEach((a, j) => box(x + Math.cos(a + i) * 0.8, z + Math.sin(a + i) * 0.8, 0.45, 0.45, 0.45, chairColors[(i + j) % 4]));
      circles.push({ x, z, r: 1.1 });
    });
  }

  // Bục tròn lightbox (vòng xám trên sơ đồ) + lightbox cạnh vách kính Đông
  const lightbox = (x, z, rot, color) => {
    box(x, z, 1.3, 0.25, 2.1, '#ffffff', { y0: 0.45, rotY: rot, mat: toon(color, { emissive: color, emissiveIntensity: 0.35 }) });
  };
  { const [cx, cz] = P(970, 212); const pod = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.45, 24), toon(COLORS.wood)); pod.position.set(cx, 0.22, cz); add(pod);
    ['#3b82f6', '#ec4899', '#22c55e'].forEach((c, i) => { const a = (i * Math.PI * 2) / 3; lightbox(cx + Math.sin(a) * 0.7, cz + Math.cos(a) * 0.7, a, c); });
    circles.push({ x: cx, z: cz, r: 1.8 }); }
  [[1290, 860], [1395, 825], [1500, 880]].forEach((p, i) => { const [x, z] = P(...p); const [tx, tz] = P(1100, 950);
    box(x, z, 2.4, 1.0, 0.45, COLORS.wood, { rotY: Math.atan2(tx - x, tz - z) }); lightbox(x, z, Math.atan2(tx - x, tz - z), ['#8b5cf6', '#0ea5e9', '#f43f5e'][i]); circles.push({ x, z, r: 1.3 }); });

  // Sân khấu chính (góc Tây Nam) + màn LED
  { const [x0, z0] = P(165, 1440), [x1, z1] = P(470, 1572);
    box((x0 + x1) / 2, (z0 + z1) / 2, x1 - x0, z1 - z0, 0.6, '#2a3550');
    const led = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0 - 2, 2.2, 0.15), toon('#1e3a8a', { emissive: '#3b82f6', emissiveIntensity: 0.6 }));
    led.position.set((x0 + x1) / 2, 2.0, P(0, 1585)[1] - 0.35); add(led);
    [[x0, z0, x1, z0], [x1, z0, x1, z1], [x0, z0, x0, z1]].forEach((s) => segments.push(s));
    const lbl = makeLabel('SÂN KHẤU CHÍNH', { bg: COLORS.red, fg: '#ffffff', size: 1.0 }); lbl.position.set((x0 + x1) / 2, 3.8, (z0 + z1) / 2); scene.add(lbl); }

  // Chữ trên các khối
  const centroid = (pts) => pts.reduce((a, p) => [a[0] + p[0] / pts.length, a[1] + p[1] / pts.length], [0, 0]);
  [[ne, 'ONE UMT HUB', COLORS.navy, 6.2], [se, 'UMT BOOKSTORE', COLORS.navy, 5.8]].forEach(([pts, text, bg, y]) => {
    const [x, z] = centroid(pts); const l = makeLabel(text, { bg, fg: '#ffffff', size: 2 }); l.position.set(x, y, z); scene.add(l); });
  { const [x, z] = P(175, 975); const l = makeLabel('LỐI VÀO ➜', { bg: COLORS.navy, fg: '#ffffff', size: 1.1 }); l.position.set(x + 1, 3.6, z); scene.add(l); }
  // khung cửa kính lối vào
  [866, 1085].forEach((py) => { const [ex, ez] = P(130, py); box(ex + 0.2, ez - 1.7, 0.2, 0.2, 2.8, '#2b2f36'); box(ex + 0.2, ez + 1.7, 0.2, 0.2, 2.8, '#2b2f36'); box(ex + 0.2, ez, 0.25, 3.6, 0.25, '#2b2f36', { y0: 2.7 }); });

  // Chậu cây trong nhà
  const plant = (x, z, s = 1) => {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.35 * s, 0.28 * s, 0.5 * s, 10), toon('#e7e2d8')); pot.position.set(x, 0.25 * s, z); add(pot);
    const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(0.6 * s, 0), toon('#3fa34d')); leaves.position.set(x, 0.95 * s, z); add(leaves);
    circles.push({ x, z, r: 0.45 * s });
  };
  [[330, 690], [1530, 1240], [1530, 90], [640, 95], [180, 1120], [180, 840], [1500, 1000], [1100, 100]].forEach((p) => plant(...P(...p), 1.2));

  // Cây low-poly bên ngoài + đèn trụ
  let s = 42; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  const tree = (x, z, sc) => {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * sc, 0.25 * sc, 1.6 * sc, 6), toon('#8b5a2b')); trunk.position.set(x, 0.8 * sc, z); add(trunk);
    const col = ['#3fa34d', '#5cb85c', '#2e8b57', '#f39c34', '#e8743b'][Math.floor(rnd() * 5)];
    const crown = new THREE.Mesh(rnd() > 0.35 ? new THREE.IcosahedronGeometry(1.3 * sc, 0) : new THREE.ConeGeometry(1.2 * sc, 2.8 * sc, 7), toon(col));
    crown.position.set(x, 2.4 * sc, z); add(crown);
  };
  const cx = O.reduce((a, p) => a + p[0], 0) / O.length, cz = O.reduce((a, p) => a + p[1], 0) / O.length;
  for (let i = 0; i < O.length; i++) {
    const a = O[i], b = O[(i + 1) % O.length]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    let nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
    if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; } // hướng ra ngoài
    const n = Math.max(1, Math.floor(L / 6));
    for (let k = 0; k < n; k++) {
      const f = (k + 0.5) / n, d = 4 + rnd() * 7;
      const x = a[0] + (b[0] - a[0]) * f + nx * d, z = a[1] + (b[1] - a[1]) * f + nz * d;
      if (!pointInPoly(x, z, O)) tree(x, z, 0.9 + rnd() * 0.6);
    }
  }
  for (let i = 0; i < 70; i++) { const a = rnd() * Math.PI * 2, r = 48 + rnd() * 50; tree(cx + Math.cos(a) * r, cz + Math.sin(a) * r, 1 + rnd() * 0.8); }

  // Mây
  const clouds = [];
  for (let i = 0; i < 10; i++) {
    const g = new THREE.Group();
    for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + rnd() * 2, 1), toon('#ffffff')); m.position.set(k * 2.4 - 3.6, rnd() * 1.2, rnd() * 1.5); g.add(m); }
    const a = rnd() * Math.PI * 2, r = 50 + rnd() * 50; g.position.set(cx + Math.cos(a) * r, 28 + rnd() * 12, cz + Math.sin(a) * r);
    scene.add(g); clouds.push(g);
  }

  return { segments, circles, floor, outer: O, blocks: [ne, lib, se], clouds };
}

/** Điểm tham quan: vòng sáng trên sàn + quả cầu trắng phát sáng + tên */
function buildSpots(scene) {
  return TOUR_DATA.nodes.filter((n) => n.spot3D).map((node) => {
    const [x, z] = P(...node.spot3D);
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.98, 40), new THREE.MeshBasicMaterial({ color: '#53C8E9', transparent: true, opacity: 0.85, depthWrite: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: getGlowTexture(), depthWrite: false, transparent: true }));
    glow.position.y = 1.9; glow.scale.set(1.5, 1.5, 1); g.add(glow);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: getGlowTexture(), depthWrite: false, transparent: true, opacity: 0.35 }));
    halo.position.y = 1.9; g.add(halo);
    const label = makeLabel(node.name, { size: 0.9, border: COLORS.navy }); label.position.y = 3.0; g.add(label);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hit.position.y = 1.6; hit.userData.nodeId = node.id; g.add(hit);
    scene.add(g);
    return { node, x, z, group: g, ring, glow, halo, hit };
  });
}

/** Nhân vật linh vật hoạt hình (áo đỏ UMT) */
function buildPlayer() {
  const g = new THREE.Group();
  const skin = toon('#f2c49b'), shirt = toon(COLORS.red), pants = toon('#26324d'), hair = toon('#3b2416');
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.5, 4, 12), shirt); body.position.y = 1.05; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 14), skin); head.position.y = 1.78; g.add(head);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.38, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), hair); cap.position.y = 1.82; cap.rotation.x = -0.25; g.add(cap);
  [-0.13, 0.13].forEach((dx) => { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), toon('#111111')); eye.position.set(dx, 1.8, 0.32); g.add(eye); });
  [-0.36, 0.36].forEach((dx) => { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), skin); ear.position.set(dx, 1.78, 0); g.add(ear); });
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.22), toon(COLORS.navy)); bag.position.set(0, 1.1, -0.36); g.add(bag);
  const logo = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.02), toon('#ffffff')); logo.position.set(0, 1.18, 0.37); g.add(logo);
  const limb = (x, y, len, r, mat) => { const pivot = new THREE.Group(); pivot.position.set(x, y, 0); const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 3, 8), mat); m.position.y = -len / 2 - r / 2; pivot.add(m); g.add(pivot); return pivot; };
  const legL = limb(-0.15, 0.62, 0.38, 0.12, pants), legR = limb(0.15, 0.62, 0.38, 0.12, pants);
  const armL = limb(-0.46, 1.32, 0.36, 0.1, shirt), armR = limb(0.46, 1.32, 0.36, 0.1, shirt);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.45, 20), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.18, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.03; shadow.name = 'shadow'; g.add(shadow);
  return { group: g, legL, legR, armL, armR, body: [body, head, cap] };
}

/* ======================================================================= */

export default function CampusWorld3D({ onOpen360, playerStateRef }) {
  const mountRef = useRef(null);
  const apiRef = useRef({}); // hàm điều khiển thế giới 3D cho phần giao diện gọi (teleport…)
  const pausedRef = useRef(false);
  const joyRef = useRef({ x: 0, y: 0 });
  const nearbyRef = useRef(null);

  const [selected, setSelected] = useState(null); // node đang mở bảng ảnh thật
  const [photoIdx, setPhotoIdx] = useState(0);
  const [nearby, setNearby] = useState(null);
  const [showMap, setShowMap] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showHint, setShowHint] = useState(() => !hintShown);
  const [isTouch, setIsTouch] = useState(false);
  const playerDotRef = useRef(null);

  const openSpot = useCallback((nodeId) => {
    const node = getNode(nodeId);
    if (!node) return;
    setPhotoIdx(0);
    setSelected(node);
  }, []);

  useEffect(() => { pausedRef.current = !!selected || showMap; }, [selected, showMap]);
  useEffect(() => { setIsTouch(window.matchMedia('(pointer: coarse)').matches); }, []);
  useEffect(() => { hintShown = true; const t = setTimeout(() => setShowHint(false), 9000); return () => clearTimeout(t); }, []);

  /* ---------- Khởi tạo three.js ---------- */
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    loadSceneColors(); // lấy màu từ design token trước khi dựng cảnh
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(55, container.clientWidth / container.clientHeight, 0.1, 400);
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const world = buildWorld(scene);
    const spots = buildSpots(scene);
    const player = buildPlayer();
    scene.add(player.group);

    /* --- Linh vật của trường (file GLB) – nếu có public/models/mascot.glb thì thay cho nhân vật vẽ bằng code --- */
    let disposed = false;
    const mascot = { mixer: null, actions: {}, current: null, ready: false, model: null, animated: false };
    const playAnim = (name) => {
      const next = mascot.actions[name] ?? mascot.actions.walk ?? mascot.actions.idle;
      if (!next || next === mascot.current) return;
      next.reset().fadeIn(0.25).play();
      mascot.current?.fadeOut(0.25);
      mascot.current = next;
    };
    const cfg = TOUR_DATA.mascot ?? {};
    if (cfg.url) {
      fetch(cfg.url, { method: 'HEAD' })
        .then((r) => {
          if (!r.ok || disposed) return; // chưa có file → giữ nhân vật mặc định
          const loader = new GLTFLoader();
          loader.setMeshoptDecoder(MeshoptDecoder); // đọc được file đã nén bằng gltf-transform (meshopt)
          loader.load(cfg.url, (gltf) => {
            if (disposed) return;
            // bọc model trong 1 nhóm: nhóm ngoài để nhún/nghiêng khi đi, nhóm trong giữ tỉ lệ và hướng
            const inner = gltf.scene;
            const model = new THREE.Group();
            model.add(inner);
            // tự co giãn cho cao đúng cfg.height (m) và đặt chân chạm sàn
            const box = new THREE.Box3().setFromObject(inner);
            const s = (cfg.height ?? 1.8) / Math.max(0.001, box.max.y - box.min.y);
            inner.scale.setScalar(s);
            inner.position.set(-((box.min.x + box.max.x) / 2) * s, -box.min.y * s, -((box.min.z + box.max.z) / 2) * s);
            const turn = new THREE.Group(); // xoay hướng mặt quanh tâm model
            turn.rotation.y = ((cfg.rotationDeg ?? 0) * Math.PI) / 180;
            model.remove(inner); turn.add(inner); model.add(turn);
            inner.traverse((o) => {
              if (o.isMesh) {
                o.castShadow = true; o.receiveShadow = true;
                if (o.material?.map) o.material.map.anisotropy = 4;
              }
            });
            player.group.children.forEach((c) => { if (c.name !== 'shadow') c.visible = false; });
            player.group.add(model);
            mascot.model = model;
            mascot.animated = gltf.animations.length > 0;
            // gán hoạt cảnh theo tên clip (Idle / Walk / Run – đặt tên trong Blender hoặc Mixamo)
            mascot.mixer = new THREE.AnimationMixer(inner);
            gltf.animations.forEach((clip) => {
              const n = clip.name.toLowerCase();
              const key = /run|chay|chạy/.test(n) ? 'run' : /walk|di bo|đi/.test(n) ? 'walk' : /idle|stand|dung|đứng/.test(n) ? 'idle' : null;
              if (key && !mascot.actions[key]) mascot.actions[key] = mascot.mixer.clipAction(clip);
            });
            if (!mascot.actions.idle && gltf.animations[0]) mascot.actions.idle = mascot.mixer.clipAction(gltf.animations[0]);
            mascot.ready = true;
            playAnim('idle');
          }, undefined, (err) => console.warn('Không tải được linh vật GLB:', err));
        })
        .catch(() => {});
    }

    // Vị trí xuất phát (hoặc chỗ đứng trước khi mở ảnh 360°)
    const saved = playerStateRef?.current;
    const sp = P(...SPAWN.plan);
    const state = {
      x: saved?.x ?? sp[0], z: saved?.z ?? sp[1], rot: saved?.rot ?? SPAWN.rot,
      camYaw: saved?.camYaw ?? SPAWN.camYaw, camPitch: 0.5, camDist: 9,
      target: null, stuck: 0, walk: 0,
    };

    const R = 0.42; // bán kính nhân vật
    const collide = () => {
      for (let it = 0; it < 3; it++) {
        for (const [ax, az, bx, bz] of world.segments) {
          const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
          let t = ((state.x - ax) * dx + (state.z - az) * dz) / L2; t = Math.max(0, Math.min(1, t));
          const px = ax + dx * t, pz = az + dz * t; const ex = state.x - px, ez = state.z - pz; const d = Math.hypot(ex, ez);
          if (d < R + 0.18 && d > 1e-6) { const push = R + 0.18 - d; state.x += (ex / d) * push; state.z += (ez / d) * push; }
        }
        for (const c of world.circles) {
          const ex = state.x - c.x, ez = state.z - c.z, d = Math.hypot(ex, ez);
          if (d < c.r + R && d > 1e-6) { const push = c.r + R - d; state.x += (ex / d) * push; state.z += (ez / d) * push; }
        }
      }
    };

    apiRef.current.teleport = (nodeId) => {
      const s = spots.find((p) => p.node.id === nodeId);
      if (!s) return;
      // đứng lùi ra khỏi điểm 2.2m về phía giữa sảnh, nhìn vào điểm
      const [cxp, czp] = P(800, 1000); const dx = cxp - s.x, dz = czp - s.z, d = Math.hypot(dx, dz) || 1;
      state.x = s.x + (dx / d) * 3.2; state.z = s.z + (dz / d) * 3.2; collide();
      state.rot = Math.atan2(s.x - state.x, s.z - state.z);
      state.camYaw = state.rot + Math.PI; state.target = null;
    };
    apiRef.current.getState = () => ({ x: state.x, z: state.z, rot: state.rot, camYaw: state.camYaw });

    /* --- Bàn phím --- */
    const keys = {};
    const onKeyDown = (e) => {
      if (e.target instanceof HTMLInputElement) return;
      keys[e.code] = true;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (!pausedRef.current && (e.code === 'KeyE' || e.code === 'Enter') && nearbyRef.current) apiRef.current.open?.(nearbyRef.current);
      if (e.code === 'KeyM') apiRef.current.toggleMap?.();
      if (e.code === 'Escape') apiRef.current.closeAll?.();
      setShowHint(false);
    };
    const onKeyUp = (e) => { keys[e.code] = false; };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    /* --- Chuột: kéo xoay camera, click chọn điểm / đi tới --- */
    const raycaster = new THREE.Raycaster(); const ndc = new THREE.Vector2();
    let drag = null;
    const el = renderer.domElement;
    const onPointerDown = (e) => { drag = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId }; el.setPointerCapture(e.pointerId); };
    const onPointerMove = (e) => {
      if (!drag) {
        // đổi con trỏ khi rê lên điểm tham quan
        const r = el.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        raycaster.setFromCamera(ndc, camera); el.style.cursor = raycaster.intersectObjects(spots.map((s) => s.hit)).length ? 'pointer' : 'grab';
        return;
      }
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
      state.camYaw -= dx * 0.006; state.camPitch = THREE.MathUtils.clamp(state.camPitch + dy * 0.004, 0.12, 1.25);
      if (drag.moved > 6) setShowHint(false);
    };
    const onPointerUp = (e) => {
      if (drag && drag.moved < 6 && !pausedRef.current) {
        const r = el.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        raycaster.setFromCamera(ndc, camera);
        const hitSpot = raycaster.intersectObjects(spots.map((s) => s.hit))[0];
        if (hitSpot) apiRef.current.open?.(hitSpot.object.userData.nodeId);
        else { const hitFloor = raycaster.intersectObject(world.floor)[0]; if (hitFloor) { state.target = [hitFloor.point.x, hitFloor.point.z]; state.stuck = 0; } }
      }
      drag = null;
    };
    const onWheel = (e) => { e.preventDefault(); state.camDist = THREE.MathUtils.clamp(state.camDist + e.deltaY * 0.01, 4.5, 22); };
    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('wheel', onWheel, { passive: false });

    /* --- Vòng lặp --- */
    const clock = new THREE.Clock();
    const camTarget = new THREE.Vector3();
    let reqId;
    const tick = () => {
      reqId = requestAnimationFrame(tick);
      const dt = Math.min(clock.getDelta(), 0.05); const t = clock.elapsedTime;

      // Di chuyển
      let mx = 0, mz = 0, speed = 0;
      if (!pausedRef.current) {
        const ix = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0) + joyRef.current.x;
        const iz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + joyRef.current.y;
        const fx = -Math.sin(state.camYaw), fz = -Math.cos(state.camYaw); // hướng camera nhìn tới
        const rx = Math.cos(state.camYaw), rz = -Math.sin(state.camYaw);
        if (Math.abs(ix) > 0.05 || Math.abs(iz) > 0.05) {
          state.target = null; mx = fx * -iz + rx * ix; mz = fz * -iz + rz * ix;
          const len = Math.hypot(mx, mz); const mag = Math.min(1, len); mx /= len; mz /= len;
          speed = (keys.ShiftLeft || keys.ShiftRight ? 9 : 5) * mag;
        } else if (state.target) {
          const dx = state.target[0] - state.x, dz = state.target[1] - state.z, d = Math.hypot(dx, dz);
          if (d < 0.35) state.target = null; else { mx = dx / d; mz = dz / d; speed = Math.min(5, d * 3); }
        }
      }
      if (speed > 0) {
        const ox = state.x, oz = state.z;
        state.x += mx * speed * dt; state.z += mz * speed * dt; collide();
        const moved = Math.hypot(state.x - ox, state.z - oz);
        if (state.target) { state.stuck = moved < speed * dt * 0.2 ? state.stuck + dt : 0; if (state.stuck > 0.4) state.target = null; }
        state.rot = lerpAngle(state.rot, Math.atan2(mx, mz), Math.min(1, dt * 12));
        state.walk += dt * speed * 2.2;
      } else {
        state.walk *= 0.85;
      }

      // Hoạt cảnh đi bộ
      const swing = speed > 0 ? Math.sin(state.walk) * 0.7 : 0;
      player.legL.rotation.x = swing; player.legR.rotation.x = -swing; player.armL.rotation.x = -swing * 0.8; player.armR.rotation.x = swing * 0.8;
      let bob = speed > 0 ? Math.abs(Math.sin(state.walk)) * 0.06 : Math.sin(t * 2) * 0.015;
      if (mascot.ready) {
        if (mascot.animated) {
          bob = 0; // linh vật GLB tự có hoạt cảnh đi/chạy
          playAnim(speed > 6.5 ? 'run' : speed > 0.1 ? 'walk' : 'idle');
          mascot.mixer.update(dt);
        } else {
          // model tĩnh (không có xương): nhún nhảy + lắc lư kiểu nhân vật hoạt hình
          const m = mascot.model;
          if (speed > 0.1) {
            bob = Math.abs(Math.sin(state.walk)) * 0.16;
            m.rotation.z = Math.sin(state.walk) * 0.09;
            m.rotation.x = 0.06 + (speed > 6.5 ? 0.06 : 0);
            m.scale.set(1, 1 - Math.abs(Math.cos(state.walk)) * 0.04, 1);
          } else {
            bob = 0;
            m.rotation.z *= 0.85; m.rotation.x *= 0.85;
            m.scale.set(1, 1 + Math.sin(t * 2.2) * 0.015, 1); // "thở" nhẹ khi đứng yên
          }
        }
      }
      player.group.position.set(state.x, bob, state.z); player.group.rotation.y = state.rot;

      // Camera góc nhìn thứ ba
      const h = Math.sin(state.camPitch) * state.camDist, flat = Math.cos(state.camPitch) * state.camDist;
      let k = 1;
      for (; k > 0.25; k -= 0.05) {
        const cx = state.x + Math.sin(state.camYaw) * flat * k, cz = state.z + Math.cos(state.camYaw) * flat * k;
        if (pointInPoly(cx, cz, world.outer) && !world.blocks.some((b) => pointInPoly(cx, cz, b))) break;
      }
      const want = new THREE.Vector3(state.x + Math.sin(state.camYaw) * flat * k, 1.4 + h, state.z + Math.cos(state.camYaw) * flat * k);
      camera.position.lerp(want, Math.min(1, dt * 8));
      camTarget.lerp(new THREE.Vector3(state.x, 1.4, state.z), Math.min(1, dt * 10));
      camera.lookAt(camTarget);

      // Điểm tham quan: nhấp nháy + tìm điểm gần nhất
      let near = null, nearD = 4.2;
      spots.forEach((s, i) => {
        const p = (Math.sin(t * 2.4 + i) + 1) / 2;
        s.ring.scale.setScalar(1 + p * 0.35); s.ring.material.opacity = 0.9 - p * 0.5;
        s.halo.scale.setScalar(1.6 + p * 1.4); s.halo.material.opacity = 0.45 - p * 0.35;
        s.glow.position.y = 1.9 + Math.sin(t * 1.6 + i) * 0.08;
        const d = Math.hypot(s.x - state.x, s.z - state.z); if (d < nearD) { nearD = d; near = s.node.id; }
      });
      if (near !== nearbyRef.current) { nearbyRef.current = near; setNearby(near); }

      world.clouds.forEach((c, i) => { c.position.x += dt * (0.4 + (i % 3) * 0.15); if (c.position.x > 110) c.position.x = -90; });

      // chấm vị trí người chơi trên sơ đồ
      if (playerDotRef.current) {
        const pct = planToPct(...toPlan(state.x, state.z));
        playerDotRef.current.style.left = `${pct.x}%`; playerDotRef.current.style.top = `${pct.y}%`;
        playerDotRef.current.style.transform = `translate(-50%, -50%) rotate(${180 - (state.rot * 180) / Math.PI}deg)`;
      }

      renderer.render(scene, camera);
    };
    camera.position.set(state.x + Math.sin(state.camYaw) * 9, 6, state.z + Math.cos(state.camYaw) * 9);
    camTarget.set(state.x, 1.4, state.z);
    tick();

    const onResize = () => { camera.aspect = container.clientWidth / container.clientHeight; camera.updateProjectionMatrix(); renderer.setSize(container.clientWidth, container.clientHeight); };
    window.addEventListener('resize', onResize);

    return () => {
      if (playerStateRef) playerStateRef.current = apiRef.current.getState?.();
      disposed = true;
      mascot.mixer?.stopAllAction();
      cancelAnimationFrame(reqId);
      window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp); window.removeEventListener('resize', onResize);
      el.removeEventListener('pointerdown', onPointerDown); el.removeEventListener('pointermove', onPointerMove); el.removeEventListener('pointerup', onPointerUp); el.removeEventListener('wheel', onWheel);
      scene.traverse((o) => { o.geometry?.dispose?.(); const m = o.material; (Array.isArray(m) ? m : m ? [m] : []).forEach((mm) => { mm.map?.dispose?.(); mm.dispose?.(); }); });
      matCache.clear(); toonGradient = null; glowTex = null;
      renderer.dispose();
      if (container.contains(el)) container.removeChild(el);
    };
  }, [playerStateRef]);

  // Hàm cho vòng lặp 3D gọi ngược ra giao diện
  apiRef.current.open = openSpot;
  apiRef.current.toggleMap = () => setShowMap((v) => !v);
  apiRef.current.closeAll = () => { setSelected(null); setShowMap(false); setShowMenu(false); };

  const goTo = (nodeId) => { apiRef.current.teleport?.(nodeId); setShowMap(false); setShowMenu(false); openSpot(nodeId); };
  const open360 = (nodeId) => { if (playerStateRef) playerStateRef.current = apiRef.current.getState?.(); onOpen360?.(nodeId); };

  /* ---------- Cần điều khiển ảo (điện thoại) ---------- */
  const joyBase = useRef(null); const [joyKnob, setJoyKnob] = useState({ x: 0, y: 0 });
  const onJoy = (e) => {
    const r = joyBase.current.getBoundingClientRect(); const t = e.touches[0];
    let dx = t.clientX - (r.left + r.width / 2), dy = t.clientY - (r.top + r.height / 2); const d = Math.hypot(dx, dy), max = r.width / 2;
    if (d > max) { dx = (dx / d) * max; dy = (dy / d) * max; }
    joyRef.current = { x: dx / max, y: dy / max }; setJoyKnob({ x: dx, y: dy }); setShowHint(false);
  };
  const endJoy = () => { joyRef.current = { x: 0, y: 0 }; setJoyKnob({ x: 0, y: 0 }); };

  const photos = selected ? getPhotos(selected) : [];
  const nearNode = nearby ? getNode(nearby) : null;

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-sky select-none font-sans">
      <div ref={mountRef} className="absolute inset-0" />

      {/* Logo */}
      <div className="absolute top-4 left-4 md:top-6 md:left-6 z-20 bg-surface rounded-panel shadow-lg px-3 py-2 flex items-center gap-2">
        <img src={TOUR_DATA.logos.primary} alt="UMT" className="h-8 md:h-10 w-auto" onError={(e) => (e.currentTarget.src = '/panos/umt-logo.png')} />
      </div>

      {/* Nút tròn góc phải */}
      <div className="absolute top-4 right-4 md:top-6 md:right-6 z-20 flex gap-3">
        <button onClick={() => setShowMenu((v) => !v)} className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-surface shadow-lg flex items-center justify-center hover:scale-105 transition-transform" aria-label="Menu">
          {showMenu ? <X className="w-6 h-6 text-fg" /> : <Menu className="w-6 h-6 text-fg" />}
        </button>
      </div>

      {/* Menu danh sách điểm */}
      {showMenu && (
        <div className="absolute top-20 md:top-24 right-4 md:right-6 z-30 w-72 max-h-[70vh] overflow-y-auto bg-surface rounded-card shadow-2xl p-3">
          <p className="px-2 pb-2 text-xs font-bold uppercase tracking-wider text-fg-muted">Điểm tham quan</p>
          {TOUR_DATA.nodes.map((n) => (
            <button key={n.id} onClick={() => goTo(n.id)} className="w-full flex items-center gap-3 p-2 rounded-panel hover:bg-surface-muted text-left">
              <img src={`${n.folder}/thumb.jpg`} alt="" className="w-12 h-12 rounded-lg object-cover" />
              <span className="min-w-0">
                <span className="block text-sm font-bold text-fg truncate">{n.name}</span>
                <span className="block text-xs text-fg-muted truncate">{n.category}</span>
              </span>
            </button>
          ))}
          <div className="mt-2 pt-3 border-t text-xs text-fg-muted px-2 space-y-1">
            <p><b>W A S D</b> / <b>phím mũi tên</b>: di chuyển · <b>Shift</b>: chạy</p>
            <p><b>Kéo chuột</b>: xoay camera · <b>Cuộn</b>: phóng to/thu nhỏ</p>
            <p><b>Click sàn</b>: đi tới · <b>E</b>: xem điểm gần nhất · <b>M</b>: bản đồ</p>
          </div>
        </div>
      )}

      {/* Hướng dẫn điều khiển lúc mới vào */}
      {showHint && !selected && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 translate-y-16 z-20 pointer-events-none bg-surface/95 rounded-card shadow-xl px-6 py-4 text-center">
          {isTouch ? (
            <p className="text-sm font-semibold text-fg">Dùng cần điều khiển góc trái để đi · vuốt để nhìn xung quanh</p>
          ) : (
            <>
              <div className="flex items-center justify-center gap-6 mb-2">
                <div className="grid grid-cols-3 gap-1 text-xs font-bold text-fg">
                  <span /><kbd className="w-8 h-8 rounded-md border-2 border-line-strong flex items-center justify-center">W</kbd><span />
                  {['A', 'S', 'D'].map((k) => <kbd key={k} className="w-8 h-8 rounded-md border-2 border-line-strong flex items-center justify-center">{k}</kbd>)}
                </div>
                <span className="text-fg-subtle text-sm">hoặc</span>
                <div className="grid grid-cols-3 gap-1 text-xs font-bold text-fg">
                  <span /><kbd className="w-8 h-8 rounded-md border-2 border-line-strong flex items-center justify-center">↑</kbd><span />
                  {['←', '↓', '→'].map((k) => <kbd key={k} className="w-8 h-8 rounded-md border-2 border-line-strong flex items-center justify-center">{k}</kbd>)}
                </div>
              </div>
              <p className="text-sm font-semibold text-fg">Kéo chuột để nhìn xung quanh · bấm vào <span className="inline-block w-3 h-3 rounded-full bg-surface border border-line-strong align-middle shadow" /> để xem ảnh thật</p>
            </>
          )}
        </div>
      )}

      {/* Gợi ý khi đứng gần một điểm */}
      {nearNode && !selected && !showMap && (
        <button
          onClick={() => openSpot(nearNode.id)}
          className="absolute bottom-36 left-1/2 -translate-x-1/2 z-20 bg-surface rounded-full shadow-xl pl-2 pr-5 py-2 flex items-center gap-3 hover:scale-105 transition-transform"
        >
          <img src={`${nearNode.folder}/thumb.jpg`} alt="" className="w-10 h-10 rounded-full object-cover" />
          <span className="text-sm font-bold text-fg">{nearNode.name}</span>
          {!isTouch && <kbd className="text-xs font-bold bg-overlay text-white rounded px-2 py-1">E</kbd>}
          <Eye className="w-4 h-4 text-primary" />
        </button>
      )}

      {/* Nút MAP VIEW giữa đáy */}
      {!selected && (
        <button onClick={() => setShowMap(true)} className="group absolute bottom-0 left-1/2 -translate-x-1/2 z-20 w-56 h-28 rounded-t-full bg-surface shadow-2xl flex flex-col items-center justify-end pb-2 hover:-translate-y-1 transition-transform">
          <img src={TOUR_DATA.floorplan.image} alt="" className="w-24 h-16 object-contain mb-1 group-hover:scale-110 transition-transform" />
          <span className="text-xs font-extrabold tracking-wider text-fg flex items-center gap-1"><MapIcon className="w-3.5 h-3.5" /> MAP VIEW</span>
        </button>
      )}

      {/* Cần điều khiển ảo */}
      {isTouch && !selected && !showMap && (
        <div ref={joyBase} onTouchStart={onJoy} onTouchMove={onJoy} onTouchEnd={endJoy} className="absolute left-6 bottom-8 z-20 w-28 h-28 rounded-full bg-surface/40 border-2 border-white/80 backdrop-blur-sm">
          <div className="absolute left-1/2 top-1/2 w-12 h-12 -ml-6 -mt-6 rounded-full bg-surface shadow-lg" style={{ transform: `translate(${joyKnob.x}px, ${joyKnob.y}px)` }} />
        </div>
      )}

      {/* BẢN ĐỒ */}
      {showMap && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 md:p-10" style={{ background: MAP_BACKDROP }} onClick={() => setShowMap(false)}>
          {[['8%', '12%', 1], ['70%', '6%', 0.8], ['78%', '72%', 1.2], ['4%', '70%', 0.9]].map(([l, t, s], i) => (
            <div key={i} className="absolute pointer-events-none" style={{ left: l, top: t, transform: `scale(${s})` }}>
              <div className="relative w-56 h-24"><span className="absolute left-6 top-8 w-24 h-16 bg-surface rounded-full" /><span className="absolute left-16 top-0 w-28 h-24 bg-surface rounded-full" /><span className="absolute left-36 top-8 w-20 h-16 bg-surface rounded-full" /></div>
            </div>
          ))}
          <button onClick={() => setShowMap(false)} className="absolute top-5 right-5 w-12 h-12 rounded-full bg-surface shadow-lg flex items-center justify-center z-10" aria-label="Đóng bản đồ"><X className="w-5 h-5" /></button>
          <div className="relative w-full bg-surface rounded-card shadow-2xl p-3 md:p-5" style={{ maxWidth: `min(92vw, calc(86vh * ${TOUR_DATA.floorplan.aspect}))` }} onClick={(e) => e.stopPropagation()}>
            <div className="relative w-full" style={{ aspectRatio: TOUR_DATA.floorplan.aspect }}>
              <img src={TOUR_DATA.floorplan.image} alt="Sơ đồ tầng trệt" className="absolute inset-0 w-full h-full object-contain pointer-events-none" draggable={false} />
              {TOUR_DATA.nodes.filter((n) => n.spot3D).map((n) => {
                const pct = planToPct(...n.spot3D);
                const labelPos = {
                  top: 'left-1/2 -translate-x-1/2 bottom-3',
                  bottom: 'left-1/2 -translate-x-1/2 top-3',
                  left: 'right-3 top-1/2 -translate-y-1/2',
                  right: 'left-3 top-1/2 -translate-y-1/2',
                }[n.label3D ?? 'top'];
                return (
                  <button key={n.id} onClick={() => goTo(n.id)} style={{ left: `${pct.x}%`, top: `${pct.y}%` }} className="group absolute w-0 h-0">
                    <span className="absolute -left-2 -top-2 w-4 h-4 rounded-full bg-surface border-[3px] border-brand shadow group-hover:border-primary group-hover:scale-125 transition-transform" />
                    <span className={`absolute ${labelPos} whitespace-nowrap px-2 py-0.5 rounded-full bg-surface text-fg text-[10px] md:text-xs font-extrabold uppercase shadow-md ring-1 ring-brand/20 group-hover:bg-primary group-hover:text-white transition-colors`}>
                      {n.name}
                    </span>
                  </button>
                );
              })}
              <div ref={playerDotRef} className="absolute w-0 h-0 pointer-events-none" style={{ left: 0, top: 0 }}>
                <div className="absolute -left-2.5 -top-2.5 w-5 h-5 rounded-full bg-primary border-2 border-white shadow-lg" />
                <div className="absolute -left-1.5 -top-6 w-0 h-0 border-l-[6px] border-r-[6px] border-b-[10px] border-l-transparent border-r-transparent border-b-red-600" />
              </div>
            </div>
            <p className="mt-2 text-center text-xs text-fg-muted">Bấm vào tên khu vực để đi tới đó · chấm đỏ là vị trí của bạn</p>
          </div>
        </div>
      )}

      {/* BẢNG ẢNH THẬT (kiểu SIT: cảnh 3D bên trái bị làm mờ, bảng trắng bên phải) */}
      {selected && (
        <div className="fixed inset-0 z-40 flex">
          <div className="hidden md:block flex-1 backdrop-blur-md bg-white/10" onClick={() => setSelected(null)} />
          <div className="w-full md:w-[46%] md:min-w-[520px] h-full bg-surface shadow-2xl overflow-y-auto animate-[slideIn_.35s_ease-out]">
            <div className="relative">
              <img src={photos[photoIdx]?.url} alt={photos[photoIdx]?.title} className="w-full aspect-[4/3] object-cover" />
              <button onClick={() => setSelected(null)} className="absolute top-4 right-4 w-11 h-11 rounded-full bg-surface shadow-lg flex items-center justify-center" aria-label="Đóng"><X className="w-5 h-5" /></button>
              {photos.length > 1 && (
                <>
                  <button onClick={() => setPhotoIdx((i) => (i - 1 + photos.length) % photos.length)} className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-surface/90 shadow flex items-center justify-center" aria-label="Ảnh trước"><ChevronLeft className="w-5 h-5" /></button>
                  <button onClick={() => setPhotoIdx((i) => (i + 1) % photos.length)} className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-surface/90 shadow flex items-center justify-center" aria-label="Ảnh sau"><ChevronRight className="w-5 h-5" /></button>
                </>
              )}
            </div>
            <div className="flex gap-2 px-6 md:px-10 pt-4">
              {photos.map((p, i) => (
                <button key={p.url} onClick={() => setPhotoIdx(i)} className={`w-16 h-12 rounded-lg overflow-hidden ring-2 ${i === photoIdx ? 'ring-primary' : 'ring-transparent opacity-70 hover:opacity-100'}`}>
                  <img src={p.url} alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
            <div className="px-6 md:px-10 py-6">
              <p className="text-xs font-bold uppercase tracking-wider text-primary-strong mb-2">{selected.category}</p>
              <h2 className="text-3xl md:text-4xl font-extrabold text-fg leading-tight mb-4">{selected.name}</h2>
              <p className="text-base md:text-lg text-fg-secondary leading-relaxed">{selected.description}</p>
              <div className="grid grid-cols-2 gap-3 mt-8">
                <button onClick={() => setSelected(null)} className="py-4 rounded-card bg-surface border-2 border-line font-extrabold uppercase text-fg hover:bg-surface-hover">Quay lại</button>
                <button onClick={() => open360(selected.id)} className="py-4 rounded-card bg-primary font-extrabold uppercase text-white hover:bg-primary-hover shadow-lg shadow-primary/30">Xem ảnh 360°</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
