// Đạo cụ 3D chuẩn hoá (bục trưng bày, tủ kính, quầy, ghế băng, chậu cây, vách ngăn, mô hình .glb)
// dựng từ hình khối nhẹ (< 500 tam giác) + vật liệu PBR dùng chung (ctx.mat, không mutate).
import { disposeTree } from './dispose.js';

export const PROP_CATALOG = Object.freeze({
  pedestal: Object.freeze({
    label: 'Bục trưng bày',
    w: 0.8,
    d: 0.8,
    h: 1.05,
    supportsModel: true,
    defaultColor: '#F7F3EC',
  }),
  'glass-case': Object.freeze({
    label: 'Tủ kính hiện vật',
    w: 0.9,
    d: 0.9,
    h: 1.8,
    supportsModel: true,
    defaultColor: '#1E376C',
  }),
  'info-desk': Object.freeze({
    label: 'Quầy tư vấn',
    w: 1.6,
    d: 0.75,
    h: 0.8,
    supportsModel: false,
    defaultColor: '#F7F3EC',
  }),
  bench: Object.freeze({
    label: 'Ghế băng triển lãm',
    w: 1.6,
    d: 0.55,
    h: 0.46,
    supportsModel: false,
    defaultColor: '#D9A35E',
  }),
  planter: Object.freeze({
    label: 'Chậu cây trang trí',
    w: 0.6,
    d: 0.6,
    h: 1.35,
    supportsModel: false,
    defaultColor: '#1E376C',
  }),
  divider: Object.freeze({
    label: 'Vách ngăn di động',
    w: 2.0,
    d: 0.25,
    h: 2.1,
    supportsModel: false,
    defaultColor: '#F7F3EC',
  }),
  'glb-model': Object.freeze({
    label: 'Mô hình 3D (.glb)',
    w: 1.0,
    d: 1.0,
    h: 1.6,
    supportsModel: true,
    defaultColor: '#C9CED6',
  }),
  'block-box': Object.freeze({
    label: 'Khối hộp / Bục sàn',
    w: 1.2,
    d: 1.2,
    h: 0.5,
    supportsModel: false,
    isCustomBlock: true,
    defaultColor: '#F7F3EC',
    defaultMaterial: 'wallPaint',
  }),
  'block-wall': Object.freeze({
    label: 'Tường lửng / Vách ngăn',
    w: 2.4,
    d: 0.2,
    h: 1.6,
    supportsModel: false,
    isCustomBlock: true,
    defaultColor: '#E8E4DA',
    defaultMaterial: 'wallPaint',
  }),
  'block-cylinder': Object.freeze({
    label: 'Khối trụ tròn',
    w: 1.0,
    d: 1.0,
    h: 1.2,
    supportsModel: false,
    isCustomBlock: true,
    defaultColor: '#F7F3EC',
    defaultMaterial: 'wallPaint',
  }),
  'block-sphere': Object.freeze({
    label: 'Khối cầu trang trí',
    w: 0.9,
    d: 0.9,
    h: 0.9,
    supportsModel: false,
    isCustomBlock: true,
    defaultColor: '#1E376C',
    defaultMaterial: 'metal',
  }),
  'block-arch': Object.freeze({
    label: 'Cổng vòm trưng bày',
    w: 2.4,
    d: 0.35,
    h: 2.8,
    supportsModel: false,
    isCustomBlock: true,
    defaultColor: '#1E376C',
    defaultMaterial: 'wallPaint',
  }),
});

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const round3 = (v) => Math.round(v * 1000) / 1000;
const CUSTOM_MATERIALS = new Set(['wallPaint', 'wood', 'glass', 'metal']);

