// Cầu nối 2 chiều Three.js <-> Unity (.glb + manifest JSON):
// 1. Xuất phòng / vỏ tầng / cả tầng đã ghép ra file .glb sạch (nhúng đủ CanvasTexture & PBR, bung InstancedMesh để kéo
//    sửa từng vật thể trong Unity, lọc bỏ lưới viền hoạt hình LineSegments và nhãn Sprite).
// 2. Nạp ngược file .glb đã chỉnh sửa tay từ Unity (public/models/rooms/<id>.glb) về lại tour 3D mà vẫn giữ nguyên hệ
//    khung tranh CMS (frame:<id>), mặt cắt nhà búp bê, va chạm đi lại và hợp đồng phòng (0 lỗi, 0 cảnh báo).
import { LIMITS, countTriangles, frameLocal, isWallFrameOnOpenWall, pointLocal, seatLocal } from './contract.js';
import { disposeMaterial, disposeTree } from './dispose.js';

const TEXTURE_SLOTS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'emissiveMap', 'alphaMap', 'aoMap'];
const COLLIDER_PREFIX_RE = /^collider(?:_only)?[:_-]/i;
const HIDDEN_COLLIDER_RE = /^collider_only[:_-]/i;
export const EXTERIOR_MAX_TRIANGLES = 150000;

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const round3 = (v) => Math.round(v * 1000) / 1000;

function stripStrayCamerasAndLights(root) {
  const unwanted = [];
  let ptLights = 0;
  root.traverse((o) => {
    if (o === root) return;
    if (o.isCamera) {
      unwanted.push(o);
      return;
    }
    if (o.isLight) {
      if (o.isPointLight && ptLights < 2) ptLights++;
      else unwanted.push(o);
    }
  });
  for (const o of unwanted) {
    o.parent?.remove(o);
    o.dispose?.();
  }
}

function isolateMaterialsAndShadows(root) {
  const clonedMats = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    const cloneMat = (m) => {
      if (!m) return m;
      let c = clonedMats.get(m);
      if (!c) {
        c = m.clone();
        c.userData = { ...m.userData, shared: false };
        clonedMats.set(m, c);
      }
      return c;
    };
    o.material = Array.isArray(o.material) ? o.material.map(cloneMat) : cloneMat(o.material);
    const firstMat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (firstMat && !firstMat.transparent) {
      o.castShadow = true;
    }
    o.receiveShadow = true;
  });
}

async function loadRawGltfScene(glbUrl, deps = null) {
  const loaderMod = deps?.GLTFLoader
    ? { GLTFLoader: deps.GLTFLoader }
    : await import('three/examples/jsm/loaders/GLTFLoader.js');
  const meshoptMod = deps?.MeshoptDecoder !== undefined
    ? { MeshoptDecoder: deps.MeshoptDecoder }
    : await import('three/examples/jsm/libs/meshopt_decoder.module.js');

  const loader = new loaderMod.GLTFLoader();
  if (meshoptMod.MeshoptDecoder && typeof loader.setMeshoptDecoder === 'function') {
    loader.setMeshoptDecoder(meshoptMod.MeshoptDecoder);
  }

  const gltf = await loader.loadAsync(glbUrl);
  return gltf?.scene || null;
}

/** Đợi mọi ảnh texture bên trong cây Object3D tải xong trên trình duyệt (tối đa timeoutMs). */
export async function waitForGroupTextures(root, timeoutMs = 4000) {
  if (!root || typeof window === 'undefined') return;
  const pending = [];
  const seen = new Set();

  root.traverse((obj) => {
    if (!obj.material) return;
    const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
    for (const mat of mats) {
      if (!mat) continue;
      for (const slot of TEXTURE_SLOTS) {
        const tex = mat[slot];
        if (!tex || seen.has(tex)) continue;
        seen.add(tex);
        const img = tex.image || tex.source?.data;
        if (img && typeof img.addEventListener === 'function' && img.complete === false) {
          pending.push(
            new Promise((resolve) => {
              const done = () => {
                img.removeEventListener('load', done);
                img.removeEventListener('error', done);
                resolve();
              };
              img.addEventListener('load', done, { once: true });
              img.addEventListener('error', done, { once: true });
            }),
          );
        }
      }
    }
  });

  if (pending.length === 0) return;
  await Promise.race([
    Promise.all(pending),
    new Promise((resolve) => setTimeout(resolve, timeoutMs)),
  ]);
}

/**
 * Bung mọi THREE.InstancedMesh thành các THREE.Mesh con riêng lẻ trong một Group để trong Unity có thể click chọn,
 * kéo dời hoặc xoá từng chiếc ghế / chậu cây / bóng đèn độc lập.
 */
export function expandInstancedMeshes(THREE, root) {
  const targets = [];
  root.traverse((obj) => {
    if (obj.isInstancedMesh) targets.push(obj);
  });

  for (const inst of targets) {
    const parent = inst.parent;
    if (!parent) continue;
    const holder = new THREE.Group();
    holder.name = inst.name || 'instanced-group';
    holder.position.copy(inst.position);
    holder.quaternion.copy(inst.quaternion);
    holder.scale.copy(inst.scale);

    const mtx = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scl = new THREE.Vector3();
    const col = new THREE.Color();
    const colorMats = new Map();

    for (let i = 0; i < inst.count; i++) {
      inst.getMatrixAt(i, mtx);
      mtx.decompose(pos, quat, scl);
      let mat = inst.material;
      if (inst.instanceColor && mat && !Array.isArray(mat) && mat.color) {
        inst.getColorAt(i, col);
        const hex = col.getHexString();
        let cMat = colorMats.get(hex);
        if (!cMat) {
          cMat = mat.clone();
          cMat.userData = { ...mat.userData, shared: false };
          cMat.color = mat.color.clone().multiply(col);
          colorMats.set(hex, cMat);
        }
        mat = cMat;
      }
      const m = new THREE.Mesh(inst.geometry, mat);
      m.name = `${holder.name}_${i + 1}`;
      m.position.copy(pos);
      m.quaternion.copy(quat);
      m.scale.copy(scl);
      m.castShadow = inst.castShadow;
      m.receiveShadow = inst.receiveShadow;
      holder.add(m);
    }

    parent.add(holder);
    parent.remove(inst);
    inst.dispose?.();
  }
}

const SKIP_SPLIT_NAMES = new Set([
  'floor',
  'shell-floor',
  'ceiling',
  'auto-ceiling',
  'ceiling-leds',
  'auto-ceiling-lights',
]);

function copySplitAttribute(THREE, attr, remapList, pivotOffset = null) {
  const itemSize = attr.itemSize;
  const count = remapList.length;
  const Ctor = attr.isInterleavedBufferAttribute || !attr.array?.constructor
    ? Float32Array
    : attr.array.constructor;
  const out = new Ctor(count * itemSize);

  for (let i = 0; i < count; i++) {
    const srcIdx = remapList[i];
    const dst = i * itemSize;
    if (itemSize >= 1) out[dst] = attr.getX(srcIdx) - (pivotOffset ? pivotOffset[0] : 0);
    if (itemSize >= 2) out[dst + 1] = attr.getY(srcIdx) - (pivotOffset ? pivotOffset[1] : 0);
    if (itemSize >= 3) out[dst + 2] = attr.getZ(srcIdx) - (pivotOffset ? pivotOffset[2] : 0);
    if (itemSize >= 4) out[dst + 3] = attr.getW(srcIdx);
  }
  return new THREE.BufferAttribute(out, itemSize, Boolean(attr.normalized));
}

