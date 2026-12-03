// Khám phá và áp dụng chỉnh sửa vị trí / góc xoay / ẩn cho khung bảng 3D (displayZones/standee) và vật thể nội thất có sẵn.
import { frameLocal, isWallFrameOnOpenWall } from './contract.js';
import { disposeTree } from './dispose.js';
import { extractMeshIslands } from './unityGlb.js';

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const isWallFrame = (f) => !(isNum(f?.x) && isNum(f?.z));

const SKIP_STRUCTURAL_NAMES = new Set([
  'floor',
  'shell-floor',
  'ceiling',
  'auto-ceiling',
  'ceiling-leds',
  'auto-ceiling-lights',
  'walls',
  'frames',
  'info-points-pickers',
]);

function framePoseInMeta(meta, frame) {
  if (!frame) return null;
  if (isNum(frame.x) && isNum(frame.z)) {
    return {
      x: frame.x,
      y: isNum(frame.y) ? frame.y : 0.3 + (frame.h || 1) / 2,
      z: frame.z,
      rotY: (-(frame.rot || 0) * Math.PI) / 180,
      rotDeg: frame.rot || 0,
    };
  }
  if (!meta?.size) return null;
  const loc = frameLocal(meta, frame);
  const rotDeg = Math.round((-loc.rotY * 180) / Math.PI * 1000) / 1000;
  return { ...loc, rotDeg };
}

function applyRootTransformToObject(THREE, root, rootInv, obj, matRoot) {
  if (!obj?.parent) return;
  obj.updateMatrixWorld(true);
  const parentWorld = obj.parent.matrixWorld;
  const invParentWorld = new THREE.Matrix4().copy(parentWorld).invert();
  const objInRoot = new THREE.Matrix4().copy(rootInv).multiply(obj.matrixWorld);
  const nextInRoot = new THREE.Matrix4().copy(matRoot).multiply(objInRoot);
  const nextLocal = new THREE.Matrix4().copy(invParentWorld).multiply(root.matrixWorld).multiply(nextInRoot);
  nextLocal.decompose(obj.position, obj.quaternion, obj.scale);
  obj.updateMatrixWorld(true);
}

function boxInRoot(THREE, rootInv, obj) {
  obj.updateMatrixWorld(true);
  const rel = new THREE.Matrix4().copy(rootInv).multiply(obj.matrixWorld);
  const box = new THREE.Box3();
  obj.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const gb = o.geometry.boundingBox;
    if (!gb || gb.isEmpty()) return;
    const m = o === obj ? rel : new THREE.Matrix4().copy(rootInv).multiply(o.matrixWorld);
    box.union(gb.clone().applyMatrix4(m));
  });
  return box;
}

function hasFrameDescendant(obj) {
  let found = false;
  obj.traverse((o) => {
    if (o !== obj && typeof o.name === 'string' && o.name.startsWith('frame:')) found = true;
  });
  return found;
}

function countFrameDescendants(obj) {
  let n = 0;
  obj.traverse((o) => {
    if (typeof o.name === 'string' && o.name.startsWith('frame:')) n++;
  });
  return n;
}

function rotatePointXZ(x, z, cx, cz, dRotY) {
  const rx = x - cx;
  const rz = z - cz;
  const c = Math.cos(dRotY);
  const s = Math.sin(dRotY);
  // Three.js rotation.y = theta biến (rx, rz) -> (rx * cos + rz * sin, -rx * sin + rz * cos)
  return [cx + rx * c + rz * s, cz - rx * s + rz * c];
}