/** Tính kích thước & thuộc tính vật lý hiệu lực của prop: { w, d, h, y, rot, material, collidable }. */
export function propDimensions(prop) {
  const def = PROP_CATALOG[prop?.kind];
  const rot = isNum(prop?.rot) ? prop.rot : 0;
  const y = isNum(prop?.y) ? clamp(prop.y, 0, 6) : 0;
  const baseW = isNum(prop?.w) ? clamp(prop.w, 0.2, 20) : (def?.w ?? 0.8);
  const baseD = isNum(prop?.d) ? clamp(prop.d, 0.2, 20) : (def?.d ?? 0.8);
  const baseH = isNum(prop?.h) ? clamp(prop.h, 0.1, 8) : (def?.h ?? 1.0);
  const mul = def?.isCustomBlock && isNum(prop?.scale) && prop.scale > 0 ? prop.scale : 1;
  const w = round3(baseW * mul);
  const d = round3(baseD * mul);
  const h = round3(baseH * mul);
  const material = CUSTOM_MATERIALS.has(prop?.material) ? prop.material : (def?.defaultMaterial || 'wallPaint');
  const collidable = prop?.collidable !== false && y < 1.8;
  return { w, d, h, y: round3(y), rot, material, collidable };
}

/** Tính vùng chiếm sàn { w, d, rot } của một prop theo PROP_CATALOG. */
export function propFootprint(prop) {
  const def = PROP_CATALOG[prop?.kind];
  const rot = isNum(prop?.rot) ? prop.rot : 0;
  if (!def) return { w: 0.8, d: 0.8, rot };
  if (prop?.kind === 'glb-model' && !isNum(prop?.w) && !isNum(prop?.d)) {
    let { w, d } = def;
    if (isNum(prop.scale) && prop.scale > 0) {
      const ratio = prop.scale / def.h;
      w = round3(clamp(def.w * ratio, 0.6, 3.5));
      d = round3(clamp(def.d * ratio, 0.6, 3.5));
    }
    return { w, d, rot };
  }
  const dims = propDimensions(prop);
  return { w: dims.w, d: dims.d, rot: dims.rot };
}

/** Sinh danh sách collider của một prop (rỗng nếu collidable=false hoặc y >= 1.8; block-arch tách 2 trụ để đi xuyên qua). */
export function propColliders(prop) {
  const dims = propDimensions(prop);
  if (!dims.collidable) return [];
  const px = isNum(prop?.x) ? prop.x : 0;
  const pz = isNum(prop?.z) ? prop.z : 0;
  if (prop?.kind === 'block-arch') {
    const pillarW = Math.min(0.4, dims.w * 0.18);
    if (dims.w - 2 * pillarW >= 0.9) {
      const offset = dims.w / 2 - pillarW / 2;
      const rad = (-dims.rot * Math.PI) / 180;
      const cs = Math.cos(rad);
      const sn = Math.sin(rad);
      return [-offset, offset].map((lx) => ({
        x: round3(px + lx * cs),
        z: round3(pz - lx * sn),
        w: round3(pillarW),
        d: dims.d,
        rot: dims.rot,
      }));
    }
  }
  const fp = propFootprint(prop);
  return [{ x: px, z: pz, w: fp.w, d: fp.d, rot: fp.rot }];
}