function canUniteBoxes(a, b, eps = 0.015) {
  if (
    a[0] - eps > b[3] || a[3] + eps < b[0] ||
    a[1] - eps > b[4] || a[4] + eps < b[1] ||
    a[2] - eps > b[5] || a[5] + eps < b[2]
  ) {
    return false;
  }

  const asx = a[3] - a[0];
  const asy = a[4] - a[1];
  const asz = a[5] - a[2];
  const ah = Math.max(asx, asz);
  const amax = Math.max(asx, asy, asz);

  const bsx = b[3] - b[0];
  const bsy = b[4] - b[1];
  const bsz = b[5] - b[2];
  const bh = Math.max(bsx, bsz);
  const bmax = Math.max(bsx, bsy, bsz);

  // R1: Tách các cạnh vuông góc chữ L (bàn chữ L, khung đố kính, vách tường góc)
  if ((asx > 1.2 && asx > 2.2 * asz && bsz > 1.2 && bsz > 2.2 * bsx) ||
      (bsx > 1.2 && bsx > 2.2 * bsz && asz > 1.2 && asz > 2.2 * asx)) {
    return false;
  }

  // R2: Tách cột / vách cao đứng chạm vào băng ghế / sàn thấp
  if ((asy > 2.1 && bsy < 1.2 && bh > 1.0) || (bsy > 2.1 && asy < 1.2 && ah > 1.0)) {
    return false;
  }

  // R3: Tách đồ vật đặt trên mặt bàn / sân khấu / sàn lớn, chỉ giữ chân bàn gắn với mặt bàn
  const aIsBig = ah >= bh;
  const big = aIsBig ? a : b;
  const small = aIsBig ? b : a;
  const bigH = aIsBig ? ah : bh;
  const smallH = aIsBig ? bh : ah;
  const bigSY = aIsBig ? asy : bsy;
  const smallSX = aIsBig ? bsx : asx;
  const smallSZ = aIsBig ? bsz : asz;
  const bigMax = aIsBig ? amax : bmax;
  const smallMax = aIsBig ? bmax : amax;

  if (bigH >= 1.1 && smallH < 0.85 * bigH) {
    if (small[1] >= big[4] - 0.04 && bigSY <= 0.9) return false;
    if (bigMax > 1.8 && smallMax < 0.62 * bigMax) {
      const isDeskLeg =
        Math.min(smallSX, smallSZ) <= 0.12 &&
        bigSY <= 0.12 &&
        big[1] >= 0.55 &&
        big[1] <= 0.88 &&
        small[4] <= big[4] + 0.03 &&
        small[1] <= 0.45;
      if (!isDeskLeg) return false;
    }
  }

  // R4: Tách các hàng ghế / bậc khán đài lớn nằm cạnh nhau
  if (ah > 2.0 && bh > 2.0) {
    const distXZ = Math.hypot((a[0] + a[3]) / 2 - (b[0] + b[3]) / 2, (a[2] + a[5]) / 2 - (b[2] + b[5]) / 2);
    if (distXZ > 0.55) return false;
  }

  return true;
}

/** Tách tập hợp tam giác rời nhau trong BufferGeometry thành các đảo độc lập theo partRecords / canUniteBoxes. */
export function extractMeshIslands(geo, eps = 0.015) {
  const pos = geo?.attributes?.position;
  if (!pos || pos.count === 0) return [];
  const rawIdx = geo.index ? geo.index.array : null;
  const triCount = rawIdx ? Math.floor(rawIdx.length / 3) : Math.floor(pos.count / 3);
  if (triCount === 0) return [];
  const getIdx = (k) => (rawIdx ? rawIdx[k] : k);

  let parts;
  const partRecords = Array.isArray(geo.userData?.partRecords) ? geo.userData.partRecords : null;
  if (partRecords && partRecords.length > 0) {
    parts = partRecords.map((rec) => {
      const tris = new Array(rec.triCount);
      for (let k = 0; k < rec.triCount; k++) tris[k] = rec.triStart + k;
      return {
        box: [...rec.box],
        tris,
        scopeKey: (rec.scopePath || [0]).join('/'),
      };
    });
  } else {
    const vMap = new Map();
    const triParent = new Int32Array(triCount);
    for (let i = 0; i < triCount; i++) triParent[i] = i;
    const findTri = (x) => {
      while (triParent[x] !== x) {
        triParent[x] = triParent[triParent[x]];
        x = triParent[x];
      }
      return x;
    };
    const uniteTri = (a, b) => {
      const ra = findTri(a);
      const rb = findTri(b);
      if (ra !== rb) triParent[rb] = ra;
    };

    for (let t = 0; t < triCount; t++) {
      for (let k = 0; k < 3; k++) {
        const vi = getIdx(t * 3 + k);
        const key = `${Math.round(pos.getX(vi) * 1000)},${Math.round(pos.getY(vi) * 1000)},${Math.round(pos.getZ(vi) * 1000)}`;
        const prev = vMap.get(key);
        if (prev !== undefined) uniteTri(t, prev);
        else vMap.set(key, t);
      }
    }

    const compMap = new Map();
    for (let t = 0; t < triCount; t++) {
      const r = findTri(t);
      let entry = compMap.get(r);
      if (!entry) {
        entry = { box: [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], tris: [], scopeKey: null };
        compMap.set(r, entry);
      }
      entry.tris.push(t);
      const b = entry.box;
      for (let k = 0; k < 3; k++) {
        const vi = getIdx(t * 3 + k);
        const x = pos.getX(vi);
        const y = pos.getY(vi);
        const z = pos.getZ(vi);
        if (x < b[0]) b[0] = x;
        if (y < b[1]) b[1] = y;
        if (z < b[2]) b[2] = z;
        if (x > b[3]) b[3] = x;
        if (y > b[4]) b[4] = y;
        if (z > b[5]) b[5] = z;
      }
    }
    parts = [...compMap.values()];
  }

  const pParent = new Int32Array(parts.length);
  for (let i = 0; i < parts.length; i++) pParent[i] = i;
  const findPart = (x) => {
    while (pParent[x] !== x) {
      pParent[x] = pParent[pParent[x]];
      x = pParent[x];
    }
    return x;
  };
  for (let i = 0; i < parts.length; i++) {
    const a = parts[i];
    for (let j = i + 1; j < parts.length; j++) {
      const b = parts[j];
      if (a.scopeKey !== null && a.scopeKey !== b.scopeKey) continue;
      if (canUniteBoxes(a.box, b.box, eps)) {
        const ra = findPart(i);
        const rb = findPart(j);
        if (ra !== rb) pParent[rb] = ra;
      }
    }
  }

  const islandMap = new Map();
  for (let i = 0; i < parts.length; i++) {
    const r = findPart(i);
    let isl = islandMap.get(r);
    if (!isl) {
      isl = { box: [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], tris: [] };
      islandMap.set(r, isl);
    }
    const ib = isl.box;
    const pb = parts[i].box;
    if (pb[0] < ib[0]) ib[0] = pb[0];
    if (pb[1] < ib[1]) ib[1] = pb[1];
    if (pb[2] < ib[2]) ib[2] = pb[2];
    if (pb[3] > ib[3]) ib[3] = pb[3];
    if (pb[4] > ib[4]) ib[4] = pb[4];
    if (pb[5] > ib[5]) ib[5] = pb[5];
    for (const t of parts[i].tris) isl.tris.push(t);
  }

  const islands = [...islandMap.values()];
  islands.sort((a, b) => (a.box[0] - b.box[0]) || (a.box[2] - b.box[2]) || (a.box[1] - b.box[1]));
  return islands;
}

