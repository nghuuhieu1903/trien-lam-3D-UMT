'use client';

/*
 * TOUR 3D HOẠT HÌNH GHÉP TỪ FILE PHÒNG VÀ BỐ CỤC
 * - Vỏ tầng lấy từ public/floors/<id>/shell.js, phòng từ public/rooms/<id>.js, vị trí phòng từ layout.json
 *   (xem lib/world/assembleFloor.js). Đơn vị trong cảnh là mét chơi.
 * - Đi lại bằng WASD / phím mũi tên (Shift để chạy), kéo chuột để xoay camera (góc nhất: nhìn quanh), cuộn để zoom,
 *   click xuống sàn để đi tới chỗ đó. Điện thoại: cần điều khiển ảo góc dưới trái.
 * - Điểm tham quan (ảnh 360°) đặt ở chỗ đứng của phòng có roomId tương ứng trên tầng này.
 *   Điểm thông tin trong phòng (assembly.points) là quả cầu sáng nhỏ, tên chỉ hiện khi đứng gần.
 *   Bấm vào (hoặc đứng gần rồi nhấn E) → bảng thông tin.
 * - Ghế ngồi xem (assembly.seats, ví dụ hội trường lầu 9): đứng ở lối đi cạnh ghế nhấn E "Ngồi xuống" → camera
 *   ở tầm mắt người ngồi, nhìn màn hình lớn, nhân vật ẩn đi; E / Esc / phím di chuyển → đứng dậy ở lối đi.
 * - Góc nhìn thứ nhất (nút tròn góc phải hoặc phím V, nhớ trong localStorage): camera ở tầm mắt 1,6 m, nhân vật ẩn,
 *   kéo để nhìn quanh (lib/world/viewMode.js). Ngồi ghế thì camera ghế thắng; chọn nhân vật thì tạm về khung góc ba.
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { TOUR_DATA, getNodeFrom, getNodeThumb, getPhotos, resolveTourData } from '@/data/tourData';
import { browserStorage, clipRole, findCharacter, hasCharacter, isFbxUrl, readSavedCharacterId, removeRootDrift, saveCharacterId } from '@/lib/world/characters';
import { tokenHex } from '@/lib/tokens';
import { createRoomCtx } from '@/lib/rooms/ctx';
import { disposeTree } from '@/lib/rooms/dispose';
import { LOOK, applyRenderLook, lookLights, resolveEnvironmentLook } from '@/lib/world/renderLook';
import { loadPiece, instantiatePiece, applyOverride, fetchUnityOverrides, fetchUnityRoomOverrides, withUnityGlbOverride, roomUrl, shellUrl } from '@/lib/rooms/loader';
import { loadUnityExteriorGlb, setExteriorOverheadCutaway } from '@/lib/rooms/unityGlb';
import { resolvedTexts } from '@/lib/rooms/text';
import { assembleFloor } from '@/lib/world/assembleFloor';
import { fetchPublicData } from '@/lib/data/client';
import { normalizeLayout, normalizeSite } from '@/lib/data/schema';
import { getDraft, getSession } from '@/lib/admin/api';
import { createExhibitManager } from '@/lib/world/exhibits';
import { buildElevatorCabin, createElevatorMachine, inRect, withTimeout } from '@/lib/world/elevator';
import { nearestSeat, seatView } from '@/lib/world/seats';
import { PLAYER_CLEARANCE } from '@/lib/world/player';
import { FIRST_PERSON, FIRST_PERSON_NEAR, THIRD_CAM_DEFAULT, THIRD_DIST_RANGE, THIRD_PERSON, THIRD_PERSON_NEAR, THIRD_PITCH_RANGE, VIEW_STORAGE_KEY, cameraMode, clampThirdCamY, dragLook, firstPersonPose, isFirstPerson, markerFade, playerVisible, readViewMode, saveViewMode, toggleViewMode } from '@/lib/world/viewMode';
import { NO_CUT, applyCutaway, cameraFits, floorCuts } from '@/lib/world/cutaway';
import { doorLocal } from '@/lib/rooms/contract';
import { toWorld } from '@/lib/geometry/rect';
import ExhibitPanel from '@/components/world/ExhibitPanel';
import { sendAnalyticsHit } from '@/lib/data/visitorClient';
import ElevatorPanel, { playTing } from '@/components/world/ElevatorPanel';
import FloorMap, { buildFloorMapData, clampedPct, makeMapProjection } from '@/components/world/FloorMap';
import PerfOverlay from '@/components/world/PerfOverlay';
import HelpCenter from '@/components/help/HelpCenter';
import { TOUR_HELP } from '@/data/helpContent';
import { createKeyState, joystickVector } from '@/lib/world/input';
import { LICENSE_INFO, copyrightLine } from '@/lib/license';
import { isTypingTarget, perfForcedByUrl, readPerfPref, savePerfPref } from '@/lib/world/perfStats';
import { Map as MapIcon, Menu, X, Eye, ChevronLeft, ChevronRight, Check, UserRound, Volume2, VolumeX, Armchair, ScanEye, PersonStanding, Compass, Pause, Play, SkipBack, SkipForward, BookOpen, CircleHelp } from 'lucide-react';

// Màu chính của cảnh 3D – đọc từ design token (design/tokens.json) lúc khởi tạo, giá trị dưới là dự phòng
const COLORS = { navy: '#1E376C', red: '#ED1B30', grass: '#9fd36b' };
const loadSceneColors = () => {
  Object.assign(COLORS, {
    navy: tokenHex('brand', COLORS.navy),
    red: tokenHex('primary', COLORS.red),
    grass: tokenHex('scene-grass', COLORS.grass),
    wall: tokenHex('scene-wall', COLORS.wall),
  });
};

let hintShown = false; // bảng hướng dẫn điều khiển chỉ hiện ở lần vào đầu tiên
let soundMuted = false; // nút tắt tiếng, giữ trong lượt xem này
const DEFAULT_CHARACTERS = TOUR_DATA.characters ?? [];
let chosenCharacterId = null; // lựa chọn trong lượt xem này, phòng khi trình duyệt chặn localStorage
const rememberedCharacterId = () => chosenCharacterId ?? readSavedCharacterId(browserStorage());
let chosenViewMode = null; // góc nhìn đã chọn trong lượt xem này, phòng khi trình duyệt chặn localStorage
const rememberedViewMode = () => chosenViewMode ?? readViewMode(browserStorage());
const hasStoredViewMode = () => {
  try {
    const v = browserStorage()?.getItem(VIEW_STORAGE_KEY);
    return v === THIRD_PERSON || v === FIRST_PERSON;
  } catch {
    return false;
  }
};
const SPAWN_VIEW = { rot: Math.PI / 2, camYaw: -Math.PI / 2 }; // đứng ở lối vào, nhìn về phía Đông
const LABEL_RANGE = 14; // tên điểm thông tin chỉ hiện trong bán kính này
const POINT_RANGE = 2.6; // đứng cách chỗ đứng của điểm trong bán kính này thì gợi ý mở điểm thông tin
const MOVE_KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
// Nhìn kiểu nhà búp bê: mỗi phòng / khung tầng có mặt cắt riêng ngay dưới trần của nó, bật khi camera cao hơn
// (lib/world/cutaway.js). Mỗi phòng dựng với ctx riêng nên không dùng chung vật liệu với mảnh khác.

/* ---------------- Tiện ích hình học ---------------- */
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
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, toneMapped: false })); // nhãn giữ trắng / xanh UMT đúng màu
  const hWorld = 0.55 * size;
  s.scale.set((hWorld * w) / h, hWorld, 1);
  s.userData.hBase = hWorld; s.userData.aspect = w / h;
  return s;
};

const LABEL_MAX_PX = 32; // nhãn không cao quá mức này trên màn hình
const LABEL_MAX_W = 0.35; // và không rộng quá tỉ lệ này của khung nhìn
const LABEL_MIN_DIST = 2.5; // camera gần hơn thì ẩn nhãn
const _lp = new THREE.Vector3();
/** Co nhãn theo khoảng cách camera để cỡ trên màn hình luôn nằm trong giới hạn; trả về false nếu phải ẩn */
const fitLabel = (label, camera, vw, vh) => {
  label.getWorldPosition(_lp);
  const d = _lp.distanceTo(camera.position);
  if (d < LABEL_MIN_DIST) return false;
  const worldPerPx = (2 * d * Math.tan((camera.fov * Math.PI) / 360)) / vh;
  const { hBase, aspect } = label.userData;
  const h = Math.min(hBase, LABEL_MAX_PX * worldPerPx, (LABEL_MAX_W * vw * worldPerPx) / aspect);
  label.scale.set(h * aspect, h, 1);
  return true;
};

const shortTitle = (t) => (t.length > 34 ? `${t.slice(0, 33).trimEnd()}…` : t);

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

/* ---------------- Môi trường quanh toà nhà ---------------- */
// Đèn, cỏ, cây, mây gắn vào root của tầng (huỷ cùng tầng); bầu trời + sương mù trả về để gắn vào scene sau
function buildEnvironment(root, toon, outline, envLook = resolveEnvironmentLook(null), { skipLandscape = false } = {}) {
  const add = (m) => { m.castShadow = true; m.receiveShadow = true; root.add(m); return m; };
  const cx = outline.reduce((a, p) => a + p[0], 0) / outline.length;
  const cz = outline.reduce((a, p) => a + p[1], 0) / outline.length;

  // Bầu trời + sương mù
  const sky = document.createElement('canvas'); sky.width = 2; sky.height = 256;
  const sctx = sky.getContext('2d'); const sg = sctx.createLinearGradient(0, 0, 0, 256);
  const [skyTop, skyMid, skyBottom] = envLook.skyStops;
  sg.addColorStop(0, skyTop); sg.addColorStop(0.6, skyMid); sg.addColorStop(1, skyBottom);
  sctx.fillStyle = sg; sctx.fillRect(0, 0, 2, 256);
  const skyTex = new THREE.CanvasTexture(sky); skyTex.colorSpace = THREE.SRGBColorSpace;
  const fog = new THREE.Fog(envLook.fogColor, 70, 170);

  // Ánh sáng
  root.add(new THREE.HemisphereLight('#e8f6ff', envLook.hemiGround, envLook.hemi));
  const sun = new THREE.DirectionalLight(envLook.sunColor, envLook.sun);
  sun.position.set(cx - 30, 55, cz - 25);
  sun.target.position.set(cx, 0, cz);
  root.add(sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 62, bottom: -62, near: 1, far: 160 });
  sun.shadow.bias = -0.0005;
  sun.shadow.camera.updateProjectionMatrix();
  root.add(sun);

  let s = 42; const rnd = () => ((s = (s * 9301 + 49297) % 233280) / 233280);
  if (!skipLandscape) {
    // Cỏ bên ngoài
    const ground = new THREE.Mesh(new THREE.CircleGeometry(180, 48), toon(COLORS.grass));
    ground.rotation.x = -Math.PI / 2; ground.position.set(cx, -0.05, cz); ground.receiveShadow = true; root.add(ground);

    // Cây bên ngoài (tăng độ mịn tán và thân cây nhìn qua vách kính)
    const tree = (x, z, sc) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18 * sc, 0.25 * sc, 1.6 * sc, 12), toon('#8b5a2b')); trunk.position.set(x, 0.8 * sc, z); add(trunk);
      const col = ['#3fa34d', '#5cb85c', '#2e8b57', '#f39c34', '#e8743b'][Math.floor(rnd() * 5)];
      const crown = new THREE.Mesh(rnd() > 0.35 ? new THREE.IcosahedronGeometry(1.3 * sc, 1) : new THREE.ConeGeometry(1.2 * sc, 2.8 * sc, 14), toon(col));
      crown.position.set(x, 2.4 * sc, z); add(crown);
    };
    for (let i = 0; i < outline.length; i++) {
      const a = outline[i], b = outline[(i + 1) % outline.length]; const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      let nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; const mx = (a[0] + b[0]) / 2, mz = (a[1] + b[1]) / 2;
      if ((mx - cx) * nx + (mz - cz) * nz < 0) { nx = -nx; nz = -nz; } // hướng ra ngoài
      const n = Math.max(1, Math.floor(L / 6));
      for (let k = 0; k < n; k++) {
        const f = (k + 0.5) / n, d = 4 + rnd() * 7;
        const x = a[0] + (b[0] - a[0]) * f + nx * d, z = a[1] + (b[1] - a[1]) * f + nz * d;
        if (!pointInPoly(x, z, outline)) tree(x, z, 0.9 + rnd() * 0.6);
      }
    }
    for (let i = 0; i < 70; i++) { const a = rnd() * Math.PI * 2, r = 70 + rnd() * 50; tree(cx + Math.cos(a) * r, cz + Math.sin(a) * r, 1 + rnd() * 0.8); }
  }

  // Mây
  const clouds = [];
  for (let i = 0; i < 10; i++) {
    const g = new THREE.Group();
    for (let k = 0; k < 4; k++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(2 + rnd() * 2, 1), toon('#ffffff')); m.position.set(k * 2.4 - 3.6, rnd() * 1.2, rnd() * 1.5); g.add(m); }
    const a = rnd() * Math.PI * 2, r = 60 + rnd() * 60; g.position.set(cx + Math.cos(a) * r, 28 + rnd() * 12, cz + Math.sin(a) * r);
    root.add(g); clouds.push(g);
  }
  return { clouds, sky: skyTex, fog };
}

/** Điểm tham quan: vòng sáng trên sàn + quả cầu trắng phát sáng + tên */
function buildSpots(parent, placed) {
  return placed.map(({ node, x, z }) => {
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.75, 0.98, 40), new THREE.MeshBasicMaterial({ color: '#53C8E9', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false }));
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: getGlowTexture(), depthWrite: false, transparent: true , toneMapped: false }));
    glow.position.y = 1.9; glow.scale.set(1.5, 1.5, 1); g.add(glow);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: getGlowTexture(), depthWrite: false, transparent: true, opacity: 0.35 , toneMapped: false }));
    halo.position.y = 1.9; g.add(halo);
    const label = makeLabel(node.name, { size: 0.9, border: COLORS.navy }); label.position.y = 3.0; g.add(label);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(1.1, 12, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hit.position.y = 1.6; hit.userData.target = `node:${node.id}`; g.add(hit);
    parent.add(g);
    return { target: `node:${node.id}`, node, x, z, group: g, ring, glow, halo, hit, label };
  });
}

/** Điểm thông tin trong phòng: quả cầu sáng nhỏ; tên chỉ tạo và hiện khi người chơi ở gần */
function buildInfoPoints(parent, points) {
  return points.map((p, i) => {
    const { x, y, z, standX, standZ } = p.world;
    const g = new THREE.Group(); g.position.set(x, 0, z);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: getGlowTexture(), depthWrite: false, transparent: true , toneMapped: false }));
    glow.position.y = y; glow.scale.set(0.7, 0.7, 1); g.add(glow);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: getGlowTexture(), depthWrite: false, transparent: true, opacity: 0.3 , toneMapped: false }));
    halo.position.y = y; g.add(halo);
    const hit = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 6), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
    hit.position.y = y; hit.userData.target = `point:${i}`; g.add(hit);
    parent.add(g);
    return { target: `point:${i}`, x, y, z, standX, standZ, group: g, glow, halo, hit, title: p.point.title, label: null };
  });
}