function shiftClaimedColliders(colliders, baseX, baseZ, dx, dz, dRotY, claimedIdx, maxDim = 4.2) {
  if (!Array.isArray(colliders)) return;
  const dRotDeg = (-dRotY * 180) / Math.PI;
  colliders.forEach((c, idx) => {
    if (!c || claimedIdx.has(idx)) return;
    if (Math.hypot(c.x - baseX, c.z - baseZ) <= 0.45 && Math.max(c.w, c.d) <= maxDim) {
      const [rx, rz] = rotatePointXZ(c.x, c.z, baseX, baseZ, dRotY);
      c.x = Math.round((rx + dx) * 1000) / 1000;
      c.z = Math.round((rz + dz) * 1000) / 1000;
      if (Math.abs(dRotDeg) > 0.01) {
        c.rot = Math.round((((c.rot || 0) + dRotDeg) % 360 + 360) % 360 * 1000) / 1000;
      }
      claimedIdx.add(idx);
    }
  });
}

/**
 * Dời / xoay các khối standee & bảng 3D (displayZones) theo toạ độ hiệu lực trong meta.frames
 * khi hàm build() của phòng dựng ở toạ độ mặc định.
 */
export function applyFrameTransformOverrides(THREE, root, colliders, meta, baseMeta) {
  if (!root || !meta || !baseMeta) return;
  const baseFrames = Array.isArray(baseMeta.frames) ? baseMeta.frames : [];
  const curFrames = Array.isArray(meta.frames) ? meta.frames : [];
  if (baseFrames.length === 0 || curFrames.length === 0) return;

  root.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const roomH = isNum(meta?.size?.h) ? meta.size.h : 5.0;
  const claimedColliders = new Set();

  for (const f of curFrames) {
    if (!f || isWallFrameOnOpenWall(meta, f)) continue;
    const bf = baseFrames.find((x) => x && x.id === f.id);
    if (!bf || isWallFrame(f) !== isWallFrame(bf)) continue;

    const baseLoc = framePoseInMeta(baseMeta, bf);
    const curLoc = framePoseInMeta(meta, f);
    if (!baseLoc || !curLoc) continue;

    const dx = curLoc.x - baseLoc.x;
    const dy = curLoc.y - baseLoc.y;
    const dz = curLoc.z - baseLoc.z;
    const dRotY = curLoc.rotY - baseLoc.rotY;
    const moved = Math.hypot(dx, dy, dz) > 0.004 || Math.abs(dRotY) > 0.004;
    if (!moved) continue;

    const frameMesh = root.getObjectByName(`frame:${f.id}`);
    if (!frameMesh?.isMesh) continue;

    const curMeshPos = frameMesh.getWorldPosition(new THREE.Vector3()).applyMatrix4(rootInv);
    const curDir = new THREE.Vector3(0, 0, 1).transformDirection(new THREE.Matrix4().copy(rootInv).multiply(frameMesh.matrixWorld));
    const wantDir = new THREE.Vector3(Math.sin(curLoc.rotY), 0, Math.cos(curLoc.rotY));
    if (
      Math.hypot(curMeshPos.x - curLoc.x, curMeshPos.y - curLoc.y, curMeshPos.z - curLoc.z) <= 0.025 &&
      curDir.dot(wantDir) > 0.998
    ) {
      continue;
    }

    if (Math.hypot(curMeshPos.x - baseLoc.x, curMeshPos.z - baseLoc.z) > 0.45) {
      continue;
    }

    const matRoot = new THREE.Matrix4()
      .makeTranslation(curLoc.x, curLoc.y, curLoc.z)
      .multiply(new THREE.Matrix4().makeRotationY(dRotY))
      .multiply(new THREE.Matrix4().makeTranslation(-baseLoc.x, -baseLoc.y, -baseLoc.z));

    const zoneGroup = root.getObjectByName(`zone-group:${f.id}`);
    if (zoneGroup) {
      applyRootTransformToObject(THREE, root, rootInv, zoneGroup, matRoot);
      shiftClaimedColliders(colliders, baseLoc.x, baseLoc.z, dx, dz, dRotY, claimedColliders, Math.max(bf.w || 2, 3.2) + 0.6);
      continue;
    }

    const parent = frameMesh.parent;
    const isUnityInner = parent?.name?.startsWith('unity-room:');
    if (parent && parent !== root && !isUnityInner && parent.name !== 'frames' && countFrameDescendants(parent) === 1) {
      applyRootTransformToObject(THREE, root, rootInv, parent, matRoot);
      shiftClaimedColliders(colliders, baseLoc.x, baseLoc.z, dx, dz, dRotY, claimedColliders, Math.max(bf.w || 2, 3.2) + 0.6);
      continue;
    }

    const fBox = boxInRoot(THREE, rootInv, frameMesh);
    const fCenter = fBox.getCenter(new THREE.Vector3());
    const targets = [frameMesh];
    const siblingsParent = parent || root;
    const maxW = Math.max(bf.w || 1.2, 2.2) + 0.45;

    for (const sib of siblingsParent.children) {
      if (sib === frameMesh || !sib.isMesh) continue;
      if (typeof sib.name === 'string' && (sib.name.startsWith('frame:') || SKIP_STRUCTURAL_NAMES.has(sib.name))) continue;
      if (sib.userData?.wallPiece) continue;
      const sb = boxInRoot(THREE, rootInv, sib);
      if (sb.isEmpty()) continue;
      const sc = sb.getCenter(new THREE.Vector3());
      const ss = sb.getSize(new THREE.Vector3());
      if (ss.y >= roomH * 0.88) continue;
      const nearFrame =
        Math.hypot(sc.x - fCenter.x, sc.z - fCenter.z) <= 0.38 &&
        Math.abs(sc.y - fCenter.y) <= 0.48;
      const matchesThinBezel =
        nearFrame && Math.max(ss.x, ss.z) <= maxW;
      const matchesLargeBacking =
        Math.abs(sc.x - fCenter.x) <= 0.2 &&
        Math.abs(sc.z - fCenter.z) <= 0.2 &&
        Math.abs(sc.y - fCenter.y) <= 0.2 &&
        Math.min(ss.x, ss.z) <= 0.14;
      if (matchesThinBezel || matchesLargeBacking) {
        targets.push(sib);
      }
    }

    for (const t of targets) {
      applyRootTransformToObject(THREE, root, rootInv, t, matRoot);
    }
    shiftClaimedColliders(colliders, baseLoc.x, baseLoc.z, dx, dz, dRotY, claimedColliders, Math.max(bf.w || 2, 3.2) + 0.6);
  }
}