/**
 * Tách các Mesh đã bị gộp nhiều vật thể rời (ví dụ toàn bộ bàn, ghế, sofa, cột, ly...) thành từng Mesh độc lập
 * với tâm xoay (pivot) đặt ở chính giữa đáy mỗi vật thể để chỉnh sửa tay từng món trong Unity.
 */
export function splitDisconnectedMeshIslands(THREE, root, { eps = 0.015, recenterSingle = true } = {}) {
  if (!root) return root;
  const candidates = [];
  root.traverse((obj) => {
    if (!obj.isMesh || obj.isInstancedMesh || obj.isSkinnedMesh) return;
    if (!obj.geometry?.attributes?.position) return;
    const name = typeof obj.name === 'string' ? obj.name : '';
    if (name.startsWith('frame:') || SKIP_SPLIT_NAMES.has(name)) return;
    candidates.push(obj);
  });

  for (const mesh of candidates) {
    const parent = mesh.parent;
    const geo = mesh.geometry;
    const pos = geo?.attributes?.position;
    if (!parent || !pos || pos.count === 0) continue;

    if (mesh.userData?.unityKeepTogether) {
      if (recenterSingle && mesh.position.lengthSq() < 1e-6 && Math.abs(1 - Math.abs(mesh.quaternion.w)) < 1e-4) {
        if (!geo.boundingBox) geo.computeBoundingBox();
        const gb = geo.boundingBox;
        if (gb && !gb.isEmpty()) {
          const px = (gb.min.x + gb.max.x) / 2;
          const py = gb.min.y;
          const pz = (gb.min.z + gb.max.z) / 2;
          if (Math.hypot(px, py, pz) > 0.2) {
            const clonedGeo = geo.clone();
            clonedGeo.translate(-px, -py, -pz);
            if (!geo.userData?.shared) geo.dispose?.();
            mesh.geometry = clonedGeo;
            mesh.position.set(px * mesh.scale.x, py * mesh.scale.y, pz * mesh.scale.z);
          }
        }
      }
      continue;
    }

    const rawIdx = geo.index ? geo.index.array : null;
    const getIdx = (k) => (rawIdx ? rawIdx[k] : k);
    const islands = extractMeshIslands(geo, eps);
    if (islands.length === 0) continue;

    if (islands.length === 1) {
      if (recenterSingle && mesh.position.lengthSq() < 1e-6 && Math.abs(1 - Math.abs(mesh.quaternion.w)) < 1e-4) {
        const b = islands[0].box;
        const px = (b[0] + b[3]) / 2;
        const py = b[1];
        const pz = (b[2] + b[5]) / 2;
        if (Math.hypot(px, py, pz) > 0.2) {
          const clonedGeo = geo.clone();
          clonedGeo.translate(-px, -py, -pz);
          if (!geo.userData?.shared) geo.dispose?.();
          mesh.geometry = clonedGeo;
          mesh.position.set(px * mesh.scale.x, py * mesh.scale.y, pz * mesh.scale.z);
        }
      }
      continue;
    }

    const holder = new THREE.Group();
    holder.name = mesh.name || 'SplitGroup';
    holder.position.copy(mesh.position);
    holder.quaternion.copy(mesh.quaternion);
    holder.scale.copy(mesh.scale);

    const attrEntries = ['position', 'normal', 'uv', 'uv1', 'color', 'tangent']
      .filter((k) => geo.attributes[k])
      .map((k) => [k, geo.attributes[k]]);

    islands.forEach((isl, idx) => {
      const b = isl.box;
      const px = (b[0] + b[3]) / 2;
      const py = b[1];
      const pz = (b[2] + b[5]) / 2;

      const remap = new Map();
      const remapList = [];
      const newIndices = new Array(isl.tris.length * 3);
      let outPtr = 0;

      for (const t of isl.tris) {
        for (let k = 0; k < 3; k++) {
          const oldVi = getIdx(t * 3 + k);
          let newVi = remap.get(oldVi);
          if (newVi === undefined) {
            newVi = remapList.length;
            remap.set(oldVi, newVi);
            remapList.push(oldVi);
          }
          newIndices[outPtr++] = newVi;
        }
      }

      const subGeo = new THREE.BufferGeometry();
      for (const [attrName, attr] of attrEntries) {
        subGeo.setAttribute(
          attrName,
          copySplitAttribute(THREE, attr, remapList, attrName === 'position' ? [px, py, pz] : null),
        );
      }
      const IndexArr = remapList.length > 65535 ? Uint32Array : Uint16Array;
      subGeo.setIndex(new THREE.BufferAttribute(new IndexArr(newIndices), 1));
      subGeo.computeBoundingBox();
      subGeo.computeBoundingSphere();

      const subMesh = new THREE.Mesh(subGeo, mesh.material);
      subMesh.name = `${holder.name}_${idx + 1}`;
      subMesh.position.set(px, py, pz);
      subMesh.castShadow = mesh.castShadow;
      subMesh.receiveShadow = mesh.receiveShadow;
      holder.add(subMesh);
    });

    parent.add(holder);
    parent.remove(mesh);
    if (!geo.userData?.shared) geo.dispose?.();
  }

  return root;
}

/**
 * Làm sạch cây Object3D trước khi đưa vào GLTFExporter:
 * - Bỏ LineSegments (viền hoạt hình addOutline) và Sprite (nhãn chữ 2D) để mesh trong Unity sạch gọn.
 * - Bung InstancedMesh thành từng Mesh rời và tách các Mesh bị gộp (bàn, ghế, cột...) thành từng vật thể riêng.
 * - Xoá clippingPlanes tạm trên bản sao vật liệu nếu có.
 */