function addBox(THREE, parent, w, h, d, mat, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function buildPedestal(THREE, ctx, item, def, color) {
  const { w, d, h } = def;
  const plinthH = 0.08;
  const capH = 0.06;
  const bodyH = h - plinthH - capH;
  addBox(THREE, item, w, plinthH, d, ctx.mat('metal', { color: '#1E376C' }), 0, plinthH / 2, 0);
  addBox(THREE, item, w - 0.08, bodyH, d - 0.08, ctx.mat('wallPaint', { color }), 0, plinthH + bodyH / 2, 0);
  addBox(THREE, item, w, capH, d, ctx.mat('plastic', { color }), 0, h - capH / 2, 0);
  return h;
}

function buildGlassCase(THREE, ctx, item, def, color) {
  const { w, d, h } = def;
  const baseH = 0.85;
  const deckH = 0.04;
  const capH = 0.04;
  const glassH = h - baseH - capH;
  addBox(THREE, item, w, baseH - deckH, d, ctx.mat('wallPaint', { color }), 0, (baseH - deckH) / 2, 0);
  addBox(THREE, item, w - 0.04, deckH, d - 0.04, ctx.mat('metal', { color: '#C9CED6' }), 0, baseH - deckH / 2, 0);
  addBox(
    THREE,
    item,
    w - 0.06,
    glassH,
    d - 0.06,
    ctx.mat('glass', { color: '#CFE8F5', opacity: 0.28 }),
    0,
    baseH + glassH / 2,
    0,
  );
  addBox(THREE, item, w - 0.02, capH, d - 0.02, ctx.mat('metal', { color: '#475569' }), 0, h - capH / 2, 0);
  return baseH;
}

function buildInfoDesk(THREE, ctx, item, def, color) {
  const { w, d, h } = def;
  const topH = 0.06;
  const bodyH = h - topH;
  addBox(THREE, item, w - 0.08, 0.08, d - 0.1, ctx.mat('metal', { color: '#1E376C' }), 0, 0.04, 0);
  addBox(THREE, item, w - 0.06, bodyH, d - 0.08, ctx.mat('wallPaint', { color }), 0, bodyH / 2, 0);
  addBox(THREE, item, w, topH, d, ctx.mat('wood', { color: '#D9A35E' }), 0, h - topH / 2, 0);
  addBox(
    THREE,
    item,
    w * 0.72,
    h * 0.45,
    0.02,
    ctx.mat('plastic', { color: '#1E376C' }),
    0,
    h * 0.46,
    (d - 0.08) / 2 + 0.01,
  );
}

function buildBench(THREE, ctx, item, def, color) {
  const { w, d, h } = def;
  const seatH = 0.08;
  const legH = h - seatH;
  const legMat = ctx.mat('metal', { color: '#334155' });
  addBox(THREE, item, w, seatH, d, ctx.mat('wood', { color }), 0, h - seatH / 2, 0);
  const legX = w / 2 - 0.16;
  addBox(THREE, item, 0.08, legH, d - 0.08, legMat, -legX, legH / 2, 0);
  addBox(THREE, item, 0.08, legH, d - 0.08, legMat, legX, legH / 2, 0);
  addBox(THREE, item, w - 0.32, 0.05, 0.05, legMat, 0, 0.16, 0);
}

function buildPlanter(THREE, ctx, item, def, color) {
  const potH = 0.52;
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.26, 0.2, potH, 24),
    ctx.mat('plastic', { color }),
  );
  pot.position.y = potH / 2;
  item.add(pot);

  const soil = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.24, 0.04, 20),
    ctx.mat('paint', { color: '#451A03' }),
  );
  soil.position.y = potH - 0.01;
  item.add(soil);

  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.04, 0.42, 12),
    ctx.mat('wood', { color: '#78350F' }),
  );
  stem.position.y = potH + 0.2;
  item.add(stem);

  const leafMat = ctx.mat('paint', { color: '#15803D' });
  const lowCanopy = addBox(THREE, item, 0.4, 0.28, 0.4, leafMat, 0, 0.96, 0);
  lowCanopy.rotation.y = Math.PI / 4;
  const topCanopy = addBox(THREE, item, 0.28, 0.26, 0.28, leafMat, 0, 1.22, 0);
  topCanopy.rotation.set(0.1, Math.PI / 8, 0.08);
}

function buildDivider(THREE, ctx, item, def, color) {
  const { w, d, h } = def;
  const footH = 0.04;
  const frameMat = ctx.mat('metal', { color: '#475569' });
  const footX = w / 2 - 0.22;
  addBox(THREE, item, 0.1, footH, d, frameMat, -footX, footH / 2, 0);
  addBox(THREE, item, 0.1, footH, d, frameMat, footX, footH / 2, 0);
  const panelH = h - footH - 0.06;
  addBox(THREE, item, w - 0.1, panelH, 0.08, ctx.mat('fabric', { color }), 0, footH + panelH / 2, 0);
  addBox(THREE, item, w, 0.06, 0.1, frameMat, 0, h - 0.03, 0);
  addBox(THREE, item, 0.05, h - footH, 0.1, frameMat, -w / 2 + 0.025, footH + (h - footH) / 2, 0);
  addBox(THREE, item, 0.05, h - footH, 0.1, frameMat, w / 2 - 0.025, footH + (h - footH) / 2, 0);
}