function fmtKeyPart(n) {
  const r = Math.round(n * 10);
  return r < 0 ? `m${Math.abs(r)}` : String(r);
}

function boxToPlain(box) {
  return {
    min: { x: box.min.x, y: box.min.y, z: box.min.z },
    max: { x: box.max.x, y: box.max.y, z: box.max.z },
  };
}

function boxCenter(b) {
  return {
    x: Math.round(((b.min.x + b.max.x) / 2) * 1000) / 1000,
    y: Math.round(((b.min.y + b.max.y) / 2) * 1000) / 1000,
    z: Math.round(((b.min.z + b.max.z) / 2) * 1000) / 1000,
  };
}

function isStructuralBox(box, meta) {
  const sy = box.max.y - box.min.y;
  const sx = box.max.x - box.min.x;
  const sz = box.max.z - box.min.z;
  const h = isNum(meta?.size?.h) ? meta.size.h : (isNum(meta?.height) ? meta.height : 5.0);
  // Thảm / sàn / vạch sàn mỏng sát đất
  if (box.max.y <= 0.045) return true;
  // Trần hoặc đèn sát trần
  if (box.min.y >= h - 0.18) return true;
  if (meta?.size) {
    const hw = meta.size.w / 2;
    const hd = meta.size.d / 2;
    const cx = (box.min.x + box.max.x) / 2;
    const cz = (box.min.z + box.max.z) / 2;
    // Khung đố / lan can tường kính chạy dọc biên phòng
    if (sy >= h * 0.45) {
      if ((Math.abs(cx) >= hw - 0.22 && sx <= 0.26) || (Math.abs(cz) >= hd - 0.22 && sz <= 0.26)) return true;
    }
    if (sx >= meta.size.w - 0.6 && sz >= meta.size.d - 0.6) return true;
  }
  return false;
}