export function prepareGroupForUnity(
  THREE,
  root,
  { includeOutlines = false, includeSprites = false, expandInstances = true, splitIslands = true } = {},
) {
  if (!root) return root;
  const toRemove = [];
  root.traverse((obj) => {
    if (obj === root) return;
    if ((!includeOutlines && (obj.isLineSegments || obj.isLine)) || (!includeSprites && obj.isSprite)) {
      toRemove.push(obj);
    }
  });

  for (const obj of toRemove) {
    obj.parent?.remove(obj);
    if (obj.geometry && !obj.geometry.userData?.shared) obj.geometry.dispose?.();
    const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
    for (const m of mats) {
      if (m && !m.userData?.shared && !m.userData?.surface) disposeMaterial(m);
    }
  }

  if (expandInstances) expandInstancedMeshes(THREE, root);

  const cleanedMats = new Map();
  let autoIdx = 1;
  root.traverse((obj) => {
    if (obj !== root && !obj.name) {
      obj.name = obj.isMesh ? `Mesh_${autoIdx++}` : `Group_${autoIdx++}`;
    }
    if (!obj.material) return;
    const cleanOne = (m) => {
      if (!m || !m.clippingPlanes?.length) return m;
      let c = cleanedMats.get(m);
      if (!c) {
        c = m.clone();
        c.userData = { ...m.userData, shared: false };
        c.clippingPlanes = null;
        cleanedMats.set(m, c);
      }
      return c;
    };
    obj.material = Array.isArray(obj.material) ? obj.material.map(cleanOne) : cleanOne(obj.material);
  });

  if (splitIslands) splitDisconnectedMeshIslands(THREE, root);

  root.updateMatrixWorld(true);
  return root;
}

/** Xuất một THREE.Object3D ra ArrayBuffer chuẩn nhị phân .glb (glTF 2.0). */
export async function exportGroupToGlb(THREE, root, opts = {}) {
  const { GLTFExporter: InjectedExporter, timeoutMs = 4000, ...prepOpts } = opts;
  await waitForGroupTextures(root, timeoutMs);
  prepareGroupForUnity(THREE, root, prepOpts);

  const Exporter = InjectedExporter
    || (await import('three/examples/jsm/exporters/GLTFExporter.js')).GLTFExporter;
  const exporter = new Exporter();

  if (typeof exporter.parseAsync === 'function') {
    return exporter.parseAsync(root, { binary: true, onlyVisible: true });
  }
  return new Promise((resolve, reject) => {
    exporter.parse(
      root,
      (res) => resolve(res),
      (err) => reject(err || new Error('GLTFExporter thất bại')),
      { binary: true, onlyVisible: true },
    );
  });
}

/** Đóng gói siêu dữ liệu (kích thước, cửa, khung tranh, điểm thông tin, ghế ngồi, collider) sang JSON cho Unity C#. */
export function buildUnityManifest({ kind = 'room', id, meta, colliders = [], floorId = null, floorLayout = null }) {
  const frames = (meta?.frames || []).map((f) => {
    const isExplicit = isNum(f.x) && isNum(f.z);
    if (isExplicit || !meta?.size) {
      const rotDeg = isNum(f.rot) ? f.rot : 0;
      return {
        id: f.id,
        meshName: `frame:${f.id}`,
        kind: f.kind || 'wall',
        x: round3(f.x || 0),
        y: round3(isNum(f.y) ? f.y : 1.7),
        z: round3(f.z || 0),
        rotDeg,
        w: f.w || 1.2,
        h: f.h || 0.9,
      };
    }
    const loc = frameLocal(meta, f);
    return {
      id: f.id,
      meshName: `frame:${f.id}`,
      kind: f.kind || 'wall',
      wall: f.wall,
      offset: f.offset || 0,
      x: round3(loc.x),
      y: round3(loc.y),
      z: round3(loc.z),
      rotDeg: round3((-loc.rotY * 180) / Math.PI),
      w: f.w || 1.2,
      h: f.h || 0.9,
    };
  });

  const points = (meta?.points || []).map((p) => {
    const loc = pointLocal(meta, p);
    return {
      id: p.id,
      title: p.title || p.id,
      tag: p.tag || '',
      x: round3(loc.x),
      y: round3(loc.y),
      z: round3(loc.z),
      standX: round3(loc.standX),
      standZ: round3(loc.standZ),
    };
  });

  const seats = (meta?.seats || []).map((s) => {
    const loc = seatLocal(s);
    return { id: s.id, ...loc };
  });

  return {
    schemaVersion: 1,
    unit: 'meter',
    sourceEngine: 'three.js',
    targetOverridePath: kind === 'room' ? `public/models/rooms/${id}.glb` : null,
    kind,
    id,
    name: meta?.name || id,
    floorId: floorId ?? meta?.floor ?? null,
    size: meta?.size ? { ...meta.size } : null,
    height: meta?.height ?? meta?.size?.h ?? null,
    spawn: meta?.spawn ? { ...meta.spawn } : null,
    doors: (meta?.doors || []).map((d) => ({ ...d })),
    frames,
    points,
    seats,
    colliders: (colliders || []).map((c) => ({
      x: round3(c.x || 0),
      z: round3(c.z || 0),
      w: round3(c.w || 0.5),
      d: round3(c.d || 0.5),
      rot: round3(c.rot || 0),
    })),
    floorLayout: floorLayout
      ? {
          shellScale: floorLayout.shellScale ?? 1,
          rooms: (floorLayout.rooms || []).map((r) => ({ id: r.id, x: r.x, z: r.z, rot: r.rot || 0 })),
        }
      : null,
  };
}

function findFirstMesh(node) {
  if (!node) return null;
  if (node.isMesh) return node;
  let found = null;
  node.traverse((child) => {
    if (!found && child.isMesh) found = child;
  });
  return found;
}

function matchFrameNode(root, frameId) {
  const exactColon = `frame:${frameId}`;
  const exactUnder = `frame_${frameId}`;
  let hit = root.getObjectByName(exactColon) || root.getObjectByName(exactUnder);
  if (hit) return hit;

  const lowerColon = exactColon.toLowerCase();
  const lowerUnder = exactUnder.toLowerCase();
  root.traverse((o) => {
    if (hit || !o.name) return;
    const cleaned = o.name.trim().replace(/\s+\(\d+\)$/, '').toLowerCase();
    if (
      cleaned === lowerColon
      || cleaned === lowerUnder
      || cleaned.startsWith(`${lowerColon}_`)
      || cleaned.startsWith(`${lowerUnder}_`)
    ) {
      hit = o;
    }
  });
  return hit;
}