function buildGlbBase(THREE, ctx, item, color) {
  const baseH = 0.04;
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.45, 0.48, baseH, 32),
    ctx.mat('metal', { color }),
  );
  base.position.y = baseH / 2;
  item.add(base);
  return baseH;
}

function blockMaterial(ctx, matKind, color) {
  return matKind === 'glass' ? ctx.mat('glass', { color, opacity: 0.34 }) : ctx.mat(matKind, { color });
}

function buildCustomBlock(THREE, ctx, item, kind, dims, color) {
  const mat = blockMaterial(ctx, dims.material, color);
  if (kind === 'block-box' || kind === 'block-wall') {
    addBox(THREE, item, dims.w, dims.h, dims.d, mat, 0, dims.h / 2, 0);
    return;
  }
  if (kind === 'block-cylinder') {
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 36), mat);
    cyl.scale.set(dims.w, dims.h, dims.d);
    cyl.position.y = dims.h / 2;
    item.add(cyl);
    return;
  }
  if (kind === 'block-sphere') {
    const sph = new THREE.Mesh(new THREE.SphereGeometry(0.5, 22, 12), mat);
    sph.scale.set(dims.w, dims.h, dims.d);
    sph.position.y = dims.h / 2;
    item.add(sph);
    return;
  }
  if (kind === 'block-arch') {
    const pillarW = Math.min(0.4, dims.w * 0.18);
    const beamH = Math.min(0.45, dims.h * 0.2);
    const pillarH = Math.max(0.05, dims.h - beamH);
    const offset = dims.w / 2 - pillarW / 2;
    addBox(THREE, item, pillarW, pillarH, dims.d, mat, -offset, pillarH / 2, 0);
    addBox(THREE, item, pillarW, pillarH, dims.d, mat, offset, pillarH / 2, 0);
    addBox(THREE, item, dims.w, beamH, dims.d, mat, 0, dims.h - beamH / 2, 0);
  }
}

/** Đếm tổng tam giác trong cây 3D vừa tải để kiểm tra ngân sách WebGL runtime. */
function countSceneTriangles(root) {
  let tris = 0;
  root.traverse((obj) => {
    const geo = obj.geometry;
    if (!obj.isMesh || !geo) return;
    if (geo.index) tris += Math.floor(geo.index.count / 3);
    else if (geo.attributes?.position) tris += Math.floor(geo.attributes.position.count / 3);
  });
  return tris;
}

const SAFE_PROP_ASSET_RE = /^\/(?:uploads|models|panos)\/[A-Za-z0-9_.\-/]+$/;
const MAX_RUNTIME_PROP_TRIS = 15000;