function labelForSceneItem(box, objName) {
  if (objName && !/^mesh_|^group_|^batched:|^merged:/i.test(objName)) return objName;
  const sx = box.max.x - box.min.x;
  const sy = box.max.y - box.min.y;
  const sz = box.max.z - box.min.z;
  if (sy >= 1.2 && sy <= 1.75 && sx <= 0.75 && sz <= 0.6) return 'Nhân vật / Tượng';
  if (sy >= 3.8 && sx <= 1.8 && sz <= 1.8) return 'Cột kiến trúc';
  if (sx >= 1.5 || sz >= 1.5) return 'Bàn / Quầy / Kệ';
  if (sy <= 0.95 && sx <= 1.2 && sz <= 1.2) return 'Bàn nhỏ / Ghế / Cây';
  return 'Vật thể 3D';
}

function copyAttrFiltered(THREE, attr, remapList) {
  const itemSize = attr.itemSize;
  const count = remapList.length;
  const Ctor = attr.isInterleavedBufferAttribute || !attr.array?.constructor ? Float32Array : attr.array.constructor;
  const out = new Ctor(count * itemSize);
  for (let i = 0; i < count; i++) {
    const src = remapList[i];
    const dst = i * itemSize;
    if (itemSize >= 1) out[dst] = attr.getX(src);
    if (itemSize >= 2) out[dst + 1] = attr.getY(src);
    if (itemSize >= 3) out[dst + 2] = attr.getZ(src);
    if (itemSize >= 4) out[dst + 3] = attr.getW(src);
  }
  return new THREE.BufferAttribute(out, itemSize, Boolean(attr.normalized));
}

function buildIslandTransformMatrices(THREE, root, rootInv, mesh, islBox, ov) {
  const dx = ov?.dx || 0;
  const dy = ov?.dy || 0;
  const dz = ov?.dz || 0;
  const rotY = (-(ov?.rot || 0) * Math.PI) / 180;
  const px = (islBox.min.x + islBox.max.x) / 2;
  const py = islBox.min.y;
  const pz = (islBox.min.z + islBox.max.z) / 2;

  const transformRoot = new THREE.Matrix4()
    .makeTranslation(px + dx, py + dy, pz + dz)
    .multiply(new THREE.Matrix4().makeRotationY(rotY))
    .multiply(new THREE.Matrix4().makeTranslation(-px, -py, -pz));

  mesh.updateMatrixWorld(true);
  const meshInRoot = new THREE.Matrix4().copy(rootInv).multiply(mesh.matrixWorld);
  const invMeshInRoot = new THREE.Matrix4().copy(meshInRoot).invert();
  const matLocal = new THREE.Matrix4().copy(invMeshInRoot).multiply(transformRoot).multiply(meshInRoot);
  const normLocal = new THREE.Matrix3().getNormalMatrix(matLocal);
  return { transformRoot, matLocal, normLocal };
}