function mergeStaticMeshesByMaterial(THREE, root, meshes, invRoot) {
  let totalVerts = 0;
  let totalIdx = 0;
  const prepared = [];
  const sample = meshes[0];
  const hasNormal = Boolean(sample.geometry.attributes.normal);
  const hasUv = Boolean(sample.geometry.attributes.uv);
  const colorSize = sample.geometry.attributes.color?.itemSize || 0;

  const rel = new THREE.Matrix4();
  const nrmMat = new THREE.Matrix3();
  const v = new THREE.Vector3();

  for (const m of meshes) {
    const g = m.geometry;
    const pos = g.attributes.position;
    if (!pos || pos.count === 0) continue;
    const rawIdx = g.index ? g.index.array : null;
    const idxCount = rawIdx ? rawIdx.length : pos.count;
    if (idxCount === 0) continue;

    rel.copy(invRoot).multiply(m.matrixWorld);
    nrmMat.getNormalMatrix(rel);
    const flip = rel.determinant() < 0;

    prepared.push({ m, g, pos, rawIdx, idxCount, rel: rel.clone(), nrmMat: nrmMat.clone(), flip });
    totalVerts += pos.count;
    totalIdx += idxCount;
  }

  if (prepared.length < 2 || totalVerts === 0 || totalIdx === 0) return null;

  const posOut = new Float32Array(totalVerts * 3);
  const norOut = hasNormal ? new Float32Array(totalVerts * 3) : null;
  const uvOut = hasUv ? new Float32Array(totalVerts * 2) : null;
  const colOut = colorSize ? new Float32Array(totalVerts * colorSize) : null;
  const idxOut = totalVerts > 65535 ? new Uint32Array(totalIdx) : new Uint16Array(totalIdx);

  let vo = 0;
  let io = 0;
  for (const item of prepared) {
    const { g, pos, rawIdx, idxCount, rel: mat4, nrmMat: nm, flip } = item;
    const nor = hasNormal ? g.attributes.normal : null;
    const uv = hasUv ? g.attributes.uv : null;
    const col = colorSize ? g.attributes.color : null;
    const count = pos.count;

    for (let i = 0; i < count; i++) {
      v.set(pos.getX(i), pos.getY(i), pos.getZ(i)).applyMatrix4(mat4);
      const p = (vo + i) * 3;
      posOut[p] = v.x;
      posOut[p + 1] = v.y;
      posOut[p + 2] = v.z;

      if (norOut && nor) {
        v.set(nor.getX(i), nor.getY(i), nor.getZ(i)).applyMatrix3(nm).normalize();
        norOut[p] = v.x;
        norOut[p + 1] = v.y;
        norOut[p + 2] = v.z;
      }
      if (uvOut && uv) {
        const u = (vo + i) * 2;
        uvOut[u] = uv.getX(i);
        uvOut[u + 1] = uv.getY(i);
      }
      if (colOut && col) {
        const c = (vo + i) * colorSize;
        colOut[c] = col.getX(i);
        colOut[c + 1] = col.getY(i);
        colOut[c + 2] = col.getZ(i);
        if (colorSize === 4) colOut[c + 3] = col.getW(i);
      }
    }

    for (let k = 0; k < idxCount; k += 3) {
      const a = (rawIdx ? rawIdx[k] : k) + vo;
      const b = (rawIdx ? rawIdx[k + 1] : k + 1) + vo;
      const c = (rawIdx ? rawIdx[k + 2] : k + 2) + vo;
      idxOut[io + k] = a;
      idxOut[io + k + 1] = flip ? c : b;
      idxOut[io + k + 2] = flip ? b : c;
    }

    vo += count;
    io += idxCount;
  }

  const mergedGeo = new THREE.BufferGeometry();
  mergedGeo.setAttribute('position', new THREE.BufferAttribute(posOut, 3));
  if (norOut) mergedGeo.setAttribute('normal', new THREE.BufferAttribute(norOut, 3));
  if (uvOut) mergedGeo.setAttribute('uv', new THREE.BufferAttribute(uvOut, 2));
  if (colOut) mergedGeo.setAttribute('color', new THREE.BufferAttribute(colOut, colorSize));
  mergedGeo.setIndex(new THREE.BufferAttribute(idxOut, 1));
  mergedGeo.computeBoundingBox();
  mergedGeo.computeBoundingSphere();

  const merged = new THREE.Mesh(mergedGeo, sample.material);
  merged.name = `merged:${sample.name || 'mesh'}`;
  merged.castShadow = sample.castShadow;
  merged.receiveShadow = sample.receiveShadow;

  for (const item of prepared) {
    item.m.parent?.remove(item.m);
    if (!item.g.userData?.shared) item.g.dispose?.();
  }
  return { mesh: merged, absorbed: prepared.length };
}

/** Gom các Mesh tĩnh trùng (geometry, material) thành InstancedMesh, và nếu vẫn vượt ngưỡng thì gộp theo vật liệu. */
function compactRepeatedMeshes(THREE, root, maxMeshes = LIMITS.maxMeshes - 15) {
  let meshCount = 0;
  root.traverse((o) => {
    if (o.isMesh) meshCount++;
  });
  if (meshCount <= maxMeshes) return;

  root.updateMatrixWorld(true);
  const invRoot = root.matrixWorld.clone().invert();
  const buckets = new Map();

  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return;
    if (!o.geometry || !o.material || Array.isArray(o.material)) return;
    if (typeof o.name === 'string' && (o.name.startsWith('frame:') || COLLIDER_PREFIX_RE.test(o.name))) return;
    const key = `${o.geometry.uuid}::${o.material.uuid}`;
    if (!buckets.has(key)) buckets.set(key, []);
    buckets.get(key).push(o);
  });

  const groups = [...buckets.values()].filter((arr) => arr.length >= 3).sort((a, b) => b.length - a.length);
  for (const arr of groups) {
    if (meshCount <= maxMeshes) break;
    const sample = arr[0];
    const inst = new THREE.InstancedMesh(sample.geometry, sample.material, arr.length);
    inst.name = `batched:${sample.name || 'mesh'}`;
    inst.castShadow = sample.castShadow;
    inst.receiveShadow = sample.receiveShadow;
    const rel = new THREE.Matrix4();
    arr.forEach((m, idx) => {
      rel.copy(invRoot).multiply(m.matrixWorld);
      inst.setMatrixAt(idx, rel);
      m.parent?.remove(m);
    });
    inst.instanceMatrix.needsUpdate = true;
    root.add(inst);
    meshCount -= arr.length - 1;
  }

  if (meshCount <= maxMeshes) return;

  // Pass 2: gộp các mesh tĩnh khác hình học nhưng dùng chung vật liệu & tập thuộc tính (khi nhập phòng nhiều đồ rời từ Unity)
  const matBuckets = new Map();
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh) return;
    if (!o.geometry?.attributes?.position || !o.material || Array.isArray(o.material)) return;
    if (typeof o.name === 'string' && (o.name.startsWith('frame:') || COLLIDER_PREFIX_RE.test(o.name))) return;
    const a = o.geometry.attributes;
    const attrKey = `${a.normal ? 1 : 0}:${a.uv ? 1 : 0}:${a.color?.itemSize || 0}`;
    const key = `${o.material.uuid}::${attrKey}`;
    if (!matBuckets.has(key)) matBuckets.set(key, []);
    matBuckets.get(key).push(o);
  });

  const matGroups = [...matBuckets.values()].filter((arr) => arr.length >= 2).sort((a, b) => b.length - a.length);
  for (const arr of matGroups) {
    if (meshCount <= maxMeshes) break;
    const res = mergeStaticMeshesByMaterial(THREE, root, arr, invRoot);
    if (!res) continue;
    root.add(res.mesh);
    meshCount -= res.absorbed - 1;
  }
}

/**
 * Chuẩn hoá cảnh .glb xuất từ Unity để chạy khớp 100% hợp đồng phòng Three.js:
 * - Gỡ Camera / đèn DirectionalLight thừa do Unity xuất nhầm cả Scene.
 * - Khôi phục đúng tên `frame:<id>` trên Mesh con (kể cả khi Unity đổi `:` thành `_` hoặc bọc Group ngoài Mesh).
 * - Trích xuất các khối `collider_*` / `collider_only_*` thành hộp va chạm 2D (nếu không có thì giữ baseColliders).
 * - Tự gom InstancedMesh nếu số lượng Mesh rời vượt ngưỡng 150 của hợp đồng phòng.
 */