/** Tải bất đồng bộ mô hình .glb vào holder; tự huỷ nếu holder hoặc rootGroup đã disposed. */
export async function loadPropModel(THREE, holder, rootGroup, modelUrl, targetScale, deps = null) {
  if (typeof modelUrl !== 'string' || modelUrl.includes('..') || !SAFE_PROP_ASSET_RE.test(modelUrl)) {
    return null;
  }
  try {
    const loaderMod = deps?.GLTFLoader
      ? { GLTFLoader: deps.GLTFLoader }
      : await import('three/examples/jsm/loaders/GLTFLoader.js');
    const meshoptMod = deps?.MeshoptDecoder !== undefined
      ? { MeshoptDecoder: deps.MeshoptDecoder }
      : await import('three/examples/jsm/libs/meshopt_decoder.module.js');

    if (holder.userData?.disposed || rootGroup.userData?.disposed) return null;

    const loader = new loaderMod.GLTFLoader();
    if (meshoptMod.MeshoptDecoder && typeof loader.setMeshoptDecoder === 'function') {
      loader.setMeshoptDecoder(meshoptMod.MeshoptDecoder);
    }

    const loaded = await loader.loadAsync(modelUrl);
    if (!loaded?.scene) return null;

    if (holder.userData?.disposed || rootGroup.userData?.disposed) {
      disposeTree(loaded.scene);
      return null;
    }

    const model = loaded.scene;
    if (countSceneTriangles(model) > MAX_RUNTIME_PROP_TRIS) {
      disposeTree(model);
      return null;
    }
    model.traverse((obj) => {
      if (obj.isMesh) obj.receiveShadow = true;
    });
    const box = new THREE.Box3().setFromObject(model);
    if (!box.isEmpty()) {
      const size = box.getSize(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z);
      if (maxDim > 0 && isNum(targetScale) && targetScale > 0) {
        model.scale.multiplyScalar(targetScale / maxDim);
      }
      model.updateMatrixWorld(true);
      const scaledBox = new THREE.Box3().setFromObject(model);
      const center = scaledBox.getCenter(new THREE.Vector3());
      model.position.x -= center.x;
      model.position.z -= center.z;
      model.position.y -= scaledBox.min.y;
    }
    holder.add(model);
    return model;
  } catch {
    return null;
  }
}

/** Dựng đồng bộ toàn bộ danh sách props -> { group, colliders }. */
export function buildProps(THREE, ctx, propsList = []) {
  const group = new THREE.Group();
  group.name = 'props';
  const colliders = [];
  if (!Array.isArray(propsList) || propsList.length === 0) return { group, colliders };

  propsList.forEach((prop, idx) => {
    if (!prop || typeof prop !== 'object') return;
    const def = PROP_CATALOG[prop.kind];
    if (!def) return;

    const dims = propDimensions(prop);
    const item = new THREE.Group();
    item.name = `prop:${prop.id ?? idx}`;
    const px = isNum(prop.x) ? prop.x : 0;
    const pz = isNum(prop.z) ? prop.z : 0;
    const rotDeg = dims.rot;
    item.position.set(px, dims.y, pz);
    item.rotation.y = (-rotDeg * Math.PI) / 180;

    const color = prop.color || def.defaultColor;
    let holderY = null;

    if (def.isCustomBlock) {
      buildCustomBlock(THREE, ctx, item, prop.kind, dims, color);
    } else {
      switch (prop.kind) {
        case 'pedestal': {
          const topY = buildPedestal(THREE, ctx, item, def, color);
          if (prop.modelUrl) holderY = topY;
          break;
        }
        case 'glass-case': {
          const deckY = buildGlassCase(THREE, ctx, item, def, color);
          if (prop.modelUrl) holderY = deckY;
          break;
        }
        case 'info-desk':
          buildInfoDesk(THREE, ctx, item, def, color);
          break;
        case 'bench':
          buildBench(THREE, ctx, item, def, color);
          break;
        case 'planter':
          buildPlanter(THREE, ctx, item, def, color);
          break;
        case 'divider':
          buildDivider(THREE, ctx, item, def, color);
          break;
        case 'glb-model':
          holderY = buildGlbBase(THREE, ctx, item, color);
          break;
        default:
          break;
      }
    }

    if (def.supportsModel && holderY !== null) {
      const holder = new THREE.Group();
      holder.name = 'prop-holder';
      holder.position.y = holderY;
      item.add(holder);
      if (prop.modelUrl && typeof window !== 'undefined') {
        const defaultScale = prop.kind === 'glb-model' ? 1.6 : 0.75;
        const targetScale = isNum(prop.scale) && prop.scale > 0 ? prop.scale : defaultScale;
        void loadPropModel(THREE, holder, group, prop.modelUrl, targetScale);
      }
    }

    group.add(item);
    colliders.push(...propColliders(prop));
  });

  return { group, colliders };
}