function applyIslandEdits(THREE, root, rootInv, mesh, islandsWithItems, edits) {
  const geo = mesh.geometry;
  const pos = geo?.attributes?.position;
  if (!pos) return;
  const rawIdx = geo.index ? geo.index.array : null;
  const origTriCount = rawIdx ? Math.floor(rawIdx.length / 3) : Math.floor(pos.count / 3);
  const getIdx = (k) => (rawIdx ? rawIdx[k] : k);

  const anyEdited = islandsWithItems.some((entry) => {
    const ov = edits?.[entry.item.id];
    return ov && (ov.hidden || ov.dx || ov.dy || ov.dz || ov.rot);
  });

  if (!anyEdited) {
    const map = new Array(origTriCount).fill(null);
    for (const entry of islandsWithItems) {
      for (const t of entry.tris) map[t] = entry.item.id;
    }
    mesh.userData.triToSceneItemId = map;
    return;
  }

  // Ẩn wireframe outline đi kèm để tránh vệt đường nét cũ đứng nguyên chỗ
  for (const ch of mesh.children) {
    if (ch.isLineSegments || ch.isLine) ch.visible = false;
  }

  const keptTris = [];
  const triMatrix = new Map();
  const triMoveId = new Map();
  const triToId = [];

  for (const entry of islandsWithItems) {
    const ov = edits?.[entry.item.id];
    if (ov?.hidden) {
      entry.item.hidden = true;
      continue;
    }
    const hasMove = ov && (ov.dx || ov.dy || ov.dz || ov.rot);
    let mats = null;
    if (hasMove) {
      mats = buildIslandTransformMatrices(THREE, root, rootInv, mesh, entry.item.baseBox, ov);
      const pts = [
        [entry.item.baseBox.min.x, entry.item.baseBox.min.y, entry.item.baseBox.min.z],
        [entry.item.baseBox.max.x, entry.item.baseBox.min.y, entry.item.baseBox.min.z],
        [entry.item.baseBox.min.x, entry.item.baseBox.max.y, entry.item.baseBox.min.z],
        [entry.item.baseBox.max.x, entry.item.baseBox.max.y, entry.item.baseBox.min.z],
        [entry.item.baseBox.min.x, entry.item.baseBox.min.y, entry.item.baseBox.max.z],
        [entry.item.baseBox.max.x, entry.item.baseBox.min.y, entry.item.baseBox.max.z],
        [entry.item.baseBox.min.x, entry.item.baseBox.max.y, entry.item.baseBox.max.z],
        [entry.item.baseBox.max.x, entry.item.baseBox.max.y, entry.item.baseBox.max.z],
      ];
      const nextBox = new THREE.Box3();
      const vTmp = new THREE.Vector3();
      for (const [x, y, z] of pts) {
        nextBox.expandByPoint(vTmp.set(x, y, z).applyMatrix4(mats.transformRoot));
      }
      entry.item.box = boxToPlain(nextBox);
      entry.item.currentCenter = boxCenter(entry.item.box);
    }
    for (const t of entry.tris) {
      keptTris.push(t);
      triToId.push(entry.item.id);
      if (mats) {
        triMatrix.set(t, mats);
        triMoveId.set(t, entry.item.id);
      }
    }
  }

  // Giữ các tam giác khác không thuộc islandsWithItems (nếu có phần nhỏ bị bỏ qua)
  const accounted = new Set();
  for (const entry of islandsWithItems) {
    for (const t of entry.tris) accounted.add(t);
  }
  for (let t = 0; t < origTriCount; t++) {
    if (!accounted.has(t)) {
      keptTris.push(t);
      triToId.push(null);
    }
  }

  const remap = [];
  const vertMat = [];
  const seen = new Map();
  for (const t of keptTris) {
    const m = triMatrix.get(t) || null;
    const suffix = triMoveId.get(t) || '';
    for (let k = 0; k < 3; k++) {
      const oldVi = getIdx(t * 3 + k);
      const key = `${oldVi}:${suffix}`;
      let newVi = seen.get(key);
      if (newVi === undefined) {
        newVi = remap.length;
        seen.set(key, newVi);
        remap.push(oldVi);
        vertMat.push(m);
      }
    }
  }

  const newGeo = new THREE.BufferGeometry();
  for (const [attrName, attr] of Object.entries(geo.attributes)) {
    if (attr && typeof attr.getX === 'function') {
      newGeo.setAttribute(attrName, copyAttrFiltered(THREE, attr, remap));
    }
  }
  const newPos = newGeo.getAttribute('position');
  const newNor = newGeo.getAttribute('normal');
  const v = new THREE.Vector3();
  for (let i = 0; i < remap.length; i++) {
    const m = vertMat[i];
    if (!m) continue;
    v.set(newPos.getX(i), newPos.getY(i), newPos.getZ(i)).applyMatrix4(m.matLocal);
    newPos.setXYZ(i, v.x, v.y, v.z);
    if (newNor) {
      v.set(newNor.getX(i), newNor.getY(i), newNor.getZ(i)).applyMatrix3(m.normLocal).normalize();
      newNor.setXYZ(i, v.x, v.y, v.z);
    }
  }

  const idxOut = remap.length > 65535 ? new Uint32Array(keptTris.length * 3) : new Uint16Array(keptTris.length * 3);
  for (let i = 0; i < keptTris.length; i++) {
    const t = keptTris[i];
    const suffix = triMoveId.get(t) || '';
    for (let k = 0; k < 3; k++) {
      idxOut[i * 3 + k] = seen.get(`${getIdx(t * 3 + k)}:${suffix}`);
    }
  }
  newGeo.setIndex(new THREE.BufferAttribute(idxOut, 1));
  newGeo.computeBoundingBox();
  newGeo.computeBoundingSphere();

  mesh.geometry = newGeo;
  mesh.userData.triToSceneItemId = triToId;
  if (!geo.userData?.shared) geo.dispose?.();
}