export function normalizeUnityGlbScene(THREE, gltfScene, meta, baseColliders = []) {
  const root = new THREE.Group();
  root.name = `unity-room:${meta?.id || 'room'}`;

  while (gltfScene.children.length > 0) {
    root.add(gltfScene.children[0]);
  }

  // Nếu người dùng sửa phòng ngay trên tầng trong Unity (có vị trí đặt & góc xoay của tầng) rồi xuất thẳng phòng đó,
  // tự đưa vỏ gốc duy nhất về (0, 0, 0) & góc xoay 0 để khớp lại với assembleFloor.js trên web.
  if (root.children.length === 1) {
    const first = root.children[0];
    const hasOffset = Math.hypot(first.position.x, first.position.y, first.position.z) > 0.01;
    const hasRot = Math.abs(1 - Math.abs(first.quaternion.w)) > 0.0001;
    if (!first.isMesh && first.children.length > 0 && (hasOffset || hasRot)) {
      first.position.set(0, 0, 0);
      first.quaternion.identity();
    }
  }

  // Nếu xuất từ tầng cao (Y = 5, 10, 40 m) mà bị bung thành nhiều child ở root, hạ cả nhóm về mặt sàn Y = 0.
  root.updateMatrixWorld(true);
  const elevatedBox = new THREE.Box3().setFromObject(root);
  if (!elevatedBox.isEmpty() && elevatedBox.min.y >= 2.0) {
    for (const child of root.children) {
      child.position.y -= elevatedBox.min.y;
    }
  }

  stripStrayCamerasAndLights(root);
  isolateMaterialsAndShadows(root);

  // Trích xuất collider tuỳ chỉnh nếu người dùng đặt tên collider_* trong Unity
  root.updateMatrixWorld(true);
  const invRoot = root.matrixWorld.clone().invert();
  const customColliders = [];
  const hiddenColliderNodes = [];

  root.traverse((o) => {
    if (!o.name || !COLLIDER_PREFIX_RE.test(o.name)) return;
    const box = new THREE.Box3().setFromObject(o);
    if (!box.isEmpty()) {
      box.applyMatrix4(invRoot);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      if (size.x >= 0.08 && size.z >= 0.08 && box.min.y < 1.8) {
        customColliders.push({
          x: round3(center.x),
          z: round3(center.z),
          w: round3(size.x),
          d: round3(size.z),
          rot: 0,
        });
      }
    }
    if (HIDDEN_COLLIDER_RE.test(o.name)) hiddenColliderNodes.push(o);
  });

  for (const o of hiddenColliderNodes) {
    o.parent?.remove(o);
    disposeTree(o);
  }

  // Đảm bảo mọi khung tranh hợp lệ trong meta.frames đều trỏ đúng vào một THREE.Mesh tên `frame:<id>`
  for (const f of Array.isArray(meta?.frames) ? meta.frames : []) {
    if (isWallFrameOnOpenWall(meta, f)) continue;
    const targetName = `frame:${f.id}`;
    const matched = matchFrameNode(root, f.id);
    if (matched) {
      if (matched.isMesh) {
        matched.name = targetName;
      } else {
        const childMesh = findFirstMesh(matched);
        if (childMesh) {
          if (matched.name === targetName) matched.name = `frame-holder:${f.id}`;
          childMesh.name = targetName;
        }
      }
    }
    const verified = root.getObjectByName(targetName);
    if (!verified || !verified.isMesh) {
      // Dự phòng nếu người dùng lỡ xoá khung trong Unity: giữ 1 tấm khung mỏng đúng vị trí để không vỡ hợp đồng phòng
      const fallbackMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(f.w || 1.2, f.h || 0.9),
        new THREE.MeshBasicMaterial({ color: 0xf2f2f2 }),
      );
      fallbackMesh.name = targetName;
      if (isNum(f.x) && isNum(f.z)) {
        fallbackMesh.position.set(f.x, isNum(f.y) ? f.y : 1.7, f.z);
        fallbackMesh.rotation.y = (-(f.rot || 0) * Math.PI) / 180;
      } else if (meta?.size && f.wall) {
        const loc = frameLocal(meta, f);
        fallbackMesh.position.set(loc.x, loc.y, loc.z);
        fallbackMesh.rotation.y = loc.rotY;
      }
      root.add(fallbackMesh);
    }
  }

  compactRepeatedMeshes(THREE, root);

  const colliders = customColliders.length > 0 ? customColliders : [...baseColliders];
  return {
    group: root,
    colliders,
    usedCustomColliders: customColliders.length > 0,
  };
}

/** Tải file .glb phòng hoặc vỏ tầng đã sửa từ Unity và chuẩn hoá thành kết quả build() hợp lệ. */
export async function loadUnityRoomGlb(THREE, glbUrl, meta, baseColliders = [], deps = null) {
  const validPath = typeof glbUrl === 'string'
    && (glbUrl.startsWith('/models/rooms/') || glbUrl.startsWith('/models/shells/'))
    && !glbUrl.includes('..');
  if (!validPath) {
    return { ok: false, error: 'Đường dẫn file .glb phòng/vỏ tầng không hợp lệ.' };
  }
  try {
    const gltfScene = await loadRawGltfScene(glbUrl, deps);
    if (!gltfScene) {
      return { ok: false, error: `File ${glbUrl} không có cảnh 3D.` };
    }

    const normalized = normalizeUnityGlbScene(THREE, gltfScene, meta, baseColliders);
    const triangles = countTriangles(normalized.group);
    if (triangles >= LIMITS.maxTriangles) {
      disposeTree(normalized.group);
      return {
        ok: false,
        triangles,
        error: `Mô hình Unity ${glbUrl} có ${triangles} tam giác (vượt giới hạn ${LIMITS.maxTriangles} tam giác/phòng).`,
      };
    }

    return {
      ok: true,
      group: normalized.group,
      colliders: normalized.colliders,
      triangles,
      usedCustomColliders: normalized.usedCustomColliders,
    };
  } catch (e) {
    return { ok: false, error: `Không tải được ${glbUrl}: ${e?.message || e}` };
  }
}

/** Tải file .glb vỏ ngoại thất 9 tầng & cổng trường xuất từ Unity (public/models/exterior/*.glb). */
export async function loadUnityExteriorGlb(THREE, glbUrl, deps = null) {
  const validPath = typeof glbUrl === 'string'
    && glbUrl.startsWith('/models/exterior/')
    && !glbUrl.includes('..');
  if (!validPath) {
    return { ok: false, error: 'Đường dẫn file .glb ngoại thất không hợp lệ.' };
  }
  try {
    const gltfScene = await loadRawGltfScene(glbUrl, deps);
    if (!gltfScene) {
      return { ok: false, error: `File ${glbUrl} không có cảnh 3D.` };
    }

    const root = new THREE.Group();
    root.name = 'UMT_Exterior_Unity';
    while (gltfScene.children.length > 0) {
      root.add(gltfScene.children[0]);
    }
    if (root.children.length === 1) {
      const first = root.children[0];
      if (!first.isMesh && first.children.length > 0) {
        first.position.set(0, 0, 0);
        first.quaternion.identity();
      }
    }

    stripStrayCamerasAndLights(root);
    isolateMaterialsAndShadows(root);

    const triangles = countTriangles(root);
    if (triangles >= EXTERIOR_MAX_TRIANGLES) {
      disposeTree(root);
      return {
        ok: false,
        triangles,
        error: `Vỏ ngoại thất Unity ${glbUrl} có ${triangles} tam giác (vượt giới hạn ${EXTERIOR_MAX_TRIANGLES}).`,
      };
    }

    return { ok: true, group: root, triangles };
  } catch (e) {
    return { ok: false, error: `Không tải được ${glbUrl}: ${e?.message || e}` };
  }
}