/** Nhân vật linh vật hoạt hình (áo đỏ UMT) */
function buildPlayer(toon) {
  const g = new THREE.Group();
  const skin = toon('#f2c49b'), shirt = toon(COLORS.red), pants = toon('#26324d'), hair = toon('#3b2416');
  const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.36, 0.5, 8, 20), shirt); body.position.y = 1.05; g.add(body);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 28, 20), skin); head.position.y = 1.78; g.add(head);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.38, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), hair); cap.position.y = 1.82; cap.rotation.x = -0.25; g.add(cap);
  [-0.13, 0.13].forEach((dx) => { const eye = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 10), toon('#111111')); eye.position.set(dx, 1.8, 0.32); g.add(eye); });
  [-0.36, 0.36].forEach((dx) => { const ear = new THREE.Mesh(new THREE.SphereGeometry(0.09, 12, 10), skin); ear.position.set(dx, 1.78, 0); g.add(ear); });
  const bag = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.55, 0.22), toon(COLORS.navy)); bag.position.set(0, 1.1, -0.36); g.add(bag);
  const logo = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.02), toon('#ffffff')); logo.position.set(0, 1.18, 0.37); g.add(logo);
  const limb = (x, y, len, r, mat) => { const pivot = new THREE.Group(); pivot.position.set(x, y, 0); const m = new THREE.Mesh(new THREE.CapsuleGeometry(r, len, 6, 14), mat); m.position.y = -len / 2 - r / 2; pivot.add(m); g.add(pivot); return pivot; };
  const legL = limb(-0.15, 0.62, 0.38, 0.12, pants), legR = limb(0.15, 0.62, 0.38, 0.12, pants);
  const armL = limb(-0.46, 1.32, 0.36, 0.1, shirt), armR = limb(0.46, 1.32, 0.36, 0.1, shirt);
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.45, 32), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.18, depthWrite: false }));
  shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.03; shadow.name = 'shadow'; g.add(shadow);
  return { group: g, legL, legR, armL, armR, body: [body, head, cap] };
}

/** Giải phóng bộ nhớ đồ hoạ của một model đã gỡ khỏi cảnh */
const disposeModel = disposeTree; // texture bề mặt dùng chung giữa các tầng: giữ (lib/rooms/dispose.js)

/** Nạp file nhân vật .glb hoặc .fbx, trả về { scene, animations } qua onLoad */
function loadCharacterFile(url, onLoad, onError) {
  if (isFbxUrl(url)) {
    new FBXLoader().load(url, (object) => onLoad({ scene: object, animations: object.animations }), undefined, onError);
    return;
  }
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder); // đọc được file đã nén bằng gltf-transform (meshopt)
  loader.load(url, onLoad, undefined, onError);
}

/** Khung tầng giả cho trang xem thử: sàn phẳng + tường bao khớp chiều cao phòng, không đọc file nào */
function buildPreviewShell(ctx, size) {
  const half = Math.max(size.w, size.d) / 2 + 8;
  const group = new THREE.Group();
  group.name = 'preview-shell';
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(half * 2, half * 2), ctx.toon('#d9d4c8'));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.02; group.add(floor);
  const wallMat = COLORS.wall
    ? (ctx.mat ? ctx.mat('wallPaint', { color: COLORS.wall }) : ctx.toon(COLORS.wall))
    : (ctx.mat ? ctx.mat('wallPaint') : ctx.toon(COLORS.navy));
  const H = Math.max(5.0, Number(size?.h) || 5.0), T = 0.3;
  [[0, -half, half * 2 + T, T], [0, half, half * 2 + T, T], [-half, 0, T, half * 2], [half, 0, T, half * 2]].forEach(([x, z, w, d]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, H, d), wallMat);
    m.position.set(x, H / 2, z); group.add(m);
  });
  const meta = {
    id: 'preview',
    name: 'Xem thử',
    height: H,
    ceilingHeight: H,
    walkable: [[-half, -half], [half, -half], [half, half], [-half, half]],
    elevators: [],
    anchors: { entrance: { x: 0, z: -half + 2 } },
    frames: [],
  };
  return { group, colliders: [], meta, errors: [], warnings: [], isPlaceholder: false };
}

/** Tầng xem thử: khung giả + đúng một phòng tại gốc, không dùng dữ liệu máy chủ */
async function loadPreviewFloor(roomId) {
  const ctx = { ...createRoomCtx(THREE), shellScale: 1 };
  const [rawPiece, unityOverrides] = await Promise.all([
    loadPiece(roomUrl(roomId), { expectedId: roomId }),
    fetchUnityRoomOverrides(),
  ]);
  let piece = rawPiece;
  if (unityOverrides[roomId]?.url) {
    piece = await withUnityGlbOverride(THREE, piece, unityOverrides[roomId].url);
  }
  if (!piece.ok) console.warn(`Phòng ${roomId} dùng hộp giữ chỗ:`, piece.errors);
  const room = instantiatePiece(THREE, { ...createRoomCtx(THREE), shellScale: 1 }, piece, { id: roomId });
  const shell = buildPreviewShell(ctx, room.meta.size);
  const floorLayout = { shellScale: 1, rooms: [{ id: roomId, x: 0, z: 0, rot: 0 }], connections: [] };
  const assembly = assembleFloor(THREE, ctx, { floorId: 'preview', shell, rooms: { [roomId]: room }, floorLayout });
  const cuts = pieceCuts({ shell, rooms: { [roomId]: room }, floorLayout });
  return { floorId: 'preview', floor: null, site: null, ctx, assembly, cuts, floorLayout, exhibits: { frames: {} }, images: { items: {} }, roomMeta: room.meta, roomRects: [] };
}

/** Mặt cắt của từng mảnh trên tầng: { key, height, rect, group, meta } (group: cây hình của mảnh để gắn mặt cắt) */
function pieceCuts({ shell, rooms, floorLayout }) {
  return floorCuts({ shell, rooms, floorLayout }).map((c) => {
    const piece = c.key === 'shell' ? shell : rooms[c.key];
    return { ...c, group: piece.group, meta: piece.meta };
  });
}

/** Dữ liệu công khai; ở chế độ nháp và đã đăng nhập thì thay site + bố cục bằng bản nháp */
async function loadTourData(draft) {
  const pub = await fetchPublicData();
  if (!draft) return pub;
  try {
    const session = await getSession();
    if (!session?.loggedIn) return pub;
    const d = await getDraft();
    return { ...pub, site: normalizeSite(d.site), layout: normalizeLayout(d.layout), isDraft: true };
  } catch (e) {
    console.warn('Không đọc được bản nháp, dùng dữ liệu công khai:', e);
    return pub;
  }
}

const LOAD_TIMEOUT_MS = 25000; // nạp tầng mới quá thời gian này thì báo lỗi, mở lại cửa ở tầng cũ
// ?debug=1&loadTimeout=<ms>: rút ngắn cho kiểm tra tự động
const loadTimeoutMs = () => {
  const q = new URLSearchParams(window.location.search);
  const ms = Number(q.get('loadTimeout'));
  return q.has('debug') && ms > 0 ? ms : LOAD_TIMEOUT_MS;
};
const LOAD_ERROR = 'Không tải được mô hình tầng. Vui lòng thử lại.';
const WEBGL_ERROR = 'Trình duyệt đang tắt WebGL hoặc không hỗ trợ đồ hoạ 3D.';
const loadFailures = new Map(); // mã tầng → số lần nạp lỗi / quá giờ (để thêm ?retry=n)

/**
 * Nạp dữ liệu, khung tầng và các phòng rồi ghép thành một tầng.
 * retry > 0: lần thử lại sau lỗi / quá giờ – trình duyệt nhớ cả lần import() thất bại hay đang treo,
 * nên thêm ?retry=n để tải lại thật.
 */
async function loadFloor(floorId, draft, { retry = 0 } = {}) {
  const [{ site, layout, exhibits, images, isDraft }, { rooms: unityRooms, shells: unityShells, exterior: unityExterior }] = await Promise.all([
    loadTourData(draft),
    fetchUnityOverrides(),
  ]);
  const spawnFloorId = site.settings?.spawn?.floorId;
  const fallbackFloor = spawnFloorId && Object.hasOwn(layout.floors, String(spawnFloorId))
    ? String(spawnFloorId)
    : String(site.startFloor);
  // Mã tầng lạ (ví dụ ?floor= sai, kể cả tên thuộc tính kế thừa như "constructor") thì về tầng xuất phát.
  const fid = floorId != null && Object.hasOwn(layout.floors, String(floorId)) ? String(floorId) : fallbackFloor;
  const floorLayout = Object.hasOwn(layout.floors, fid) ? layout.floors[fid] : null;
  if (!floorLayout) throw new Error(`Không có bố cục cho tầng ${fid}`);
  const floor = site.floors.find((f) => f.id === fid);
  const ctx = { ...createRoomCtx(THREE), shellScale: floorLayout.shellScale };
  const shellId = floor?.shell ?? fid;
  // Chỉnh sửa phòng / sảnh trong trang quản trị (layout.roomOverrides / shellOverrides): bản xuất bản, hoặc bản nháp
  // khi ?draft=1 – cùng nguồn với bố cục.
  let shellPiece = applyOverride(
    await loadPiece(shellUrl(shellId) + (retry ? `?retry=${retry}` : ''), { isShell: true }),
    layout.shellOverrides?.[fid],
    { isShell: true },
  );
  if (unityShells[fid]?.url) {
    shellPiece = await withUnityGlbOverride(THREE, shellPiece, unityShells[fid].url, {
      allowShell: true,
      shellScale: floorLayout.shellScale ?? 1,
    });
  }
  if (!shellPiece.ok) throw new Error(shellPiece.errors.join('; '));
  const rooms = {};
  await Promise.all(floorLayout.rooms.map(async (pl) => {
    let piece = applyOverride(await loadPiece(roomUrl(pl.id) + (retry ? `?retry=${retry}` : ''), { expectedId: pl.id }), layout.roomOverrides?.[pl.id], { expectedId: pl.id });
    if (unityRooms[pl.id]?.url) {
      piece = await withUnityGlbOverride(THREE, piece, unityRooms[pl.id].url);
    }
    if (piece.overrideErrors) console.warn(`Phòng ${pl.id}: bỏ qua chỉnh sửa`, piece.overrideErrors);
    if (!piece.ok) console.warn(`Phòng ${pl.id} dùng hộp giữ chỗ:`, piece.errors);
    // ctx riêng cho mỗi phòng: vật liệu ctx.toon dùng chung theo màu chỉ trong phòng đó, mặt cắt riêng của phòng
    // không lan sang phòng khác / khung tầng
    rooms[pl.id] = instantiatePiece(THREE, { ...createRoomCtx(THREE), shellScale: floorLayout.shellScale }, piece, { id: pl.id });
  }));
  const shell = instantiatePiece(THREE, ctx, shellPiece, { id: shellId });
  if (shell.isPlaceholder) throw new Error(shell.errors.join('; '));
  const assembly = assembleFloor(THREE, ctx, { floorId: fid, shell, rooms, floorLayout });
  if (assembly.issues.length) console.warn(`Tầng ${fid}: bố cục có vấn đề`, assembly.issues);
  // khung phòng trên bản đồ (kích thước thật lấy từ meta của phòng)
  const roomRects = floorLayout.rooms
    .map((pl) => ({ pl, m: rooms[pl.id]?.meta }))
    .filter(({ m }) => m?.size)
    .map(({ pl, m }) => ({ id: pl.id, name: m.name ?? pl.id, x: pl.x, z: pl.z, rot: pl.rot || 0, w: m.size.w, d: m.size.d }));
  let exteriorGroup = null;
  if (fid === '1' && unityExterior) {
    const extEntry = unityExterior['umt-campus-exterior'] || Object.values(unityExterior)[0];
    if (extEntry?.url) {
      const extRes = await loadUnityExteriorGlb(THREE, extEntry.url);
      if (extRes.ok) exteriorGroup = extRes.group;
      else console.warn(extRes.error);
    }
  }
  const cuts = pieceCuts({ shell, rooms, floorLayout });
  return { floorId: fid, floor: floor ?? null, site, ctx, assembly, cuts, floorLayout, exhibits, images, roomRects, exteriorGroup, isDraft: !!isDraft };
}

/* ======================================================================= */

const FACING_ROT = { N: Math.PI, E: Math.PI / 2, S: 0, W: -Math.PI / 2 }; // hướng nhìn của người chơi theo spawn.facing