function syncItemColliders(colliders, item, ov) {
  if (!Array.isArray(colliders) || !ov || item.baseBox.min.y >= 1.9) return;
  const bx = item.baseBox;
  const bw = bx.max.x - bx.min.x;
  const bd = bx.max.z - bx.min.z;
  const bh = bx.max.y - bx.min.y;
  const bcx = item.baseCenter.x;
  const bcz = item.baseCenter.z;
  const dx = ov.dx || 0;
  const dz = ov.dz || 0;
  const rotDeg = ov.rot || 0;
  const rotY = (-rotDeg * Math.PI) / 180;
  let claimed = false;

  for (let i = colliders.length - 1; i >= 0; i--) {
    const c = colliders[i];
    if (!c) continue;
    const fitsSize = c.w <= bw + 0.65 && c.d <= bd + 0.65;
    const insideCenter =
      Math.abs(c.x - bcx) <= Math.max(0.42, bw * 0.48) &&
      Math.abs(c.z - bcz) <= Math.max(0.42, bd * 0.48);
    if (!fitsSize || !insideCenter) continue;

    claimed = true;
    if (ov.hidden) {
      colliders.splice(i, 1);
    } else if (dx || dz || rotDeg) {
      const [rx, rz] = rotatePointXZ(c.x, c.z, bcx, bcz, rotY);
      c.x = Math.round((rx + dx) * 1000) / 1000;
      c.z = Math.round((rz + dz) * 1000) / 1000;
      if (Math.abs(rotDeg) > 0.01) {
        c.rot = Math.round((((c.rot || 0) + rotDeg) % 360 + 360) % 360 * 1000) / 1000;
      }
    }
  }

  if (!claimed && !ov.hidden && (dx || dz) && bh >= 0.25 && bw >= 0.2 && bd >= 0.2) {
    colliders.push({
      x: Math.round((bcx + dx) * 1000) / 1000,
      z: Math.round((bcz + dz) * 1000) / 1000,
      w: Math.round(bw * 1000) / 1000,
      d: Math.round(bd * 1000) / 1000,
      rot: Math.round(((rotDeg % 360 + 360) % 360) * 1000) / 1000,
    });
  }
}

/**
 * Khám phá mọi vật thể nội thất rời trong cảnh 3D (kể cả cụm đảo bàn/ghế/cột bên trong mesh gộp),
 * gắn danh sách `root.userData.sceneItems`, đồng thời áp dụng `meta.items` (dịch chuyển, xoay, ẩn) mà không làm tăng số Mesh.
 */