const OVERHEAD_HIDDEN_EXTERIOR_RE = /^(?:Tower_|Rooftop_)/;

/** Ẩn các tầng trên của vỏ ngoại thất khi camera đang nhìn từ trên cao xuống Tầng 1, giữ nguyên khối đế & cổng. */
export function setExteriorOverheadCutaway(exteriorGroup, isOverheadCut) {
  if (!exteriorGroup) return;
  const showUpper = !isOverheadCut;
  exteriorGroup.traverse((o) => {
    if (o !== exteriorGroup && o.name && OVERHEAD_HIDDEN_EXTERIOR_RE.test(o.name)) {
      o.visible = showUpper;
    }
  });
}

function removeAndDisposeObject(root, obj) {
  if (!obj || obj === root || !obj.parent) return;
  obj.parent.remove(obj);
  disposeTree(obj);
}

function pruneEmptyGroups(root) {
  let removed = true;
  while (removed) {
    removed = false;
    const empties = [];
    root.traverse((o) => {
      if (o === root || o.isMesh || o.isLight || o.isCamera) return;
      if (o.children.length === 0) empties.push(o);
    });
    for (const g of empties) {
      g.parent?.remove(g);
      removed = true;
    }
  }
}

function computeRootBox(THREE, obj, invRoot) {
  const geo = obj.geometry;
  if (!geo?.attributes?.position) return new THREE.Box3();
  if (!geo.boundingBox) geo.computeBoundingBox();
  if (!geo.boundingBox || geo.boundingBox.isEmpty()) return new THREE.Box3();
  const rel = new THREE.Matrix4().copy(invRoot).multiply(obj.matrixWorld);
  return geo.boundingBox.clone().applyMatrix4(rel);
}

function filterMeshTrianglesByPoint(THREE, mesh, invRoot, shouldDropPoint) {
  const geo = mesh.geometry;
  const pos = geo?.attributes?.position;
  if (!pos || pos.count === 0) return 'keep';

  const rawIdx = geo.index ? geo.index.array : null;
  const triCount = rawIdx ? Math.floor(rawIdx.length / 3) : Math.floor(pos.count / 3);
  if (triCount === 0) return 'keep';
  const getIdx = (k) => (rawIdx ? rawIdx[k] : k);

  const rel = new THREE.Matrix4().copy(invRoot).multiply(mesh.matrixWorld);
  const vA = new THREE.Vector3();
  const vB = new THREE.Vector3();
  const vC = new THREE.Vector3();
  const keptTris = [];

  for (let t = 0; t < triCount; t++) {
    const ia = getIdx(t * 3);
    const ib = getIdx(t * 3 + 1);
    const ic = getIdx(t * 3 + 2);
    vA.set(pos.getX(ia), pos.getY(ia), pos.getZ(ia)).applyMatrix4(rel);
    vB.set(pos.getX(ib), pos.getY(ib), pos.getZ(ib)).applyMatrix4(rel);
    vC.set(pos.getX(ic), pos.getY(ic), pos.getZ(ic)).applyMatrix4(rel);
    const cx = (vA.x + vB.x + vC.x) / 3;
    const cy = (vA.y + vB.y + vC.y) / 3;
    const cz = (vA.z + vB.z + vC.z) / 3;
    if (!shouldDropPoint(cx, cy, cz)) {
      keptTris.push(t);
    }
  }

  if (keptTris.length === triCount) return 'keep';
  if (keptTris.length === 0) return 'remove';

  const remap = [];
  const seen = new Map();
  for (const t of keptTris) {
    for (let k = 0; k < 3; k++) {
      const vi = getIdx(t * 3 + k);
      if (!seen.has(vi)) {
        seen.set(vi, remap.length);
        remap.push(vi);
      }
    }
  }

  const newGeo = new THREE.BufferGeometry();
  for (const [name, attr] of Object.entries(geo.attributes)) {
    if (attr && typeof attr.getX === 'function') {
      newGeo.setAttribute(name, copySplitAttribute(THREE, attr, remap, null));
    }
  }
  const newIdx = remap.length > 65535 ? new Uint32Array(keptTris.length * 3) : new Uint16Array(keptTris.length * 3);
  for (let i = 0; i < keptTris.length; i++) {
    const t = keptTris[i];
    newIdx[i * 3] = seen.get(getIdx(t * 3));
    newIdx[i * 3 + 1] = seen.get(getIdx(t * 3 + 1));
    newIdx[i * 3 + 2] = seen.get(getIdx(t * 3 + 2));
  }
  newGeo.setIndex(new THREE.BufferAttribute(newIdx, 1));
  newGeo.computeBoundingBox();
  newGeo.computeBoundingSphere();

  mesh.geometry = newGeo;
  if (!geo.userData?.shared) geo.dispose?.();
  return 'filtered';
}

function classifyOuterWallMesh(box, wall, hw, hd, eps = 0.14) {
  const sx = box.max.x - box.min.x;
  const sy = box.max.y - box.min.y;
  const sz = box.max.z - box.min.z;
  const cx = (box.min.x + box.max.x) / 2;
  const cz = (box.min.z + box.max.z) / 2;
  if (sy < 1.5 && box.min.y < 2.2) return false;
  if (wall === 'N') return Math.abs(cz + hd) <= eps && sz <= 0.36 && sx >= 0.45;
  if (wall === 'S') return Math.abs(cz - hd) <= eps && sz <= 0.36 && sx >= 0.45;
  if (wall === 'W') return Math.abs(cx + hw) <= eps && sx <= 0.36 && sz >= 0.45;
  if (wall === 'E') return Math.abs(cx - hw) <= eps && sx <= 0.36 && sz >= 0.45;
  return false;
}

function isInteriorCladdingMesh(box, wall, hw, hd, h, wallBand = 0.36) {
  const sx = box.max.x - box.min.x;
  const sy = box.max.y - box.min.y;
  const sz = box.max.z - box.min.z;
  if (sy < h * 0.65) return false;
  if (wall === 'N') return box.min.z >= -hd + 0.05 && box.max.z <= -hd + wallBand && sz <= 0.14 && sx >= 0.8;
  if (wall === 'S') return box.max.z <= hd - 0.05 && box.min.z >= hd - wallBand && sz <= 0.14 && sx >= 0.8;
  if (wall === 'W') return box.min.x >= -hw + 0.05 && box.max.x <= -hw + wallBand && sx <= 0.14 && sz >= 0.8;
  if (wall === 'E') return box.max.x <= hw - 0.05 && box.min.x >= hw - wallBand && sx <= 0.14 && sz >= 0.8;
  return false;
}