export default function CampusWorld3D({ onOpen360, playerStateRef, floorId, previewRoomId, draft = false, portalOpen = false, onOpenPortal = null }) {
  const preview = !!previewRoomId;
  const portalOpenRef = useRef(portalOpen);
  portalOpenRef.current = portalOpen;
  const mountRef = useRef(null);
  const apiRef = useRef({}); // hàm điều khiển thế giới 3D cho phần giao diện gọi (teleport…)
  const pausedRef = useRef(false);
  const perfFrameRef = useRef(null); // hàm đếm khung hình, chỉ có khi bảng FPS đang hiện
  const perfInfoRef = useRef(null); // renderer.info
  const [showPerf, setShowPerf] = useState(false);
  const pickingRef = useRef(false); // đang mở bảng chọn nhân vật: camera quay ra trước mặt nhân vật
  const joyRef = useRef({ x: 0, y: 0 });
  const resetJoyRef = useRef(null); // nhả cần ảo (gán ở khối cần điều khiển bên dưới)
  const nearbyRef = useRef(null);
  const pointsRef = useRef([]); // assembly.points của tầng đang xem
  const exhibitRef = useRef(null); // createExhibitManager của tầng đang xem

  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0); // tăng lên để chạy lại toàn bộ khởi tạo (nút Thử lại)
  const [isDraft, setIsDraft] = useState(false); // đang xem bản nháp (đã đăng nhập, ?draft=1)
  const [floorSpots, setFloorSpots] = useState([]); // điểm tham quan trên tầng này: { node, x, z, pct }
  const [selected, setSelected] = useState(null); // node đang mở bảng ảnh thật
  const [selectedPoint, setSelectedPoint] = useState(null); // điểm thông tin đang mở
  const [selectedExhibit, setSelectedExhibit] = useState(null); // ảnh trưng bày đang mở: { image, imageUrl }
  const [photoIdx, setPhotoIdx] = useState(0);
  const [nearby, setNearby] = useState(null); // 'node:<id>' | 'point:<i>' | 'frame:<key>:<id>' | 'seat:<i>'
  const [seated, setSeated] = useState(false); // đang ngồi ghế xem màn hình
  const [showMap, setShowMap] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showHint, setShowHint] = useState(() => !hintShown);
  const [isTouch, setIsTouch] = useState(false);
  const [characterId, setCharacterId] = useState(() => findCharacter(DEFAULT_CHARACTERS, preview ? null : rememberedCharacterId())?.id ?? null);
  // Lần đầu vào thì mời chọn nhân vật; ?debug=1 (kiểm tra tự động) đi thẳng vào tour
  const [showCharacters, setShowCharacters] = useState(() => !preview && DEFAULT_CHARACTERS.length > 0
    && !hasCharacter(DEFAULT_CHARACTERS, rememberedCharacterId()) && !new URLSearchParams(window.location.search).has('debug'));
  const [characterLoading, setCharacterLoading] = useState(false);
  const [characterFailed, setCharacterFailed] = useState(null); // tên nhân vật vừa tải lỗi
  const playerDotRef = useRef(null);
  const [floors, setFloors] = useState([]); // site.floors
  const floorsRef = useRef([]);
  const [tour, setTour] = useState(() => resolveTourData(null));
  const tourRef = useRef(tour);
  const [currentFloor, setCurrentFloor] = useState(null); // mã tầng đang đứng
  const [floorMap, setFloorMap] = useState(null); // dữ liệu vẽ MAP VIEW của tầng đang đứng
  const [inCabin, setInCabin] = useState(false); // đang đứng trong cabin thang máy
  const [travel, setTravel] = useState(null); // tầng thang máy đang đi tới
  const [floorError, setFloorError] = useState(null);
  const [muted, setMuted] = useState(() => soundMuted);
  const mutedRef = useRef(muted);
  const prevMutedRef = useRef(muted);
  const bgmRef = useRef(null);
  const [guidedTour, setGuidedTour] = useState(null); // { active, paused, index, phase, remainingSec } | null
  const guidedRef = useRef({ active: false, paused: false, index: 0, phase: 'idle', dwellLeft: 0, lastSec: -1 });
  const [viewMode, setViewMode] = useState(() => (preview ? THIRD_PERSON : rememberedViewMode()));
  const viewModeRef = useRef(viewMode);
  const firstPerson = isFirstPerson(viewMode);
  const panelOpen = !!selected || !!selectedPoint || !!selectedExhibit || showCharacters || portalOpen;

  useEffect(() => {
    if (portalOpen && showCharacters) {
      setShowCharacters(false);
    }
  }, [portalOpen, showCharacters]);

  const syncGuidedUi = useCallback(() => {
    const g = guidedRef.current;
    if (!g.active) {
      setGuidedTour(null);
      return;
    }
    const sec = Math.max(0, Math.ceil(g.dwellLeft));
    setGuidedTour((prev) => {
      if (
        prev
        && prev.paused === g.paused
        && prev.index === g.index
        && prev.phase === g.phase
        && prev.remainingSec === sec
      ) {
        return prev;
      }
      return { active: true, paused: g.paused, index: g.index, phase: g.phase, remainingSec: sec };
    });
  }, []);

  const openSpot = useCallback((nodeId) => {
    const node = getNodeFrom(tourRef.current, nodeId);
    if (!node) return;
    setPhotoIdx(0);
    setSelectedPoint(null);
    setSelectedExhibit(null);
    setSelected(node);
  }, []);

  const openTarget = useCallback((target) => {
    if (!target) return;
    const [kind, ref] = [target.slice(0, target.indexOf(':')), target.slice(target.indexOf(':') + 1)];
    if (kind === 'node') { openSpot(ref); return; }
    if (kind === 'frame') {
      const [key, frameId] = [ref.slice(0, ref.lastIndexOf(':')), ref.slice(ref.lastIndexOf(':') + 1)];
      const mgr = exhibitRef.current;
      const ex = mgr && mgr.info(mgr.find(key, frameId));
      if (ex) {
        const items = mgr.list?.(key) ?? [];
        const index = Math.max(0, items.findIndex((it) => it.frameId === frameId));
        setSelected(null);
        setSelectedPoint(null);
        setSelectedExhibit({ image: ex.image, imageUrl: ex.url, items, index, imageId: ex.imageId });
      }
      return;
    }
    if (kind === 'seat') { apiRef.current.sit?.(Number(ref)); return; }
    const p = pointsRef.current[Number(ref)];
    if (p) { setSelected(null); setSelectedExhibit(null); setSelectedPoint(p); }
  }, [openSpot]);

  useEffect(() => { pausedRef.current = panelOpen || showMap || showHelp; pickingRef.current = showCharacters && !portalOpen; }, [panelOpen, showMap, showHelp, showCharacters, portalOpen]);
  const currentFloorRef = useRef(currentFloor);
  useEffect(() => { currentFloorRef.current = currentFloor; }, [currentFloor]);
  useEffect(() => {
    if (preview) return undefined;
    sendAnalyticsHit({ event: 'visit', floorId: currentFloorRef.current || undefined });
    const timer = setInterval(() => {
      sendAnalyticsHit({ event: 'heartbeat', floorId: currentFloorRef.current || undefined });
    }, 45000);
    return () => clearInterval(timer);
  }, [preview]);
  useEffect(() => { setIsTouch(Boolean(window.matchMedia?.('(pointer: coarse)')?.matches)); }, []);
  useEffect(() => {
    if (showCharacters) return undefined; // hướng dẫn điều khiển bắt đầu tính giờ sau khi chọn xong nhân vật
    hintShown = true;
    const t = setTimeout(() => setShowHint(false), 9000);
    return () => clearTimeout(t);
  }, [showCharacters]);
  useEffect(() => { if (ready && characterId) apiRef.current.setCharacter?.(characterId); }, [ready, characterId]);
  useEffect(() => { mutedRef.current = muted; soundMuted = muted; }, [muted]);
  useEffect(() => { viewModeRef.current = viewMode; }, [viewMode]);
  useEffect(() => {
    if (!floorError) return undefined;
    const t = setTimeout(() => setFloorError(null), 6000);
    return () => clearTimeout(t);
  }, [floorError]);

  const bgmUrl = !preview && ready ? (tour.audio?.bgmUrl || '') : '';
  const bgmVolume = tour.audio?.volume ?? 0.5;
  const bgmAutoplay = !!tour.audio?.autoplay;
  useEffect(() => {
    if (!bgmUrl) {
      if (bgmRef.current) {
        bgmRef.current.pause();
        bgmRef.current.removeAttribute('src');
        bgmRef.current.load();
        bgmRef.current = null;
      }
      return undefined;
    }
    const audio = new Audio(bgmUrl);
    audio.loop = true;
    audio.volume = Math.min(1, Math.max(0, Number(bgmVolume) || 0));
    audio.muted = mutedRef.current;
    bgmRef.current = audio;

    const tryPlay = () => {
      if (mutedRef.current || !bgmRef.current) return;
      bgmRef.current.play().catch(() => {});
    };
    if (bgmAutoplay && !mutedRef.current) tryPlay();
    const unlock = () => {
      if (bgmAutoplay && !mutedRef.current && bgmRef.current?.paused) tryPlay();
    };
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
      audio.pause();
      audio.removeAttribute('src');
      audio.load();
      if (bgmRef.current === audio) bgmRef.current = null;
    };
  }, [bgmUrl, bgmAutoplay]);

  useEffect(() => {
    const audio = bgmRef.current;
    const wasMuted = prevMutedRef.current;
    prevMutedRef.current = muted;
    if (!audio) return;
    audio.volume = Math.min(1, Math.max(0, Number(bgmVolume) || 0));
    audio.muted = muted;
    if (!muted && audio.paused && (bgmAutoplay || wasMuted)) audio.play().catch(() => {});
  }, [muted, bgmVolume, bgmAutoplay]);

  /* ---------- Khởi tạo three.js ---------- */
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return undefined;

    loadSceneColors(); // lấy màu từ design token trước khi dựng cảnh
    let cancelled = false;
    let teardown = null;
    setReady(false);
    setLoadError(null);

    const start = (first) => {
      setIsDraft(!!first.isDraft);
      setSeated(false);
      const draftData = !!first.isDraft;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(55, container.clientWidth / container.clientHeight, 0.1, 400);
      let renderer;
      try {
        renderer = new THREE.WebGLRenderer({ antialias: true });
      } catch (err) {
        console.error('Không tạo được WebGLRenderer:', err);
        throw Object.assign(new Error('webgl'), { userMessage: WEBGL_ERROR });
      }
      let reqId; // id requestAnimationFrame của vòng lặp (dọn được cả khi start() ném giữa chừng)
      let detachInput = null; // gỡ listener bàn phím / mất focus (gán sau khi đăng ký)
      let disposed = false; // cờ "đã huỷ": kết quả async muộn (nhân vật, tầng mới) không được gắn vào cảnh đã chết
      let disposeLook = null; // gán sau applyRenderLook
      const disposeTree = (root) => {
        disposeModel(root);
        root.traverse((o) => { if (o.isLight) o.dispose?.(); });
      };
      // Dọn tạm, gán ngay khi có renderer: start() ném ở bất kỳ bước nào sau đây thì chỗ gọi dùng teardown này;
      // cuối start() nó được thay bằng bản đầy đủ.
      teardown = () => {
        disposed = true;
        detachInput?.();
        cancelAnimationFrame(reqId);
        disposeTree(scene);
        perfInfoRef.current = null;
        disposeLook?.();
        renderer.dispose();
        if (container.contains(renderer.domElement)) container.removeChild(renderer.domElement);
      };
      const gfx = first.site?.settings?.graphics;
      const isCoarsePointer = window.matchMedia?.('(pointer: coarse)').matches;
      const mobileCap = Math.min(2, Math.max(1, Number(gfx?.maxDprMobile) || 2));
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isCoarsePointer ? mobileCap : 2));
      renderer.setSize(container.clientWidth, container.clientHeight);
      renderer.shadowMap.enabled = gfx?.shadowsEnabled !== false;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.localClippingEnabled = true;
      const firstLook = resolveEnvironmentLook(first.site?.settings?.environment);
      disposeLook = applyRenderLook(THREE, renderer, scene, {
        exposure: firstLook.exposure,
        envIntensity: firstLook.envIntensity,
      }); // tone mapping + phản chiếu môi trường (vật liệu PBR)
      container.appendChild(renderer.domElement);
      perfInfoRef.current = renderer.info;
      const camTarget = new THREE.Vector3();

      // Bộ vật liệu riêng cho người chơi: ctx.toon dùng chung vật liệu theo màu với phòng,
      // nếu dùng chung thì mặt cắt trần sẽ cắt luôn nhân vật, và huỷ tầng cũ sẽ huỷ luôn vật liệu của nhân vật.
      const { toon } = createRoomCtx(THREE);
      const player = buildPlayer(toon);
      scene.add(player.group);

      /* --- Tầng đang đứng: mọi thứ gắn với một tầng nằm trong `fv`, huỷ được khi đổi tầng --- */
      // Dựng xong toàn bộ tầng mới rồi mới gắn vào cảnh: dựng lỗi thì dọn phần đã dựng, ném lỗi, cảnh không đổi.
      const mountFloor = (result, machine = null) => {
        const { assembly, floorLayout, exhibits, images } = result;
        const root = new THREE.Group(); // cảnh ngoài trời, điểm tham quan, điểm thông tin (vật liệu riêng của tầng)
        root.name = 'floor-extras';
        let env = null;
        let exhibitMgr = null;
        let built;
        try {
          glowTex = null; // tầng mới có ảnh phát sáng riêng, huỷ cùng tầng
          const label = result.floor?.label ?? result.floorId;
          // Mặt cắt riêng cho từng mảnh (khung tầng, mỗi phòng). Cabin thang máy cao 3 m, không mái: không cắt
          // (dựng với ctx riêng nên không dùng chung vật liệu với khung tầng).
          const claimed = new WeakMap();
          const cuts = (result.cuts ?? []).map((c) => {
            const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), c.height);
            applyCutaway(c.group, plane, claimed);
            return { ...c, plane };
          });
          const cabins = preview ? [] : assembly.elevators.map((e) => buildElevatorCabin(THREE, createRoomCtx(THREE), { ...e, label }));
          cabins.forEach((c) => assembly.group.add(c.group));
          assembly.group.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
          const envLook = resolveEnvironmentLook((result.site ?? first.site)?.settings?.environment);
          renderer.toneMappingExposure = envLook.exposure;
          if (scene.environment) scene.environmentIntensity = envLook.envIntensity;
          env = buildEnvironment(root, createRoomCtx(THREE).toon, assembly.walkable, envLook, { skipLandscape: Boolean(result.exteriorGroup) });
          if (result.exteriorGroup) {
            root.add(result.exteriorGroup);
            setExteriorOverheadCutaway(result.exteriorGroup, camera.position.y > (assembly.ceilingHeight ?? 5) - 0.25);
          }
          const proj = makeMapProjection(floorLayout.plan, assembly.walkable);
          const toPct = clampedPct(proj);
          const activeTour = result.site ? resolveTourData(result.site) : tourRef.current;
          const placedNodes = activeTour.nodes
            .filter((n) => n.roomId && assembly.roomSpawns[n.roomId])
            .map((node) => ({ node, x: assembly.roomSpawns[node.roomId].x, z: assembly.roomSpawns[node.roomId].z }));
          const spots = buildSpots(root, placedNodes);
          const infoPoints = buildInfoPoints(root, assembly.points);
          exhibitMgr = createExhibitManager(THREE, { frames: assembly.frames, exhibits, images });
          const machines = cabins.map((_, i) => (i === 0 && machine) || createElevatorMachine());
          built = {
            view: {
              floorId: result.floorId, floorLayout, assembly, root, env, exteriorGroup: result.exteriorGroup || null, spots, infoPoints, exhibitMgr, toPct, cuts,
              cabins, machines, virtual: cabins.length ? null : machine, // virtual: tầng không có cabin vẫn đi "thang máy" được
              walkable: assembly.walkable, anchors: assembly.anchors, roomSpawns: assembly.roomSpawns, seats: assembly.seats,
              segments: [...assembly.segments, ...cabins.flatMap((c) => c.colliders)],
              hitTargets: [...spots.map((s) => s.hit), ...infoPoints.map((p) => p.hit)],
              updaters: [...assembly.updaters],
            },
            floorSpots: placedNodes.map((p) => ({ ...p, pct: toPct(p.x, p.z) })),
            map: buildFloorMapData(proj, { walkable: assembly.walkable, rooms: result.roomRects ?? [], frames: assembly.frames, elevators: assembly.elevators }),
          };
        } catch (err) {
          exhibitMgr?.dispose();
          disposeTree(assembly.group);
          disposeTree(root);
          env?.sky.dispose();
          throw err;
        }
        // Gắn vào cảnh + cập nhật giao diện (không còn bước nào có thể lỗi)
        scene.add(assembly.group);
        scene.add(root);
        scene.background = env.sky;
        scene.fog = env.fog;
        pointsRef.current = assembly.points;
        exhibitRef.current = built.view.exhibitMgr;
        setFloorSpots(built.floorSpots);
        setFloorMap(built.map);
        setCurrentFloor(result.floorId);
        if (result.site) {
          floorsRef.current = result.site.floors;
          setFloors(result.site.floors);
          const nextTour = resolveTourData(result.site);
          tourRef.current = nextTour;
          setTour(nextTour);
        }
        return built.view;
      };
      // Gỡ tầng khỏi cảnh và giải phóng bộ nhớ đồ hoạ (hình khối, vật liệu, ảnh, bóng đổ của đèn, bầu trời)
      const unmountFloor = (v) => {
        scene.remove(v.assembly.group);
        scene.remove(v.root);
        v.exhibitMgr.dispose();
        disposeTree(v.assembly.group);
        disposeTree(v.root);
        v.env.sky.dispose();
      };
      let fv = mountFloor(first);
      const firstTour = resolveTourData(first.site);
      if (firstTour.branding?.showControlsHint === false) setShowHint(false);
      if (!preview && firstTour.spawn?.defaultViewMode && chosenViewMode == null && !hasStoredViewMode()) {
        const vm = firstTour.spawn.defaultViewMode === FIRST_PERSON ? FIRST_PERSON : THIRD_PERSON;
        viewModeRef.current = vm;
        setViewMode(vm);
      }
      if (!preview) {
        const chars = firstTour.characters ?? [];
        const picked = findCharacter(chars, rememberedCharacterId())?.id ?? null;
        setCharacterId(picked);
        const debugMode = new URLSearchParams(window.location.search).has('debug');
        setShowCharacters(chars.length > 0 && !hasCharacter(chars, rememberedCharacterId()) && !debugMode);
      }
      /* --- Nhân vật khách đã chọn (file GLB/FBX) – chưa tải được thì giữ nhân vật vẽ bằng code --- */
      let characterToken = 0; // chỉ lần chọn mới nhất được đưa lên cảnh
      const mascot = { id: null, mixer: null, actions: {}, current: null, ready: false, model: null, animated: false };
      const playAnim = (name) => {
        const next = mascot.actions[name] ?? mascot.actions.walk ?? mascot.actions.idle;
        if (!next || next === mascot.current) return;
        next.reset().fadeIn(0.25).play();
        mascot.current?.fadeOut(0.25);
        mascot.current = next;
      };
      const showCharacter = (cfg, { scene: inner, animations }) => {
        if (mascot.model) {
          mascot.mixer?.stopAllAction();
          player.group.remove(mascot.model);
          disposeModel(mascot.model);
        }
        // Model có xương: phải cập nhật xương trước, nếu không khung bao tính ra rỗng
        inner.updateMatrixWorld(true);
        inner.traverse((o) => { if (o.isSkinnedMesh) { o.skeleton.update(); o.frustumCulled = false; } });
        // bọc model trong 1 nhóm: nhóm ngoài để nhún/nghiêng khi đi, nhóm trong giữ tỉ lệ và hướng
        const model = new THREE.Group();
        // tự co giãn cho cao đúng cfg.height (m) và đặt chân chạm sàn
        const box = new THREE.Box3().setFromObject(inner);
        const s = (cfg.height ?? 1.8) / Math.max(0.001, box.max.y - box.min.y);
        inner.scale.multiplyScalar(s);
        inner.position.set(-((box.min.x + box.max.x) / 2) * s, -box.min.y * s, -((box.min.z + box.max.z) / 2) * s);
        const turn = new THREE.Group(); // xoay hướng mặt quanh tâm model
        turn.rotation.y = ((cfg.rotationDeg ?? 0) * Math.PI) / 180;
        turn.add(inner); model.add(turn);
        inner.traverse((o) => {
          if (o.isMesh) {
            o.castShadow = true; o.receiveShadow = true;
            if (o.material?.map) o.material.map.anisotropy = 4;
          }
        });
        player.group.children.forEach((c) => { if (c.name !== 'shadow') c.visible = false; });
        player.group.add(model);
        Object.assign(mascot, { id: cfg.id, model, animated: animations.length > 0, actions: {}, current: null, ready: true });
        // gán hoạt cảnh theo tên clip (Idle / Walk / Run – đặt tên trong Blender hoặc Mixamo)
        mascot.mixer = new THREE.AnimationMixer(inner);
        animations.forEach((clip) => {
          removeRootDrift(clip); // nhân vật do vòng lặp game di chuyển, hoạt cảnh chỉ chạy tại chỗ
          const key = clipRole(clip.name);
          if (key && !mascot.actions[key]) mascot.actions[key] = mascot.mixer.clipAction(clip);
        });
        if (!mascot.actions.idle && animations[0]) mascot.actions.idle = mascot.mixer.clipAction(animations[0]);
        playAnim('idle');
      };
      apiRef.current.setCharacter = (id) => {
        const chars = tourRef.current.characters ?? DEFAULT_CHARACTERS;
        const cfg = findCharacter(chars, id);
        const token = ++characterToken;
        if (!cfg || cfg.id === mascot.id) { setCharacterLoading(false); return; }
        setCharacterLoading(true);
        loadCharacterFile(cfg.url, (loaded) => {
          if (disposed || token !== characterToken) { disposeModel(loaded.scene); return; }
          showCharacter(cfg, loaded);
          setCharacterLoading(false);
        }, (err) => {
          console.warn(`Không tải được nhân vật ${cfg.id}:`, err);
          if (disposed || token !== characterToken) return;
          setCharacterLoading(false);
          setCharacterFailed(cfg.name);
          setCharacterId(mascot.id ?? chars[0]?.id ?? null); // quay về nhân vật đang đứng trên cảnh
        });
      };

      // Vị trí xuất phát. Chỗ đứng trước khi mở ảnh 360° chỉ dùng lại nếu đúng tầng đó.
      const saved = playerStateRef?.current?.floorId === fv.floorId ? playerStateRef.current : null;
      const spCfg = !preview && floorId == null ? first.site?.settings?.spawn : null;
      const spawnRoomPos = spCfg?.roomId && fv.roomSpawns[spCfg.roomId] ? fv.roomSpawns[spCfg.roomId] : null;
      const spawn = (preview ? fv.roomSpawns[previewRoomId] : null) ?? spawnRoomPos ?? fv.anchors.entrance ?? { x: 0, z: 0 };
      const hasCustomSpawnView = !preview && floorId == null && spCfg && (spawnRoomPos || (typeof spCfg.yawDeg === 'number' && spCfg.yawDeg !== 0));
      const spawnYawRad = ((spCfg?.yawDeg ?? 0) * Math.PI) / 180;
      const view = preview && first.roomMeta?.spawn
        ? { rot: FACING_ROT[first.roomMeta.spawn.facing] ?? Math.PI, camYaw: (FACING_ROT[first.roomMeta.spawn.facing] ?? Math.PI) + Math.PI }
        : hasCustomSpawnView
          ? { rot: spawnYawRad, camYaw: spawnYawRad + Math.PI }
          : SPAWN_VIEW;
      const state = {
        x: saved?.x ?? spawn.x, z: saved?.z ?? spawn.z, rot: saved?.rot ?? view.rot,
        camYaw: saved?.camYaw ?? view.camYaw, camPitch: THIRD_CAM_DEFAULT.pitch, camDist: THIRD_CAM_DEFAULT.dist,
        lookPitch: 0, // góc ngước / cúi của góc nhìn thứ nhất (hướng ngang dùng chung camYaw)
        target: null, stuck: 0, walk: 0,
      };
      // Đặt người chơi tức thì (camera nhảy theo, không lướt qua nửa tầng)
      const placeAt = (x, z, rot) => {
        Object.assign(state, { x, z, rot, camYaw: rot + Math.PI, lookPitch: 0, target: null });
        const flat0 = Math.cos(state.camPitch) * state.camDist;
        const y0 = clampThirdCamY(1.4 + Math.sin(state.camPitch) * state.camDist, fv.assembly.ceilingHeight);
        camera.position.set(x + Math.sin(state.camYaw) * flat0, y0, z + Math.cos(state.camYaw) * flat0);
        camTarget.set(x, 1.4, z);
      };

      /* --- Ghế ngồi xem: camera ở tầm mắt người ngồi, nhìn theo hướng ghế (vào màn hình lớn), nhân vật ẩn --- */
      let seat = null; // { rec, view } – ghế đang ngồi
      apiRef.current.sit = (i) => {
        const rec = fv.seats[i];
        if (!rec || seat || trip) return;
        seat = { rec, view: seatView(rec.world) };
        state.target = null;
        // nhân vật ẩn khi ngồi (không che màn hình): vòng lặp đặt player.group.visible theo cameraMode
        setSeated(true);
      };
      // đứng dậy ở lối đi cạnh ghế, quay mặt về phía màn hình
      const standUp = () => {
        if (!seat) return;
        const { rec, view } = seat;
        seat = null;
        placeAt(rec.world.standX, rec.world.standZ, view.yaw);
        setSeated(false);
      };
      apiRef.current.standUp = standUp;

      const pushOut = (segs) => {
        for (const [ax, az, bx, bz] of segs) {
          const dx = bx - ax, dz = bz - az, L2 = dx * dx + dz * dz || 1;
          let t = ((state.x - ax) * dx + (state.z - az) * dz) / L2; t = Math.max(0, Math.min(1, t));
          const px = ax + dx * t, pz = az + dz * t; const ex = state.x - px, ez = state.z - pz; const d = Math.hypot(ex, ez);
          if (d < PLAYER_CLEARANCE && d > 1e-6) { const push = PLAYER_CLEARANCE - d; state.x += (ex / d) * push; state.z += (ez / d) * push; }
        }
      };
      const collide = () => {
        for (let it = 0; it < 3; it++) {
          pushOut(fv.segments);
          fv.cabins.forEach((c, i) => { if (fv.machines[i].doorT < 0.9) pushOut([c.doorSegment]); }); // cửa chưa mở hẳn thì chắn
        }
      };

      apiRef.current.teleport = (nodeId) => {
        const s = fv.spots.find((p) => p.node.id === nodeId);
        if (!s) return;
        standUp();
        // đứng lùi ra khỏi điểm một chút về phía giữa tầng, nhìn vào điểm
        const hall = fv.anchors.hall ?? { x: 0, z: 0 };
        const dx = hall.x - s.x, dz = hall.z - s.z, d = Math.hypot(dx, dz) || 1;
        state.x = s.x + (dx / d) * 1.8; state.z = s.z + (dz / d) * 1.8; collide();
        state.rot = Math.atan2(s.x - state.x, s.z - state.z);
        state.camYaw = state.rot + Math.PI; state.lookPitch = 0; state.target = null;
      };

      /* --- Thang máy: chọn tầng → cửa đóng, tầng mới nạp song song, xong thì đổi tầng và mở cửa --- */
      let trip = null; // { id, machine, result, token } – chuyến đang đi
      let tripToken = 0;
      const cabinIndexAt = () => fv.cabins.findIndex((c) => inRect(state.x, state.z, c.insideRect));
      apiRef.current.goFloor = (id) => {
        const fid = String(id);
        if (preview || trip || fid === fv.floorId) return false;
        const f = floorsRef.current.find((x) => x.id === fid);
        if (!f || f.status !== 'open') return false; // tầng 'soon' không đi được
        standUp();
        let machine;
        if (fv.cabins.length) {
          let i = cabinIndexAt();
          if (i < 0) { i = 0; placeAt(fv.cabins[0].stand.x, fv.cabins[0].stand.z, fv.cabins[0].stand.rot); } // chọn từ bản đồ / menu
          machine = fv.machines[i];
        } else {
          machine = fv.virtual ?? (fv.virtual = createElevatorMachine());
        }
        machine.update(0, { inside: true, near: true });
        if (!machine.select(fid)) return false;
        const token = ++tripToken;
        trip = { id: fid, machine, result: null, token };
        setTravel(f);
        setFloorError(null);
        // Tải treo (mạng chập chờn) không được giữ người xem trong cabin mãi: quá LOAD_TIMEOUT_MS thì coi như lỗi.
        withTimeout(loadFloor(fid, draft, { retry: loadFailures.get(fid) ?? 0 }), loadTimeoutMs())
          .then((res) => {
            if (disposed || trip?.token !== token) {
              if (res?.assembly?.group) disposeTree(res.assembly.group);
              return; // chuyến đã huỷ: giải phóng tài nguyên & bỏ kết quả đến muộn
            }
            if (res.floorId !== fid) throw new Error(`Không có bố cục cho tầng ${fid}`);
            trip.result = res;
            machine.arrived();
          })
          .catch((err) => {
            console.error(`Không tải được tầng ${fid}: ${err?.message ?? err}`);
            loadFailures.set(fid, (loadFailures.get(fid) ?? 0) + 1);
            if (disposed || trip?.token !== token) return;
            trip.token = ++tripToken; // kết quả đến muộn của lần tải này sẽ bị bỏ qua
            machine.failed(); // cửa mở lại ở tầng cũ
          });
        return true;
      };
      const onElevatorEvent = (ev, machine) => {
        if (ev === 'loadFailed') { setFloorError('Không tải được tầng, thử lại'); return; }
        if (ev !== 'arrive' || trip?.machine !== machine || !trip.result) return;
        const next = trip.result;
        trip.result = null;
        let nextView;
        try {
          nextView = mountFloor(next, machine); // dựng tầng mới trước, tầng cũ vẫn nguyên
        } catch (err) {
          console.error(`Không dựng được tầng ${next.floorId}: ${err?.message ?? err}`);
          machine.failed(); // cửa mở lại ở tầng cũ
          return;
        }
        unmountFloor(fv);
        fv = nextView;
        const c = fv.cabins[0];
        if (c) placeAt(c.stand.x, c.stand.z, c.stand.rot); // đứng trong cabin, quay mặt ra cửa
        else { const s = fv.anchors.entrance ?? { x: 0, z: 0 }; placeAt(s.x, s.z, SPAWN_VIEW.rot); }
        if (!mutedRef.current) playTing();
      };

      // Chỉ phục vụ kiểm tra tự động (scripts/smoke.mjs), chỉ có khi mở với ?debug=1
      if (new URLSearchParams(window.location.search).has('debug')) {
        window.__umtDebug = {
          room: (id) => fv.floorLayout.rooms.find((r) => r.id === id) ?? null,
          draft: draftData,
          standBeforeFrame: (key, frameId) => {
            const rec = fv.assembly.frames.find((f) => f.key === key && f.frameId === frameId);
            if (!rec) return false;
            if (rec.stand) { // khung xem từ chỗ đứng riêng (màn hình trên sân khấu): đứng đó, nhìn vào khung
              placeAt(rec.stand.x, rec.stand.z, Math.atan2(rec.world.x - rec.stand.x, rec.world.z - rec.stand.z));
              return true;
            }
            const n = new THREE.Vector3(0, 0, 1).applyQuaternion(rec.mesh.getWorldQuaternion(new THREE.Quaternion()));
            state.x = rec.world.x + n.x * 1.6; state.z = rec.world.z + n.z * 1.6;
            state.rot = Math.atan2(-n.x, -n.z); state.camYaw = state.rot + Math.PI; state.target = null;
            return true;
          },
          // đứng trước cửa thang máy (anchors.elevator), nhìn vào cabin
          standAtElevator: () => {
            const c = fv.cabins[0];
            if (!c) return false;
            const a = fv.anchors.elevator ?? { x: c.frontRect.x, z: c.frontRect.z };
            placeAt(a.x, a.z, Math.atan2(c.group.position.x - a.x, c.group.position.z - a.z));
            return true;
          },
          player: () => ({ x: state.x, z: state.z, floorId: fv.floorId, inCabin: cabinIndexAt() >= 0, elevator: fv.machines[0]?.state ?? null, seated: seat?.rec.seatId ?? null }),
          // phòng của tầng đã dựng thật (không phải hộp giữ chỗ, không thiếu file)
          rooms: () => fv.floorLayout.rooms.map((r) => r.id).filter((id) => !fv.assembly.placeholderRooms.includes(id) && !fv.assembly.missingRooms.includes(id)),
          frameWorld: (key, frameId) => fv.assembly.frames.find((f) => f.key === key && f.frameId === frameId)?.world ?? null,
          // kiểu từng tường của phòng `key`: { N: 'solid' | 'glass', … } (theo mảnh tường kit.buildWalls dựng)
          wallKinds: (key) => {
            const out = {};
            fv.cuts.find((c) => c.key === key)?.group.traverse((o) => {
              const w = o.userData.wallPiece;
              if (w) out[w.wall] = w.glass ? 'glass' : 'solid';
            });
            return out;
          },
          seats: () => fv.seats.map((s) => ({ key: s.key, id: s.seatId, ...s.world })),
          // chữ vẽ đang hiệu lực của mảnh `key` (chữ admin đã sửa hoặc mặc định): { khoá: chữ }
          texts: (key) => {
            const m = fv.cuts.find((c) => c.key === key)?.meta;
            return m ? resolvedTexts(m) : null;
          },
          // điểm thông tin trong phòng: vị trí quả cầu và chỗ đứng gợi ý E
          points: () => fv.infoPoints.map(({ target, x, z, standX, standZ, title }) => ({ target, x, z, standX, standZ, title })),
          // đứng ở lối đi cạnh ghế, nhìn về phía ghế
          standAtSeat: (id) => {
            const s = fv.seats.find((q) => q.seatId === id);
            if (!s) return false;
            placeAt(s.world.standX, s.world.standZ, Math.atan2(s.world.x - s.world.standX, s.world.z - s.world.standZ));
            return true;
          },
          // mặt cắt của từng mảnh lúc này: { key, height, constant }
          cuts: () => fv.cuts.map((c) => ({ key: c.key, height: c.height, constant: c.plane.constant })),
          // mặt cắt thấp nhất đang áp lên vật `name` của mảnh `key` (null: không bị cắt / không có vật đó)
          clipOf: (key, name) => {
            const c = fv.cuts.find((q) => q.key === key);
            const o = c?.group.getObjectByName(name);
            if (!o?.material) return null;
            const ks = [].concat(o.material).flatMap((m) => m.clippingPlanes ?? []).map((p) => p.constant);
            return ks.length ? Math.min(...ks) : null;
          },
          // đỉnh của vật `name` trong mảnh `key` (toạ độ thế giới)
          topOf: (key, name) => {
            const o = fv.cuts.find((q) => q.key === key)?.group.getObjectByName(name);
            return o ? new THREE.Box3().setFromObject(o).max.y : null;
          },
          // đứng ngoài cửa doorId của phòng roomId, cách cửa `out` mét, quay mặt vào cửa
          standAtDoor: (roomId, doorId, out = 2) => {
            const pl = fv.floorLayout.rooms.find((r) => r.id === roomId);
            const meta = fv.cuts.find((c) => c.key === roomId)?.meta;
            const dr = meta?.doors?.find((q) => q.id === doorId);
            if (!pl || !dr) return false;
            const dl = doorLocal(meta, dr);
            const [x, z] = toWorld([dl.x + dl.nx * out, dl.z + dl.nz * out], pl);
            const [dx, dz] = toWorld([dl.x, dl.z], pl);
            placeAt(x, z, Math.atan2(dx - x, dz - z));
            return true;
          },
          // đặt người chơi ở (x, z), quay mặt rot (radian, như state.rot)
          place: (x, z, rot = 0) => { placeAt(x, z, rot); return true; },
          // người chơi đang ở trong khung phòng roomId không
          inRoom: (roomId) => {
            const c = fv.cuts.find((q) => q.key === roomId);
            return !!c?.rect && inRect(state.x, state.z, c.rect);
          },
          setCamera: ({ dist, pitch } = {}) => {
            if (dist != null) state.camDist = THREE.MathUtils.clamp(dist, THIRD_DIST_RANGE.min, THIRD_DIST_RANGE.max);
            if (pitch != null) state.camPitch = THREE.MathUtils.clamp(pitch, THIRD_PITCH_RANGE.min, THIRD_PITCH_RANGE.max);
          },
          view: () => {
            const d = camera.getWorldDirection(new THREE.Vector3());
            return { mode: viewModeRef.current, look: { yaw: state.camYaw, pitch: state.lookPitch }, near: camera.near, seated: seat?.rec.seatId ?? null, playerVisible: player.group.visible, markersVisible: [...fv.infoPoints, ...fv.spots].some((m) => m.group.visible), cam: { x: camera.position.x, y: camera.position.y, z: camera.position.z }, dir: { x: d.x, y: d.y, z: d.z } };
          },
        };
      }
      apiRef.current.getState = () => ({ floorId: fv.floorId, x: state.x, z: state.z, rot: state.rot, camYaw: state.camYaw });

      /* --- Hành trình tự động (Guided Tour) --- */
      const pauseGuided = () => {
        const g = guidedRef.current;
        if (!g.active || g.paused) return;
        g.paused = true;
        state.target = null;
        syncGuidedUi();
      };
      const beginGuidedWaypoint = (idx) => {
        const wps = tourRef.current.waypoints ?? [];
        if (!wps.length) {
          guidedRef.current = { active: false, paused: false, index: 0, phase: 'idle', dwellLeft: 0, lastSec: -1 };
          syncGuidedUi();
          return;
        }
        const safeIdx = ((idx % wps.length) + wps.length) % wps.length;
        const wp = wps[safeIdx];
        standUp();
        guidedRef.current = {
          active: true,
          paused: false,
          index: safeIdx,
          phase: 'moving',
          dwellLeft: wp.dwellSec ?? 6,
          lastSec: Math.ceil(wp.dwellSec ?? 6),
        };
        if (String(wp.floorId) !== String(fv.floorId)) {
          const started = apiRef.current.goFloor?.(wp.floorId);
          if (started) {
            guidedRef.current.phase = 'traveling';
            state.target = null;
          } else {
            guidedRef.current.paused = true;
          }
        } else {
          state.target = [wp.x, wp.z];
          state.stuck = 0;
        }
        syncGuidedUi();
      };
      apiRef.current.guided = {
        start: (idx = 0) => beginGuidedWaypoint(idx),
        pause: pauseGuided,
        resume: () => {
          const g = guidedRef.current;
          const wps = tourRef.current.waypoints ?? [];
          const wp = wps[g.index];
          if (!g.active || !wp) return;
          g.paused = false;
          if (String(wp.floorId) !== String(fv.floorId)) {
            g.phase = 'traveling';
            if (!trip && !apiRef.current.goFloor?.(wp.floorId)) g.paused = true;
          } else if (g.phase === 'traveling' || g.phase === 'moving') {
            g.phase = 'moving';
            state.target = [wp.x, wp.z];
            state.stuck = 0;
          }
          syncGuidedUi();
        },
        prev: () => {
          const g = guidedRef.current;
          const wps = tourRef.current.waypoints ?? [];
          if (!wps.length) return;
          beginGuidedWaypoint(g.active ? g.index - 1 : 0);
        },
        next: () => {
          const g = guidedRef.current;
          const wps = tourRef.current.waypoints ?? [];
          if (!wps.length) return;
          beginGuidedWaypoint(g.active ? g.index + 1 : 0);
        },
        stop: () => {
          guidedRef.current = { active: false, paused: false, index: 0, phase: 'idle', dwellLeft: 0, lastSec: -1 };
          state.target = null;
          syncGuidedUi();
        },
      };

      /* --- Bàn phím --- */
      const keys = createKeyState();
      const onKeyDown = (e) => {
        if (portalOpenRef.current) return;
        if (isTypingTarget(e.target) && e.code !== 'Escape') return; // đang gõ chữ (kể cả ô bình luận): chỉ nhận Esc để đóng bảng
        keys.down(e.code);
        // đang mở bảng thì để phím hoạt động bình thường trên nút (Space bấm nút)
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code) && !(pausedRef.current && e.target instanceof HTMLButtonElement)) e.preventDefault();
        if (MOVE_KEYS.includes(e.code)) pauseGuided();
        if (e.repeat && (e.code === 'KeyE' || e.code === 'Enter')) return; // giữ phím không ngồi xuống / đứng lên liên tục
        // đang ngồi: E / Esc / phím di chuyển → đứng dậy
        if (seat && !pausedRef.current && (['KeyE', 'Enter', 'Escape'].includes(e.code) || MOVE_KEYS.includes(e.code))) {
          standUp();
          setShowHint(false);
          return;
        }
        if (!pausedRef.current && (e.code === 'KeyE' || e.code === 'Enter') && nearbyRef.current) apiRef.current.open?.(nearbyRef.current);
        if (e.code === 'KeyM') apiRef.current.toggleMap?.();
        if (e.code === 'KeyV' && !e.repeat && !(e.target instanceof HTMLTextAreaElement || e.target?.isContentEditable)) apiRef.current.toggleView?.();
        if (e.code === 'Escape') apiRef.current.closeAll?.();
        setShowHint(false);
      };
      const onKeyUp = (e) => { keys.up(e.code); };
      // mất focus / ẩn tab: nhả hết phím và cần ảo, không để nhân vật tự chạy tiếp
      const releaseInput = () => { keys.clear(); resetJoyRef.current?.(); };
      const onVisibility = () => { if (document.hidden) releaseInput(); };
      window.addEventListener('keydown', onKeyDown);
      window.addEventListener('keyup', onKeyUp);
      window.addEventListener('blur', releaseInput);
      document.addEventListener('visibilitychange', onVisibility);
      detachInput = () => {
        window.removeEventListener('keydown', onKeyDown); window.removeEventListener('keyup', onKeyUp);
        window.removeEventListener('blur', releaseInput); document.removeEventListener('visibilitychange', onVisibility);
      };

      /* --- Chuột: kéo xoay camera, click chọn điểm / đi tới --- */
      const raycaster = new THREE.Raycaster(); const ndc = new THREE.Vector2();
      const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const groundHit = new THREE.Vector3();
      let drag = null;
      const el = renderer.domElement;
      const setRay = (e) => {
        const r = el.getBoundingClientRect(); ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
        raycaster.setFromCamera(ndc, camera);
      };
      // khung ảnh có trưng bày bị tia chuột trúng (chỉ khi không bị quả cầu điểm che)
      const pickFrame = () => {
        const h = raycaster.intersectObjects(fv.exhibitMgr.meshes, false)[0];
        const rec = h && fv.exhibitMgr.pick(h.object);
        return rec ? `frame:${rec.key}:${rec.frameId}` : null;
      };
      // Chỉ ngón / chuột đầu tiên điều khiển: ngón thứ hai đặt lên cảnh không làm góc nhìn nhảy
      const onPointerDown = (e) => {
        if (drag) return;
        drag = { x: e.clientX, y: e.clientY, moved: 0, id: e.pointerId };
        el.setPointerCapture(e.pointerId);
      };
      const onPointerMove = (e) => {
        if (drag && e.pointerId !== drag.id) return;
        if (!drag) {
          // đổi con trỏ khi rê lên điểm tham quan
          setRay(e); el.style.cursor = (!seat && raycaster.intersectObjects(fv.hitTargets).length) || pickFrame() ? 'pointer' : 'grab';
          return;
        }
        const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
        if (seat) { /* đang ngồi: camera ghế cố định */ } else if (isFirstPerson(viewModeRef.current)) {
          const look = dragLook({ yaw: state.camYaw, pitch: state.lookPitch }, dx, dy);
          state.camYaw = look.yaw; state.lookPitch = look.pitch;
        } else { state.camYaw -= dx * 0.006; state.camPitch = THREE.MathUtils.clamp(state.camPitch + dy * 0.004, THIRD_PITCH_RANGE.min, THIRD_PITCH_RANGE.max); }
        if (drag.moved > 6) setShowHint(false);
      };
      const onPointerUp = (e) => {
        if (drag && e.pointerId !== drag.id) return;
        if (drag && drag.moved < 6 && !pausedRef.current) {
          setRay(e);
          const hit = seat ? null : raycaster.intersectObjects(fv.hitTargets)[0]; // đang ngồi: điểm đã ẩn
          const frameTarget = pickFrame();
          if (hit) apiRef.current.open?.(hit.object.userData.target);
          else if (frameTarget) apiRef.current.open?.(frameTarget);
          else if (!seat && raycaster.ray.intersectPlane(groundPlane, groundHit) && pointInPoly(groundHit.x, groundHit.z, fv.walkable)) {
            pauseGuided();
            state.target = [groundHit.x, groundHit.z]; state.stuck = 0;
          }
        }
        drag = null;
      };
      const onPointerCancel = (e) => { if (drag?.id === e.pointerId) drag = null; };
      const onWheel = (e) => { e.preventDefault(); if (isFirstPerson(viewModeRef.current)) return; state.camDist = THREE.MathUtils.clamp(state.camDist + e.deltaY * 0.01, THIRD_DIST_RANGE.min, THIRD_DIST_RANGE.max); };
      el.addEventListener('pointerdown', onPointerDown);
      el.addEventListener('pointermove', onPointerMove);
      el.addEventListener('pointerup', onPointerUp);
      el.addEventListener('pointercancel', onPointerCancel);
      el.style.touchAction = 'none'; // vuốt trên cảnh để xoay / nhìn, không để trình duyệt cuộn hay huỷ thao tác
      el.addEventListener('wheel', onWheel, { passive: false });

      /* --- Vòng lặp --- */
      const clock = new THREE.Clock();
      let inCabinNow = false;
      const tick = () => {
        reqId = requestAnimationFrame(tick);
        perfFrameRef.current?.(performance.now());
        const dt = Math.min(clock.getDelta(), 0.05); const t = clock.elapsedTime;

        // Hành trình tự động: điều phối di chuyển & đếm thời gian dừng trạm
        const g = guidedRef.current;
        if (g.active && !g.paused && !pausedRef.current) {
          if (Math.abs(joyRef.current.x) > 0.05 || Math.abs(joyRef.current.y) > 0.05) {
            pauseGuided();
          } else {
            const wps = tourRef.current.waypoints ?? [];
            const wp = wps[g.index];
            if (!wp) {
              apiRef.current.guided?.stop();
            } else if (g.phase === 'traveling') {
              if (!trip && String(fv.floorId) === String(wp.floorId)) {
                g.phase = 'moving';
                state.target = [wp.x, wp.z];
                state.stuck = 0;
                syncGuidedUi();
              } else if (!trip && String(fv.floorId) !== String(wp.floorId)) {
                g.paused = true;
                syncGuidedUi();
              }
            } else if (g.phase === 'moving') {
              const dist = Math.hypot(wp.x - state.x, wp.z - state.z);
              if (dist < 0.55) {
                state.target = null;
                state.rot = ((wp.yawDeg ?? 0) * Math.PI) / 180;
                g.phase = 'dwelling';
                g.dwellLeft = wp.dwellSec ?? 6;
                g.lastSec = Math.max(0, Math.ceil(g.dwellLeft));
                syncGuidedUi();
              } else if (state.stuck > 0.35) {
                placeAt(wp.x, wp.z, ((wp.yawDeg ?? 0) * Math.PI) / 180);
                collide();
                g.phase = 'dwelling';
                g.dwellLeft = wp.dwellSec ?? 6;
                g.lastSec = Math.max(0, Math.ceil(g.dwellLeft));
                syncGuidedUi();
              } else if (!state.target) {
                state.target = [wp.x, wp.z];
              }
            } else if (g.phase === 'dwelling') {
              g.dwellLeft = Math.max(0, g.dwellLeft - dt);
              const wantCamYaw = ((wp.yawDeg ?? 0) * Math.PI) / 180 + Math.PI;
              state.camYaw = lerpAngle(state.camYaw, wantCamYaw, Math.min(1, dt * 3));
              const sec = Math.max(0, Math.ceil(g.dwellLeft));
              if (sec !== g.lastSec) {
                g.lastSec = sec;
                syncGuidedUi();
              }
              if (g.dwellLeft <= 0) {
                if (g.index + 1 < wps.length) beginGuidedWaypoint(g.index + 1);
                else apiRef.current.guided?.stop();
              }
            }
          }
        }

        // Di chuyển
        let mx = 0, mz = 0, speed = 0;
        if (trip) state.target = null; // cửa đang đóng / đang đi: đứng yên trong cabin
        if (seat && !pausedRef.current && (Math.abs(joyRef.current.x) > 0.05 || Math.abs(joyRef.current.y) > 0.05)) standUp();
        if (!pausedRef.current && !trip && !seat) {
          const kAxis = keys.axis();
          const ix = kAxis.x + joyRef.current.x;
          const iz = kAxis.y + joyRef.current.y;
          const fx = -Math.sin(state.camYaw), fz = -Math.cos(state.camYaw); // hướng camera nhìn tới
          const rx = Math.cos(state.camYaw), rz = -Math.sin(state.camYaw);
          if (Math.abs(ix) > 0.05 || Math.abs(iz) > 0.05) {
            state.target = null; mx = fx * -iz + rx * ix; mz = fz * -iz + rz * ix;
            const len = Math.hypot(mx, mz); const mag = Math.min(1, len); mx /= len; mz /= len;
            speed = (kAxis.run ? 9 : 5) * mag;
          } else if (state.target) {
            const dx = state.target[0] - state.x, dz = state.target[1] - state.z, d = Math.hypot(dx, dz);
            if (d < 0.35) state.target = null; else { mx = dx / d; mz = dz / d; speed = Math.min(5, d * 3); }
          }
        }
        if (speed > 0) {
          const ox = state.x, oz = state.z;
          state.x += mx * speed * dt; state.z += mz * speed * dt; collide();
          const moved = Math.hypot(state.x - ox, state.z - oz);
          if (state.target) {
            state.stuck = moved < speed * dt * 0.2 ? state.stuck + dt : 0;
            if (state.stuck > 0.4 && !(guidedRef.current.active && !guidedRef.current.paused)) state.target = null;
          }
          state.rot = lerpAngle(state.rot, Math.atan2(mx, mz), Math.min(1, dt * 12));
          state.walk += dt * speed * 2.2;
        } else {
          state.walk *= 0.85;
        }

        // Thang máy: đứng trước cửa thì mở, vào trong thì hiện bảng chọn tầng
        const cabinIdx = cabinIndexAt();
        fv.cabins.forEach((c, i) => {
          fv.machines[i].update(dt, { inside: i === cabinIdx, near: inRect(state.x, state.z, c.frontRect) });
          c.setDoors(fv.machines[i].doorT);
        });
        fv.virtual?.update(dt, { inside: true, near: true });
        for (const m of [...fv.machines, fv.virtual]) {
          if (m) for (const ev of m.events.splice(0)) onElevatorEvent(ev, m);
        }
        if (trip && trip.machine.target == null) { trip = null; setTravel(null); } // tới nơi hoặc tải lỗi
        const nowIn = cabinIndexAt() >= 0;
        if (nowIn !== inCabinNow) { inCabinNow = nowIn; setInCabin(nowIn); }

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
        // Camera: đang ngồi thì ở tầm mắt người ngồi nhìn theo hướng ghế; chọn nhân vật thì nhìn vào mặt nhân vật;
        // còn lại góc nhìn thứ nhất (tầm mắt, nhân vật ẩn) hoặc thứ ba theo lựa chọn của người xem
        const camMode = cameraMode({ mode: viewModeRef.current, seated: !!seat, picking: pickingRef.current });
        if (camMode === FIRST_PERSON) state.rot = state.camYaw + Math.PI; // nhân vật (ẩn) và chấm bản đồ quay theo hướng nhìn
        player.group.position.set(state.x, bob, state.z); player.group.rotation.y = state.rot;
        player.group.visible = playerVisible(camMode);
        const camNear = camMode === FIRST_PERSON ? FIRST_PERSON_NEAR : THIRD_PERSON_NEAR;
        if (camera.near !== camNear) { camera.near = camNear; camera.updateProjectionMatrix(); }

        if (seat) {
          const { eye, dir } = seat.view;
          camera.position.set(eye.x, eye.y, eye.z);
          camTarget.set(eye.x + dir.x * 10, eye.y, eye.z + dir.z * 10);
          camera.lookAt(camTarget);
        } else if (camMode === FIRST_PERSON) {
          // mắt ngay giữa vòng va chạm của người chơi (cách tường ≥ PLAYER_CLEARANCE) nên không cần đẩy camera ra khỏi tường
          const { eye, target } = firstPersonPose(state, state.camYaw, state.lookPitch);
          camera.position.set(eye.x, eye.y, eye.z);
          camTarget.set(target.x, target.y, target.z);
          camera.lookAt(camTarget);
        } else {
          const picking = pickingRef.current; // đang chọn nhân vật: nhìn gần, từ phía trước mặt
          const camYaw = picking ? state.rot : state.camYaw, camPitch = picking ? 0.12 : state.camPitch, camDist = picking ? 4.5 : state.camDist;
          const h = Math.sin(camPitch) * camDist, flat = Math.cos(camPitch) * camDist;
          // Rút ngắn cần camera: trong sàn đi được (như trước), rồi tới khi tường còn lại của phòng / sảnh giữa camera và
          // người chơi chỉ lộ ở mép dưới khung hình (lib/world/cutaway.js cameraFits; ô cửa dưới lanh tô coi là thông).
          const camY = clampThirdCamY(1.4 + h, fv.assembly.ceilingHeight);
          const camAt = (k) => ({ x: state.x + Math.sin(camYaw) * flat * k, z: state.z + Math.cos(camYaw) * flat * k });
          let k = 1;
          for (; k > 0.25; k -= 0.05) { const c = camAt(k); if (pointInPoly(c.x, c.z, fv.walkable)) break; }
          for (; k > 0.05 && !cameraFits(fv.cuts, camY, state, camAt(k), { fov: camera.fov }); k -= 0.05);
          const want = new THREE.Vector3(state.x + Math.sin(camYaw) * flat * k, camY, state.z + Math.cos(camYaw) * flat * k);
          camera.position.lerp(want, Math.min(1, dt * 8));
          camTarget.lerp(new THREE.Vector3(state.x, 1.4, state.z), Math.min(1, dt * 10));
          camera.lookAt(camTarget);
        }
        // Phương án A: mọi góc nhìn trong tour đều ở trong nhà dưới trần tầng – không cắt ẩn trần nhà
        for (const c of fv.cuts) c.plane.constant = NO_CUT;
        if (fv.exteriorGroup) setExteriorOverheadCutaway(fv.exteriorGroup, camera.position.y > (fv.assembly.ceilingHeight ?? 5) - 0.25);

        // Điểm tham quan và điểm thông tin: nhấp nháy + tìm điểm gần nhất
        let near = null, nearD = Infinity;
        // đang ngồi xem: ẩn quả cầu, vòng sáng và tên điểm để không che màn hình
        // góc nhìn thứ nhất: quả cầu sát mắt mờ dần, không che cả khung hình
        const glowFade = (x, y, z) => (camMode === FIRST_PERSON ? markerFade(camera.position.distanceTo(_lp.set(x, y, z))) : 1);
        fv.spots.forEach((s, i) => {
          s.group.visible = !seat;
          const p = (Math.sin(t * 2.4 + i) + 1) / 2;
          s.ring.scale.setScalar(1 + p * 0.35); s.ring.material.opacity = 0.9 - p * 0.5;
          s.glow.position.y = 1.9 + Math.sin(t * 1.6 + i) * 0.08;
          const fade = glowFade(s.x, s.glow.position.y, s.z);
          s.halo.scale.setScalar(1.6 + p * 1.4); s.halo.material.opacity = (0.45 - p * 0.35) * fade;
          s.glow.material.opacity = fade;
          s.label.visible = fitLabel(s.label, camera, container.clientWidth, container.clientHeight);
          const d = Math.hypot(s.x - state.x, s.z - state.z); if (d < 4.2 && d < nearD) { nearD = d; near = s.target; }
        });
        fv.infoPoints.forEach((s, i) => {
          s.group.visible = !seat;
          const p = (Math.sin(t * 2.2 + i) + 1) / 2;
          const fade = glowFade(s.x, s.y, s.z);
          s.halo.scale.setScalar(0.9 + p * 0.7); s.halo.material.opacity = (0.4 - p * 0.3) * fade;
          s.glow.material.opacity = fade;
          const standD = Math.hypot(s.standX - state.x, s.standZ - state.z);
          if (standD < POINT_RANGE && standD < nearD) { nearD = standD; near = s.target; }
          const showLabel = Math.hypot(s.x - state.x, s.z - state.z) < LABEL_RANGE;
          if (showLabel && !s.label) {
            s.label = makeLabel(shortTitle(s.title), { size: 0.6, border: COLORS.navy });
            s.label.position.y = s.y + 0.7; s.group.add(s.label);
          }
          if (s.label) s.label.visible = showLabel && fitLabel(s.label, camera, container.clientWidth, container.clientHeight);
        });
        const nf = fv.exhibitMgr.nearest(state.x, state.z);
        if (nf && nf.distance < nearD) { nearD = nf.distance; near = `frame:${nf.rec.key}:${nf.rec.frameId}`; }
        const ns = nearestSeat(fv.seats, state.x, state.z);
        if (ns && ns.distance < nearD) { nearD = ns.distance; near = `seat:${ns.index}`; }
        if (seat) near = null; // đang ngồi: không gợi ý gì khác
        fv.exhibitMgr.update(state.x, state.z);
        if (near !== nearbyRef.current) { nearbyRef.current = near; setNearby(near); }

        fv.env.clouds.forEach((c, i) => { c.position.x += dt * (0.4 + (i % 3) * 0.15); if (c.position.x > 130) c.position.x = -110; });

        const liveUpdaters = fv.updaters;
        for (let i = liveUpdaters.length - 1; i >= 0; i--) {
          try { liveUpdaters[i](dt, t); } catch (err) { console.warn('Phòng bị lỗi hoạt cảnh:', err); liveUpdaters.splice(i, 1); }
        }

        // chấm vị trí người chơi trên sơ đồ
        if (playerDotRef.current) {
          const pct = fv.toPct(state.x, state.z);
          playerDotRef.current.style.left = `${pct.x}%`; playerDotRef.current.style.top = `${pct.y}%`;
          playerDotRef.current.style.transform = `translate(-50%, -50%) rotate(${180 - (state.rot * 180) / Math.PI}deg)`;
        }

        renderer.render(scene, camera);
      };
      const flatInit = Math.cos(state.camPitch) * state.camDist;
      const yInit = clampThirdCamY(1.4 + Math.sin(state.camPitch) * state.camDist, fv.assembly.ceilingHeight);
      camera.position.set(state.x + Math.sin(state.camYaw) * flatInit, yInit, state.z + Math.cos(state.camYaw) * flatInit);
      camTarget.set(state.x, 1.4, state.z);
      tick();

      const onResize = () => { camera.aspect = container.clientWidth / container.clientHeight; camera.updateProjectionMatrix(); renderer.setSize(container.clientWidth, container.clientHeight); };
      window.addEventListener('resize', onResize);

      teardown = () => {
        if (playerStateRef) playerStateRef.current = apiRef.current.getState?.();
        disposed = true;
        mascot.mixer?.stopAllAction();
        if (mascot.model) disposeModel(mascot.model);
        delete apiRef.current.setCharacter;
        cancelAnimationFrame(reqId);
        detachInput(); window.removeEventListener('resize', onResize);
        el.removeEventListener('pointerdown', onPointerDown); el.removeEventListener('pointermove', onPointerMove); el.removeEventListener('pointerup', onPointerUp); el.removeEventListener('pointercancel', onPointerCancel); el.removeEventListener('wheel', onWheel);
        disposeTree(scene);
        scene.background?.dispose?.();
        fv.exhibitMgr.dispose();
        trip = null;
        guidedRef.current = { active: false, paused: false, index: 0, phase: 'idle', dwellLeft: 0, lastSec: -1 };
        setGuidedTour(null);
        delete apiRef.current.guided;
        delete apiRef.current.goFloor;
        delete apiRef.current.sit;
        delete apiRef.current.standUp;
        setSeated(false); // tầng dựng lại (hoặc lỗi) thì không còn ghế đang ngồi
        setTravel(null); setInCabin(false); setNearby(null); setFloorError(null); // không để lại trạng thái thang máy / gợi ý của lần chạy cũ
        nearbyRef.current = null;
        delete window.__umtDebug;
        exhibitRef.current = null;
        glowTex = null;
        pointsRef.current = [];
        perfInfoRef.current = null;
        disposeLook();
        renderer.dispose();
        if (container.contains(el)) container.removeChild(el);
      };
    };

    // Chạy teardown đúng một lần; lỗi ném ra thì ghi log, không để lọt vào cleanup của React
    const runTeardownOnce = () => {
      const t = teardown;
      teardown = null;
      try { t?.(); } catch (e) { console.error(e); }
    };
    // Quá giờ thì báo lỗi + nút Thử lại, không để màn hình tải treo mãi (giống nhánh đổi tầng bằng thang máy)
    withTimeout(previewRoomId ? loadPreviewFloor(previewRoomId) : loadFloor(floorId, draft, { retry: reloadKey }), loadTimeoutMs())
      .then((result) => {
        if (cancelled) {
          if (result?.assembly?.group) disposeTree(result.assembly.group);
          return;
        }
        try {
          start(result);
        } catch (err) {
          // start() ném sau khi đã dựng một phần: dọn sạch (RAF, listener, renderer, canvas) rồi báo lỗi
          console.error('Không khởi động được cảnh 3D:', err);
          runTeardownOnce();
          if (result?.assembly?.group) disposeTree(result.assembly.group);
          if (!cancelled) setLoadError(err?.userMessage ?? LOAD_ERROR);
          return;
        }
        setReady(true);
      })
      .catch((err) => {
        console.error('Không tải được tầng:', err);
        if (!cancelled) setLoadError(LOAD_ERROR);
      });

    return () => {
      cancelled = true;
      runTeardownOnce();
    };
  }, [playerStateRef, floorId, previewRoomId, draft, reloadKey]);

  // Hàm cho vòng lặp 3D gọi ngược ra giao diện
  apiRef.current.open = openTarget;
  apiRef.current.toggleMap = () => { if (!preview && !showCharacters) setShowMap((v) => !v); };
  // Bảng FPS: phím F, mục trong menu, hoặc ?fps=1; nhớ theo người xem
  const setPerf = (on) => { setShowPerf(on); savePerfPref(browserStorage(), on); };
  useEffect(() => {
    if (preview) return undefined;
    setShowPerf(perfForcedByUrl(window.location.search) || readPerfPref(browserStorage()));
    const onKey = (e) => {
      if (portalOpenRef.current) return;
      if (e.code !== 'KeyF' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTypingTarget(e.target)) return;
      setShowPerf((v) => { savePerfPref(browserStorage(), !v); return !v; });
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [preview]);

  // Trợ giúp: nút ? ở góc trên, mục trong menu, hoặc phím H
  const openHelp = () => { setShowMenu(false); setShowHint(false); setShowHelp(true); };
  const closeHelp = useCallback(() => setShowHelp(false), []);
  useEffect(() => {
    if (preview) return undefined;
    const onKey = (e) => {
      if (portalOpenRef.current) return;
      if (e.code !== 'KeyH' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || isTypingTarget(e.target)) return;
      setShowMenu(false); setShowHint(false); setShowHelp(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [preview]);

  const toggleView = () => {
    if (preview) return;
    const next = toggleViewMode(viewModeRef.current);
    viewModeRef.current = next; // vòng lặp 3D đổi camera ngay khung hình sau
    chosenViewMode = next;
    saveViewMode(browserStorage(), next);
    setViewMode(next);
    setShowHint(false);
  };
  apiRef.current.toggleView = toggleView;
  const finishCharacters = () => {
    chosenCharacterId = characterId;
    saveCharacterId(browserStorage(), characterId);
    setCharacterFailed(null);
    setShowCharacters(false);
  };
  const pickCharacter = (id) => { setCharacterFailed(null); setCharacterId(id); };
  apiRef.current.closeAll = () => {
    setSelected(null); setSelectedPoint(null); setSelectedExhibit(null); setShowMap(false); setShowMenu(false);
    if (showCharacters) finishCharacters();
  };

  const goTo = (nodeId) => { apiRef.current.guided?.pause?.(); apiRef.current.teleport?.(nodeId); setShowMap(false); setShowMenu(false); openSpot(nodeId); };
  // Đổi tầng từ bảng nút, bản đồ hay menu: luôn chạy hiệu ứng thang máy
  const goFloor = (id) => {
    apiRef.current.guided?.pause?.();
    setShowMap(false); setShowMenu(false); setSelected(null); setSelectedPoint(null); setSelectedExhibit(null);
    apiRef.current.goFloor?.(id);
  };
  const open360 = (nodeId) => { if (playerStateRef) playerStateRef.current = apiRef.current.getState?.(); onOpen360?.(nodeId); };

  /* ---------- Cần điều khiển ảo (điện thoại) ---------- */
  // Theo đúng ngón đặt lên cần điều khiển (identifier), không phải ngón chạm màn hình sớm nhất – ngón kia có thể
  // đang vuốt trên cảnh để nhìn quanh.
  const joyBase = useRef(null); const joyTouchId = useRef(null); const knobRef = useRef(null);
  const moveKnob = (x, y) => { if (knobRef.current) knobRef.current.style.transform = `translate(${x}px, ${y}px)`; };
  const onJoyStart = (e) => {
    apiRef.current.guided?.pause?.();
    if (joyTouchId.current == null) joyTouchId.current = e.changedTouches[0]?.identifier ?? null;
    setShowHint(false);
    onJoy(e);
  };
  const onJoy = (e) => {
    const t = [...e.touches].find((q) => q.identifier === joyTouchId.current);
    if (!t || !joyBase.current) return;
    const r = joyBase.current.getBoundingClientRect();
    const v = joystickVector(t.clientX, t.clientY, r, r.width / 2);
    joyRef.current = { x: v.x, y: v.y }; moveKnob(v.knobX, v.knobY); // ghi thẳng DOM, không setState mỗi touchmove
  };
  const endJoy = (e) => {
    if (e && ![...e.changedTouches].some((q) => q.identifier === joyTouchId.current)) return; // ngón khác nhấc lên
    joyTouchId.current = null;
    joyRef.current = { x: 0, y: 0 }; moveKnob(0, 0);
  };
  resetJoyRef.current = () => { joyTouchId.current = null; joyRef.current = { x: 0, y: 0 }; moveKnob(0, 0); };
  // cần điều khiển bị ẩn khi đang chạm (mở bảng / bản đồ): không còn touchend, thả ngay để người chơi không tự đi
  const joyShown = isTouch && !panelOpen && !showMap && !showHelp;
  useEffect(() => { if (!joyShown) { joyTouchId.current = null; joyRef.current = { x: 0, y: 0 }; moveKnob(0, 0); } }, [joyShown]);

  const photos = selected ? getPhotos(selected) : [];
  const nearNode = nearby?.startsWith('node:') ? getNodeFrom(tour, nearby.slice(5)) : null;
  const nearPoint = nearby?.startsWith('point:') ? pointsRef.current[Number(nearby.slice(6))] : null;
  const nearFrame = nearby?.startsWith('frame:') ? (() => {
    const ref = nearby.slice(6), i = ref.lastIndexOf(':');
    const mgr = exhibitRef.current;
    return mgr ? mgr.info(mgr.find(ref.slice(0, i), ref.slice(i + 1))) : null;
  })() : null;
  const pointNode = selectedPoint ? tour.nodes.find((n) => n.roomId === selectedPoint.key) : null;
  const tourCharacters = tour.characters ?? DEFAULT_CHARACTERS;
  const waypoints = tour.waypoints ?? [];
  const activeWaypoint = guidedTour ? waypoints[guidedTour.index] : null;
  const startGuidedTour = () => {
    setShowMenu(false);
    setShowMap(false);
    setSelected(null);
    setSelectedPoint(null);
    setSelectedExhibit(null);
    if (showCharacters) finishCharacters();
    apiRef.current.guided?.start(0);
  };

  return (
    <div data-floor-id={currentFloor ?? ''} className={`relative ${preview ? 'w-full h-full' : 'w-screen h-dvh'} overflow-hidden ${portalOpen ? 'bg-glass-canvas' : 'bg-sky'} select-none font-sans`}>
      <div ref={mountRef} className="absolute inset-0" />

      {!portalOpen && (
      <>
      {/* Đang tải tầng */}
      {(!ready || loadError) && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-3 bg-sky sm:flex-row">
          <p className="bg-surface rounded-card shadow-xl px-6 py-4 text-sm font-semibold text-fg" role="status">
            {loadError ?? 'Đang tải mô hình tầng…'}
          </p>
          {loadError && loadError !== WEBGL_ERROR && (
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              className="inline-flex min-h-touch items-center rounded-full bg-primary px-5 py-2 text-sm font-extrabold text-primary-foreground shadow-lg transition-transform hover:scale-105"
            >
              Thử lại
            </button>
          )}
        </div>
      )}

      {isDraft && (
        <div data-testid="draft-ribbon" className="absolute top-4 left-1/2 -translate-x-1/2 z-20 pointer-events-none rounded-full bg-warning px-4 py-1 text-sm font-extrabold uppercase tracking-wider text-warning-foreground shadow-lg">Bản nháp</div>
      )}

      {/* Logo & Tên sự kiện */}
      <div className="pointer-events-none absolute top-4 left-4 md:top-6 md:left-6 z-20 flex flex-col items-start gap-2">
        <div className="pointer-events-auto bg-surface rounded-panel shadow-lg px-3 py-2 flex items-center gap-3">
          <img src={tour.logos.primary} alt="UMT" className="h-8 md:h-10 w-auto" onError={(e) => (e.currentTarget.src = '/panos/umt-logo.png')} />
          {tour.branding?.title && (
            <span className="hidden sm:inline max-w-[16rem] truncate border-l border-line pl-3 text-sm font-extrabold text-fg">
              {tour.branding.title}
            </span>
          )}
        </div>
        {!preview && (
          <a
            href="/license"
            data-testid="copyright"
            className="pointer-events-auto max-w-[calc(100vw-2rem)] truncate rounded-full bg-surface/80 px-2.5 py-0.5 text-[10px] md:text-[11px] font-medium text-fg-muted shadow hover:text-fg"
          >
            <span className="sm:hidden">© {LICENSE_INFO.year} UMT · Giấy phép</span>
            <span className="hidden sm:inline">{copyrightLine()}</span>
          </a>
        )}
        {!preview && onOpenPortal && (
          <button
            type="button"
            data-testid="open-cultural-portal"
            onClick={onOpenPortal}
            className="pointer-events-auto inline-flex min-h-touch items-center gap-2 rounded-full border border-line bg-surface/95 px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-fg shadow-lg transition-transform hover:scale-105"
          >
            <BookOpen className="h-4 w-4 text-primary" />
            <span>Không gian Văn hóa HCM</span>
          </button>
        )}
        {!preview && ready && waypoints.length > 0 && !guidedTour && !panelOpen && !showMap && (
          <button
            type="button"
            onClick={startGuidedTour}
            className="pointer-events-auto inline-flex min-h-touch items-center gap-2 rounded-full border border-line bg-surface/95 px-4 py-2 text-xs font-extrabold uppercase tracking-wider text-brand shadow-lg transition-transform hover:scale-105"
          >
            <Compass className="h-4 w-4 text-primary" />
            <span>Hành trình gợi ý</span>
          </button>
        )}
      </div>

      {!preview && <PerfOverlay visible={showPerf} frameRef={perfFrameRef} infoRef={perfInfoRef} floorId={currentFloor} />}

      {/* Thanh điều khiển Hành trình tự động */}
      {!preview && guidedTour && activeWaypoint && !showMap && (
        <div className="pointer-events-none absolute top-20 md:top-24 inset-x-4 z-20 flex justify-center">
          <div
            data-testid="guided-tour-bar"
            role="region"
            aria-label="Hành trình tham quan tự động"
            className="pointer-events-auto flex w-full max-w-2xl flex-wrap items-center justify-between gap-3 rounded-card border border-line bg-surface/95 px-4 py-3 shadow-2xl backdrop-blur-md"
          >
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-brand-subtle px-2.5 py-0.5 text-xs font-extrabold text-brand">
                  {guidedTour.index + 1}/{waypoints.length}
                </span>
                <span className="truncate text-sm font-extrabold text-fg">{activeWaypoint.label}</span>
                <span className="text-xs font-semibold text-fg-muted">
                  {guidedTour.paused
                    ? 'Đã tạm dừng'
                    : guidedTour.phase === 'traveling'
                      ? 'Đang chuyển tầng…'
                      : guidedTour.phase === 'moving'
                        ? 'Đang đi tới trạm…'
                        : `Dừng ${guidedTour.remainingSec}s`}
                </span>
              </div>
              {activeWaypoint.note && (
                <p className="mt-1 line-clamp-2 text-xs text-fg-secondary">{activeWaypoint.note}</p>
              )}
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => apiRef.current.guided?.prev()}
                aria-label="Trạm trước"
                title="Trước"
                className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-control border border-line bg-surface-muted px-3 text-xs font-bold text-fg hover:bg-surface-hover"
              >
                <SkipBack className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => (guidedTour.paused ? apiRef.current.guided?.resume() : apiRef.current.guided?.pause())}
                className="inline-flex min-h-touch items-center gap-1.5 rounded-control bg-primary px-3.5 text-xs font-extrabold text-primary-foreground hover:bg-primary-hover"
              >
                {guidedTour.paused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                <span>{guidedTour.paused ? 'Tiếp tục' : 'Tạm dừng'}</span>
              </button>
              <button
                type="button"
                onClick={() => apiRef.current.guided?.next()}
                aria-label="Trạm tiếp theo"
                title="Sau"
                className="inline-flex min-h-touch min-w-touch items-center justify-center rounded-control border border-line bg-surface-muted px-3 text-xs font-bold text-fg hover:bg-surface-hover"
              >
                <SkipForward className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => apiRef.current.guided?.stop()}
                className="inline-flex min-h-touch items-center justify-center rounded-control border border-line bg-surface px-3 text-xs font-bold text-fg-secondary hover:bg-surface-hover"
              >
                Thoát
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Nút tròn góc phải */}
      <div className="absolute top-4 right-4 md:top-6 md:right-6 z-20 flex gap-3">
        {/* Điện thoại: nút nằm hàng dưới vì hàng trên đã đủ chỗ với logo */}
        {!preview && <button onClick={openHelp} data-testid="help-toggle" aria-haspopup="dialog" className={`absolute right-0 top-[3.75rem] md:static w-12 h-12 md:w-14 md:h-14 rounded-full bg-surface shadow-lg items-center justify-center hover:scale-105 transition-transform md:flex ${guidedTour || showMenu ? 'hidden' : 'flex'}`} aria-label="Hướng dẫn và câu hỏi thường gặp" title="Hướng dẫn (H)">
          <CircleHelp className="w-6 h-6 text-fg" />
        </button>}
        {!preview && <button onClick={() => setMuted((v) => !v)} aria-pressed={muted} className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-surface shadow-lg flex items-center justify-center hover:scale-105 transition-transform" aria-label={muted ? 'Bật tiếng' : 'Tắt tiếng'} title={muted ? 'Bật tiếng' : 'Tắt tiếng'}>
          {muted ? <VolumeX className="w-6 h-6 text-fg" /> : <Volume2 className="w-6 h-6 text-fg" />}
        </button>}
        {!preview && <button onClick={toggleView} data-testid="view-toggle" data-view={viewMode} className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-surface shadow-lg flex items-center justify-center hover:scale-105 transition-transform" aria-label={firstPerson ? 'Góc nhìn thứ ba' : 'Góc nhìn thứ nhất'} title={firstPerson ? 'Góc nhìn thứ ba (V)' : 'Góc nhìn thứ nhất (V)'}>
          {firstPerson ? <PersonStanding className="w-6 h-6 text-fg" /> : <ScanEye className="w-6 h-6 text-fg" />}
        </button>}
        {!preview && tourCharacters.length > 1 && <button onClick={() => { setShowMenu(false); if (showCharacters) finishCharacters(); else { apiRef.current.standUp?.(); setShowCharacters(true); } }} className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-surface shadow-lg flex items-center justify-center hover:scale-105 transition-transform" aria-label="Chọn nhân vật" title="Chọn nhân vật">
          <UserRound className="w-6 h-6 text-fg" />
        </button>}
        {!preview && <button onClick={() => { if (showCharacters) finishCharacters(); setShowMenu((v) => !v); }} className="w-12 h-12 md:w-14 md:h-14 rounded-full bg-surface shadow-lg flex items-center justify-center hover:scale-105 transition-transform" aria-label="Menu">
          {showMenu ? <X className="w-6 h-6 text-fg" /> : <Menu className="w-6 h-6 text-fg" />}
        </button>}
      </div>

      {/* Menu danh sách điểm */}
      {showMenu && !preview && (
        <div className="absolute top-20 md:top-24 right-4 md:right-6 z-30 w-72 max-h-[70vh] overflow-y-auto bg-surface rounded-card shadow-2xl p-3">
          {waypoints.length > 0 && (
            <div className="pb-3 mb-2 border-b border-line">
              <button
                type="button"
                data-testid="guided-tour-start"
                onClick={startGuidedTour}
                className="w-full min-h-touch flex items-center justify-center gap-2 rounded-control bg-primary px-3 py-2 text-xs font-extrabold uppercase tracking-wider text-primary-foreground hover:bg-primary-hover"
              >
                <Compass className="w-4 h-4" />
                <span>Hành trình gợi ý</span>
              </button>
            </div>
          )}
          {floors.length > 1 && (
            <div className="pb-3 mb-2 border-b border-line">
              <p className="px-2 pb-2 text-xs font-bold uppercase tracking-wider text-fg-muted">Chọn tầng</p>
              <div className="flex flex-wrap gap-2 px-2">
                {floors.map((f) => {
                  const active = f.id === currentFloor;
                  const soon = f.status !== 'open';
                  return (
                    <button key={f.id} data-menu-floor={f.id} onClick={() => goFloor(f.id)} disabled={soon || active || !!travel} aria-current={active ? 'true' : undefined} title={f.name}
                      className={`px-3 py-2 rounded-control text-xs font-bold text-left ${active ? 'bg-primary text-primary-foreground' : soon ? 'bg-surface-muted text-fg-subtle opacity-60 cursor-not-allowed' : 'bg-surface-muted text-fg hover:bg-surface-hover'}`}>
                      {f.name}{soon && ' · Sắp mở'}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <p className="px-2 pb-2 text-xs font-bold uppercase tracking-wider text-fg-muted">Điểm tham quan</p>
          {floorSpots.map(({ node: n }) => (
            <button key={n.id} onClick={() => goTo(n.id)} className="w-full flex items-center gap-3 p-2 rounded-panel hover:bg-surface-muted text-left">
              <img src={getNodeThumb(n)} alt="" className="w-12 h-12 rounded-lg object-cover" />
              <span className="min-w-0">
                <span className="block text-sm font-bold text-fg truncate">{n.name}</span>
                <span className="block text-xs text-fg-muted truncate">{n.category}</span>
              </span>
            </button>
          ))}
          <button onClick={openHelp} className="w-full mt-2 min-h-touch flex items-center gap-2 px-2 py-2 rounded-panel hover:bg-surface-muted text-left text-sm font-bold text-fg">
            <CircleHelp className="w-4 h-4 text-primary" aria-hidden="true" />
            <span>Hướng dẫn và câu hỏi thường gặp</span>
          </button>
          <button onClick={() => { setPerf(!showPerf); setShowMenu(false); }} data-testid="perf-toggle" className="w-full mt-2 px-2 py-2 rounded-panel hover:bg-surface-muted text-left text-sm font-bold text-fg">
            {showPerf ? 'Ẩn thông số khung hình' : 'Hiện thông số khung hình'}
          </button>
          <div className="mt-2 pt-3 border-t text-xs text-fg-muted px-2 space-y-1">
            <p><b>W A S D</b> / <b>phím mũi tên</b>: di chuyển · <b>Shift</b>: chạy</p>
            {firstPerson
              ? <p><b>Kéo chuột</b>: nhìn xung quanh</p>
              : <p><b>Kéo chuột</b>: xoay camera · <b>Cuộn</b>: phóng to/thu nhỏ</p>}
            <p><b>Click sàn</b>: đi tới · <b>E</b>: xem điểm gần nhất · <b>M</b>: bản đồ</p>
            <p><b>V</b>: đổi góc nhìn thứ nhất / thứ ba · <b>F</b>: thông số khung hình · <b>H</b>: hướng dẫn</p>
          </div>
        </div>
      )}

      {/* Bảng chọn nhân vật: nhân vật đổi ngay trên cảnh phía sau bảng */}
      {showCharacters && ready && !preview && (
        <section role="dialog" aria-label="Chọn nhân vật" data-testid="character-picker" data-loading={characterLoading} className="absolute z-30 inset-x-4 bottom-4 md:inset-x-auto md:bottom-auto md:top-24 md:right-6 md:w-80 max-h-[50vh] md:max-h-[75vh] flex flex-col bg-surface rounded-card shadow-2xl p-4">
          <h2 className="text-lg font-extrabold text-fg">Chọn nhân vật</h2>
          <p className="text-sm text-fg-muted mb-3">Chọn người đồng hành đi tham quan công trình cùng bạn.</p>
          <div className="min-h-0 overflow-y-auto space-y-2">
            {tourCharacters.map((c) => {
              const active = c.id === characterId;
              return (
                <button key={c.id} onClick={() => pickCharacter(c.id)} aria-pressed={active} data-character-id={c.id} className={`w-full flex items-center gap-3 p-3 rounded-panel border-2 text-left transition-colors ${active ? 'border-primary bg-surface-muted' : 'border-line hover:bg-surface-hover'}`}>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-fg">{c.name}</span>
                    {c.description && <span className="block text-xs text-fg-muted">{c.description}</span>}
                  </span>
                  {active && (characterLoading
                    ? <span className="text-xs font-semibold text-fg-muted flex-none" role="status">Đang tải…</span>
                    : <Check className="w-5 h-5 text-primary flex-none" />)}
                </button>
              );
            })}
          </div>
          {characterFailed && <p role="alert" className="mt-2 text-sm font-semibold text-primary-strong">Không tải được {characterFailed}. Vui lòng thử lại hoặc chọn nhân vật khác.</p>}
          <button autoFocus onClick={finishCharacters} className="mt-3 flex-none py-3 rounded-control bg-primary font-extrabold uppercase text-primary-foreground hover:bg-primary-hover shadow-lg shadow-primary/30">Đi tham quan</button>
        </section>
      )}

      {/* Hướng dẫn điều khiển lúc mới vào */}
      {ready && showHint && !panelOpen && tour.branding?.showControlsHint !== false && (
        <div className="absolute left-1/2 top-1/2 -translate-x-1/2 translate-y-16 z-20 pointer-events-none max-w-[90vw] bg-surface/95 rounded-card shadow-xl px-6 py-4 text-center">
          {tour.branding?.welcomeTitle && (
            <h3 className="text-base font-extrabold text-fg mb-1">{tour.branding.welcomeTitle}</h3>
          )}
          {tour.branding?.welcomeDesc && (
            <p className="text-xs text-fg-secondary mb-3 max-w-md mx-auto">{tour.branding.welcomeDesc}</p>
          )}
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
          <p className="mt-1 text-xs text-fg-secondary">{isTouch ? 'Cần trợ giúp, bấm nút dấu hỏi ở góc trên' : 'Cần trợ giúp, nhấn H hoặc bấm nút dấu hỏi ở góc trên'}</p>
        </div>
      )}

      {/* Gợi ý khi đứng gần một điểm */}
      {nearPoint && !panelOpen && !showMap && (
        <button
          onClick={() => openTarget(nearby)}
          className="absolute bottom-36 left-1/2 -translate-x-1/2 z-20 max-w-[90vw] bg-surface rounded-full shadow-xl pl-5 pr-5 py-3 flex items-center gap-3 hover:scale-105 transition-transform"
        >
          <span className="text-sm font-bold text-fg truncate">{nearPoint.point.title}</span>
          {!isTouch && <kbd className="text-xs font-bold bg-overlay text-on-overlay rounded-control px-2 py-1">E</kbd>}
          <Eye className="w-4 h-4 text-primary flex-none" />
        </button>
      )}

      {nearby?.startsWith('seat:') && !panelOpen && !showMap && (
        <button
          onClick={() => openTarget(nearby)}
          data-testid="seat-prompt"
          className="absolute bottom-36 left-1/2 -translate-x-1/2 z-20 max-w-[90vw] bg-surface rounded-full shadow-xl pl-5 pr-5 py-3 flex items-center gap-3 hover:scale-105 transition-transform"
        >
          <span className="text-sm font-bold text-fg truncate">Ngồi xuống</span>
          {!isTouch && <kbd className="text-xs font-bold bg-overlay text-on-overlay rounded-control px-2 py-1">E</kbd>}
          <Armchair className="w-4 h-4 text-primary flex-none" />
        </button>
      )}

      {seated && !panelOpen && !showMap && (
        <button
          onClick={() => apiRef.current.standUp?.()}
          data-testid="stand-up"
          className="absolute bottom-36 left-1/2 -translate-x-1/2 z-20 max-w-[90vw] bg-surface rounded-full shadow-xl pl-5 pr-5 py-3 flex items-center gap-3 hover:scale-105 transition-transform"
        >
          <span className="text-sm font-bold text-fg truncate">Đứng lên</span>
          {!isTouch && <kbd className="text-xs font-bold bg-overlay text-on-overlay rounded-control px-2 py-1">E</kbd>}
        </button>
      )}

      {nearFrame && !panelOpen && !showMap && (
        <button
          onClick={() => openTarget(nearby)}
          className="absolute bottom-36 left-1/2 -translate-x-1/2 z-20 max-w-[90vw] bg-surface rounded-full shadow-xl pl-5 pr-5 py-3 flex items-center gap-3 hover:scale-105 transition-transform"
        >
          <span className="text-sm font-bold text-fg truncate">{nearFrame.image.title || 'Ảnh trưng bày'}</span>
          {!isTouch && <kbd className="text-xs font-bold bg-overlay text-on-overlay rounded-control px-2 py-1">E</kbd>}
          <Eye className="w-4 h-4 text-primary flex-none" />
        </button>
      )}

      {nearNode && !panelOpen && !showMap && (
        <button
          onClick={() => openSpot(nearNode.id)}
          className="absolute bottom-36 left-1/2 -translate-x-1/2 z-20 bg-surface rounded-full shadow-xl pl-2 pr-5 py-2 flex items-center gap-3 hover:scale-105 transition-transform"
        >
          <img src={getNodeThumb(nearNode)} alt="" className="w-10 h-10 rounded-full object-cover" />
          <span className="text-sm font-bold text-fg">{nearNode.name}</span>
          {!isTouch && <kbd className="text-xs font-bold bg-overlay text-on-overlay rounded-control px-2 py-1">E</kbd>}
          <Eye className="w-4 h-4 text-primary" />
        </button>
      )}

      {/* Nút MAP VIEW giữa đáy */}
      {!preview && !panelOpen && (
        <button onClick={() => setShowMap(true)} className="group absolute bottom-0 left-1/2 -translate-x-1/2 z-20 w-56 h-28 rounded-t-full bg-surface shadow-2xl flex flex-col items-center justify-end pb-2 hover:-translate-y-1 transition-transform">
          {floorMap?.image && <img src={floorMap.image} alt="" className="w-24 h-16 object-contain mb-1 group-hover:scale-110 transition-transform" />}
          <span className="text-xs font-extrabold tracking-wider text-fg flex items-center gap-1"><MapIcon className="w-3.5 h-3.5" /> MAP VIEW</span>
        </button>
      )}

      {/* Cần điều khiển ảo */}
      {joyShown && (
        <div ref={joyBase} data-testid="joystick" onTouchStart={onJoyStart} onTouchMove={onJoy} onTouchEnd={endJoy} onTouchCancel={endJoy} className="absolute left-6 bottom-8 z-20 w-28 h-28 rounded-full bg-surface/40 border-2 border-surface/80 backdrop-blur-sm">
          <div ref={knobRef} className="absolute left-1/2 top-1/2 w-12 h-12 -ml-6 -mt-6 rounded-full bg-surface shadow-lg" />
        </div>
      )}

      {/* Thang máy: bảng nút trong cabin, đang đi tới tầng nào, tải tầng lỗi */}
      {!preview && inCabin && !panelOpen && !showMap && floors.length > 0 && (
        <div className="absolute right-4 md:right-6 top-1/2 -translate-y-1/2 z-20">
          <ElevatorPanel floors={floors} currentId={currentFloor} targetId={travel?.id ?? null} onSelect={goFloor} muted={muted} />
        </div>
      )}
      {travel && (
        <p role="status" className="absolute top-20 md:top-24 left-1/2 -translate-x-1/2 z-20 bg-surface rounded-full shadow-xl px-5 py-2 text-sm font-bold text-fg">Đang đến {travel.name}…</p>
      )}
      {floorError && (
        <p role="alert" data-testid="floor-error" className="absolute top-20 md:top-24 left-1/2 -translate-x-1/2 z-30 bg-surface rounded-full shadow-xl px-5 py-2 text-sm font-bold text-primary-strong">{floorError}</p>
      )}

      {showHelp && <HelpCenter title="Hướng dẫn tham quan" topics={TOUR_HELP} onClose={closeHelp} />}

      {/* BẢN ĐỒ */}
      {showMap && floorMap && (
        <FloorMap floors={floors} currentId={currentFloor} map={floorMap} spots={floorSpots} playerDotRef={playerDotRef} onSelectFloor={goFloor} onGoTo={goTo} onClose={() => setShowMap(false)} />
      )}

      {/* BẢNG ẢNH THẬT (kiểu SIT: cảnh 3D bên trái bị làm mờ, bảng trắng bên phải) */}
      {selected && (
        <div className="fixed inset-0 z-40 flex">
          <div className="hidden md:block flex-1 backdrop-blur-md bg-surface/10" onClick={() => setSelected(null)} />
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
                <button onClick={() => open360(selected.id)} className="py-4 rounded-card bg-primary font-extrabold uppercase text-primary-foreground hover:bg-primary-hover shadow-lg shadow-primary/30">Xem ảnh 360°</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedExhibit && (
        <ExhibitPanel
          image={selectedExhibit.image}
          imageUrl={selectedExhibit.imageUrl}
          imageId={selectedExhibit.imageId}
          items={selectedExhibit.items ?? []}
          index={selectedExhibit.index ?? 0}
          onSelectIndex={(idx) => {
            const list = selectedExhibit.items ?? [];
            const next = list[idx];
            if (!next) return;
            setSelectedExhibit({ image: next.image, imageUrl: next.url, items: list, index: idx, imageId: next.imageId });
          }}
          onClose={() => setSelectedExhibit(null)}
        />
      )}

      {/* BẢNG ĐIỂM THÔNG TIN TRONG PHÒNG */}
      {selectedPoint && (
        <div className="fixed inset-0 z-40 flex">
          <div className="hidden md:block flex-1 backdrop-blur-md bg-surface/10" onClick={() => setSelectedPoint(null)} />
          <div className="w-full md:w-[46%] md:min-w-[520px] h-full bg-surface shadow-2xl overflow-y-auto animate-[slideIn_.35s_ease-out]">
            <div className="flex justify-end p-4">
              <button onClick={() => setSelectedPoint(null)} className="w-11 h-11 rounded-full bg-surface shadow-lg flex items-center justify-center" aria-label="Đóng"><X className="w-5 h-5" /></button>
            </div>
            <div className="px-6 md:px-10 pb-8">
              {selectedPoint.point.tag && <p className="text-xs font-bold uppercase tracking-wider text-primary-strong mb-2">{selectedPoint.point.tag}</p>}
              <h2 className="text-3xl md:text-4xl font-extrabold text-fg leading-tight mb-4">{selectedPoint.point.title}</h2>
              <p className="text-base md:text-lg text-fg-secondary leading-relaxed">{selectedPoint.point.desc}</p>
              {selectedPoint.point.specs?.length > 0 && (
                <table className="w-full mt-6 text-sm">
                  <tbody>
                    {selectedPoint.point.specs.map((s) => (
                      <tr key={s.label} className="border-t border-line">
                        <th scope="row" className="py-2 pr-4 text-left font-bold text-fg align-top w-2/5">{s.label}</th>
                        <td className="py-2 text-fg-secondary">{String(s.value)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <div className={`grid gap-3 mt-8 ${pointNode ? 'grid-cols-2' : 'grid-cols-1'}`}>
                <button onClick={() => setSelectedPoint(null)} className="py-4 rounded-card bg-surface border-2 border-line font-extrabold uppercase text-fg hover:bg-surface-hover">Quay lại</button>
                {pointNode && (
                  <button onClick={() => open360(pointNode.id)} className="py-4 rounded-card bg-primary font-extrabold uppercase text-primary-foreground hover:bg-primary-hover shadow-lg shadow-primary/30">Xem ảnh 360°</button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      </>
      )}
    </div>
  );
}