export function discoverAndApplySceneItems(THREE, root, colliders = [], meta = null) {
  if (!root) return [];
  root.updateMatrixWorld(true);
  const rootInv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const edits = meta?.items && typeof meta.items === 'object' ? meta.items : {};

  const container =
    root.children.length === 1 && !root.children[0].isMesh && root.children[0].name?.startsWith('unity-room:')
      ? root.children[0]
      : root;

  const usedIds = new Map();
  const allocId = (box) => {
    const cx = (box.min.x + box.max.x) / 2;
    const cz = (box.min.z + box.max.z) / 2;
    const raw = `obj_${fmtKeyPart(cx)}_${fmtKeyPart(cz)}_${fmtKeyPart(box.min.y)}`;
    const count = (usedIds.get(raw) || 0) + 1;
    usedIds.set(raw, count);
    return count === 1 ? raw : `${raw}_${count}`;
  };

  const sceneItems = [];
  const pendingObjectNodes = [];

  const collectFrom = (node) => {
    for (const ch of [...node.children]) {
      if (!ch || ch.isLight || ch.isCamera || ch.isLine || ch.isLineSegments || ch.isSprite) continue;
      const name = typeof ch.name === 'string' ? ch.name : '';
      if (
        SKIP_STRUCTURAL_NAMES.has(name) ||
        name.startsWith('frame:') ||
        name.startsWith('zone-group:') ||
        name.startsWith('prop:') ||
        name.startsWith('point:') ||
        /^collider/i.test(name) ||
        ch.userData?.wallPiece
      ) {
        continue;
      }

      if (ch.isInstancedMesh) {
        const mtx = new THREE.Matrix4();
        const meshRel = new THREE.Matrix4().copy(rootInv).multiply(ch.matrixWorld);
        if (!ch.geometry.boundingBox) ch.geometry.computeBoundingBox();
        const gb = ch.geometry.boundingBox;
        for (let i = 0; i < ch.count; i++) {
          ch.getMatrixAt(i, mtx);
          const worldInst = new THREE.Matrix4().copy(meshRel).multiply(mtx);
          const instBox = gb ? gb.clone().applyMatrix4(worldInst) : new THREE.Box3();
          if (instBox.isEmpty() || isStructuralBox(instBox, meta)) continue;
          const id = allocId(instBox);
          const baseBox = boxToPlain(instBox);
          const baseCenter = boxCenter(baseBox);
          const ov = edits[id];
          const item = {
            id,
            kind: 'instance',
            mesh: ch,
            instanceId: i,
            label: labelForSceneItem(instBox, name),
            baseBox,
            baseCenter,
            box: baseBox,
            currentCenter: baseCenter,
            hidden: Boolean(ov?.hidden),
          };
          if (ov?.hidden) {
            mtx.makeScale(0, 0, 0);
            ch.setMatrixAt(i, mtx);
            ch.instanceMatrix.needsUpdate = true;
          } else if (ov && (ov.dx || ov.dy || ov.dz || ov.rot)) {
            const { matLocal, transformRoot } = buildIslandTransformMatrices(THREE, root, rootInv, ch, baseBox, ov);
            const nextInst = new THREE.Matrix4().copy(matLocal).multiply(mtx);
            ch.setMatrixAt(i, nextInst);
            ch.instanceMatrix.needsUpdate = true;
            const nb = instBox.clone().applyMatrix4(transformRoot);
            item.box = boxToPlain(nb);
            item.currentCenter = boxCenter(item.box);
          }
          syncItemColliders(colliders, item, ov);
          sceneItems.push(item);
        }
        continue;
      }

      if (!ch.isMesh) {
        if (hasFrameDescendant(ch)) {
          collectFrom(ch);
          continue;
        }
        const b = boxInRoot(THREE, rootInv, ch);
        if (b.isEmpty() || isStructuralBox(b, meta)) continue;
        const id = allocId(b);
        const baseBox = boxToPlain(b);
        const baseCenter = boxCenter(baseBox);
        const ov = edits[id];
        const item = {
          id,
          kind: 'object',
          object: ch,
          label: labelForSceneItem(b, name),
          baseBox,
          baseCenter,
          box: baseBox,
          currentCenter: baseCenter,
          hidden: Boolean(ov?.hidden),
        };
        pendingObjectNodes.push({ item, ov });
        sceneItems.push(item);
        continue;
      }

      const meshBox = boxInRoot(THREE, rootInv, ch);
      if (meshBox.isEmpty() || isStructuralBox(meshBox, meta)) continue;

      const geo = ch.geometry;
      const islands = extractMeshIslands(geo, 0.015);
      if (islands.length <= 1) {
        const id = allocId(meshBox);
        const baseBox = boxToPlain(meshBox);
        const baseCenter = boxCenter(baseBox);
        const ov = edits[id];
        const item = {
          id,
          kind: 'object',
          object: ch,
          label: labelForSceneItem(meshBox, name),
          baseBox,
          baseCenter,
          box: baseBox,
          currentCenter: baseCenter,
          hidden: Boolean(ov?.hidden),
        };
        pendingObjectNodes.push({ item, ov });
        sceneItems.push(item);
        continue;
      }

      // Mesh gộp nhiều cụm rời (bàn tròn, ghế, sofa, cột...): biến đổi từng cụm trực tiếp trên BufferGeometry (0 tăng Mesh)
      ch.updateMatrixWorld(true);
      const meshRel = new THREE.Matrix4().copy(rootInv).multiply(ch.matrixWorld);
      const islandsWithItems = [];
      for (const isl of islands) {
        const localBox = new THREE.Box3(
          new THREE.Vector3(isl.box[0], isl.box[1], isl.box[2]),
          new THREE.Vector3(isl.box[3], isl.box[4], isl.box[5]),
        );
        const b = localBox.applyMatrix4(meshRel);
        if (b.isEmpty() || isStructuralBox(b, meta)) continue;
        const id = allocId(b);
        const baseBox = boxToPlain(b);
        const baseCenter = boxCenter(baseBox);
        const item = {
          id,
          kind: 'island',
          mesh: ch,
          label: labelForSceneItem(b, name),
          baseBox,
          baseCenter,
          box: baseBox,
          currentCenter: baseCenter,
          hidden: false,
        };
        islandsWithItems.push({ item, tris: isl.tris });
        sceneItems.push(item);
      }

      if (islandsWithItems.length > 0) {
        applyIslandEdits(THREE, root, rootInv, ch, islandsWithItems, edits);
        for (const entry of islandsWithItems) {
          syncItemColliders(colliders, entry.item, edits[entry.item.id]);
        }
      }
    }
  };

  collectFrom(container);

  for (const { item, ov } of pendingObjectNodes) {
    const obj = item.object;
    if (obj && !obj.userData?.sceneItemId) {
      obj.userData.sceneItemId = item.id;
    }
    if (ov?.hidden) {
      item.hidden = true;
      obj.parent?.remove(obj);
      disposeTree(obj);
    } else if (ov && (ov.dx || ov.dy || ov.dz || ov.rot)) {
      const dx = ov.dx || 0;
      const dy = ov.dy || 0;
      const dz = ov.dz || 0;
      const rotY = (-(ov.rot || 0) * Math.PI) / 180;
      const px = item.baseCenter.x;
      const py = item.baseBox.min.y;
      const pz = item.baseCenter.z;
      const matRoot = new THREE.Matrix4()
        .makeTranslation(px + dx, py + dy, pz + dz)
        .multiply(new THREE.Matrix4().makeRotationY(rotY))
        .multiply(new THREE.Matrix4().makeTranslation(-px, -py, -pz));
      applyRootTransformToObject(THREE, root, rootInv, obj, matRoot);
      const nb = boxInRoot(THREE, rootInv, obj);
      if (!nb.isEmpty()) {
        item.box = boxToPlain(nb);
        item.currentCenter = boxCenter(item.box);
      }
    }
    syncItemColliders(colliders, item, ov);
  }

  root.userData.sceneItems = sceneItems;
  return sceneItems;
}