/**
 * Áp dụng chỉnh sửa tường (open / glass / solid / color) và khung tranh CMS lên nhóm mô hình .glb xuất từ Unity,
 * đồng bộ nhất quán trong cả /admin 3D preview, Tour trực tiếp và bước xuất ngược ra Unity.
 */
export function applyUnityGlbMetaOverrides(THREE, ctx, root, colliders = [], meta = null, baseMeta = null) {
  const nextColliders = Array.isArray(colliders) ? [...colliders] : [];
  const size = baseMeta?.size || meta?.size;
  if (!root || !meta || meta.walkable || !size || !isNum(size.w) || !isNum(size.d)) {
    return nextColliders;
  }

  const hw = size.w / 2;
  const hd = size.d / 2;
  const h = isNum(size.h) ? size.h : 5.0;
  const WALL_BAND = 0.36;
  const walls = meta.walls && typeof meta.walls === 'object' ? meta.walls : {};

  // 1. Gỡ khung tranh thuộc tường mở hoặc đã xoá khỏi meta.frames
  const activeFrames = Array.isArray(meta.frames)
    ? meta.frames.filter((f) => f && !isWallFrameOnOpenWall(meta, f))
    : [];
  const activeFrameNames = new Set(activeFrames.map((f) => `frame:${f.id}`));

  const staleFrameObjs = [];
  root.traverse((o) => {
    if (!o.isMesh || typeof o.name !== 'string' || !o.name.startsWith('frame:')) return;
    if (!activeFrameNames.has(o.name)) staleFrameObjs.push(o);
  });
  for (const frameMesh of staleFrameObjs) {
    const parent = frameMesh.parent;
    if (
      parent &&
      parent !== root &&
      parent.children.length <= 2 &&
      parent.children.every((c) => c === frameMesh || (!c.name?.startsWith('frame:') && c.children.length === 0))
    ) {
      removeAndDisposeObject(root, parent);
    } else {
      removeAndDisposeObject(root, frameMesh);
    }
  }

  // 2. Xác định hộp bao của các khung tranh còn hoạt động để bảo vệ tấm lót gắn khung
  root.updateMatrixWorld(true);
  const invRoot = root.matrixWorld.clone().invert();
  const protectedFrameBoxes = [];
  root.traverse((o) => {
    if (!o.isMesh || !activeFrameNames.has(o.name)) return;
    const b = computeRootBox(THREE, o, invRoot);
    if (!b.isEmpty()) protectedFrameBoxes.push(b);
  });

  const isActiveFrameBacking = (box) => {
    const cx = (box.min.x + box.max.x) / 2;
    const cy = (box.min.y + box.max.y) / 2;
    const cz = (box.min.z + box.max.z) / 2;
    const sy = box.max.y - box.min.y;
    if (sy >= h * 0.82) return false;
    return protectedFrameBoxes.some((fb) => {
      const fcx = (fb.min.x + fb.max.x) / 2;
      const fcy = (fb.min.y + fb.max.y) / 2;
      const fcz = (fb.min.z + fb.max.z) / 2;
      return Math.abs(cx - fcx) <= 0.16 && Math.abs(cy - fcy) <= 0.16 && Math.abs(cz - fcz) <= 0.16;
    });
  };

  const openWalls = new Set(['N', 'E', 'S', 'W'].filter((w) => walls[w]?.kind === 'open'));
  const eOpenOrGlass = openWalls.has('E') || walls.E?.kind === 'glass';
  const hasOpenStripping = openWalls.size > 0 || (meta.id === 'coffee1' && eOpenOrGlass);

  const shouldDropPoint = (x, y, z) => {
    if (openWalls.has('N') && z <= -hd + WALL_BAND) return true;
    if (openWalls.has('S') && z >= hd - WALL_BAND) return true;
    if (openWalls.has('W') && x <= -hw + WALL_BAND) return true;
    if (openWalls.has('E') && x >= hw - WALL_BAND) return true;
    if (meta.id === 'coffee1' && eOpenOrGlass) {
      if (x >= 6.95) return true;
      if (x >= 6.08 && z >= 0.36 && y <= 3.1) return true;
    }
    return false;
  };

  // 3. Duyệt toàn bộ mesh để gỡ tường mở, ẩn ốp tường đặc khi chuyển kính, và đổi vật liệu tường kính/đặc
  const meshes = [];
  root.traverse((o) => {
    if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh) meshes.push(o);
  });

  for (const m of meshes) {
    if (!m.parent) continue;
    if (typeof m.name === 'string' && activeFrameNames.has(m.name)) continue;

    const box = computeRootBox(THREE, m, invRoot);
    if (box.isEmpty()) continue;

    // Giữ nguyên sàn & trần
    if (m.name === 'floor' || m.name === 'shell-floor' || box.max.y <= 0.12) continue;
    if (m.name === 'ceiling' || m.name === 'ceiling-leds' || box.min.y >= h - 0.15) continue;
    if (isActiveFrameBacking(box)) continue;

    if (hasOpenStripping) {
      const status = filterMeshTrianglesByPoint(THREE, m, invRoot, shouldDropPoint);
      if (status === 'remove') {
        removeAndDisposeObject(root, m);
        continue;
      }
      if (status === 'filtered') {
        m.geometry.computeBoundingBox();
        box.copy(computeRootBox(THREE, m, invRoot));
        if (box.isEmpty()) {
          removeAndDisposeObject(root, m);
          continue;
        }
      }
    }

    for (const w of ['N', 'E', 'S', 'W']) {
      const ov = walls[w];
      if (!ov || ov.kind === 'open') continue;

      if (ov.kind === 'glass' && isInteriorCladdingMesh(box, w, hw, hd, h, WALL_BAND)) {
        removeAndDisposeObject(root, m);
        break;
      }

      if (classifyOuterWallMesh(box, w, hw, hd)) {
        const prevMats = Array.isArray(m.material) ? m.material : [m.material];
        let nextMat = null;
        if (ov.kind === 'glass') {
          nextMat = ctx.mat('glass', { color: ov.color || '#CFE8F5', opacity: 0.28 });
          m.castShadow = false;
          m.userData.wallPiece = { ...(m.userData.wallPiece || {}), wall: w, glass: true };
        } else if (ov.kind === 'solid') {
          nextMat = ctx.mat('wallPaint', { color: ov.color || '#E7E2D8' });
          m.castShadow = true;
          m.userData.wallPiece = { ...(m.userData.wallPiece || {}), wall: w, glass: false };
        }
        if (nextMat) {
          m.material = nextMat;
          for (const pm of prevMats) {
            if (pm && pm !== nextMat) disposeMaterial(pm);
          }
        }
        break;
      }
    }
  }

  pruneEmptyGroups(root);

  if (meta.id === 'coffee1' && eOpenOrGlass) {
    return nextColliders.filter((c) => !(c.x >= 6.6 && (c.x >= 7.0 || c.z >= 0.3)));
  }
  return nextColliders;
}
