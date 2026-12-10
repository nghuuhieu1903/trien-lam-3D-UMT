// Safe loader for room / floor-shell pieces: never throws, falls back to a placeholder room.
import { validateMeta, validateBuild } from './contract.js';
import { placeholderMeta, buildPlaceholder } from './placeholder.js';
import { applyWorldUVs } from './worldUV.js';
import { markFloorDecals } from './decals.js';
import { applyContent, bindTexts } from './text.js';
import { disposeMaterial, disposeTree } from './dispose.js';
import { buildProps } from './props.js';
import { createRoomCtx } from './ctx.js';
import { applyFrameTransformOverrides, discoverAndApplySceneItems } from './sceneItems.js';
import { applyUnityGlbMetaOverrides, loadUnityRoomGlb } from './unityGlb.js';

export const roomUrl = (id) => '/rooms/' + id + '.js';
export const shellUrl = (floorId) => '/floors/' + floorId + '/shell.js';

const msg = (e) => (e && e.message) || String(e);

export async function loadPiece(url, { expectedId, isShell = false } = {}) {
  const fail = (errors, meta = null) => ({ ok: false, meta, build: null, errors, warnings: [] });
  let mod;
  try {
    mod = await import(/* webpackIgnore: true */ url);
  } catch (e) {
    return fail([`Không tải được ${url}: ${msg(e)}`]);
  }
  try {
    const meta = mod && mod.meta;
    const metaObj = meta && typeof meta === 'object' ? meta : null;
    const { errors, warnings } = validateMeta(meta, { expectedId, isShell });
    if (typeof mod.build !== 'function') errors.push('Thiếu hàm build');
    if (errors.length) return { ok: false, meta: metaObj, build: null, errors, warnings };
    // ctx.text(key) cho build gọi thẳng (không qua instantiatePiece, vd. test): chữ mặc định trong meta.texts
    const build = (THREE, ctx) => mod.build(THREE, typeof ctx?.text === 'function' ? ctx : bindTexts(ctx, meta));
    return { ok: true, meta, build, errors: [], warnings };
  } catch (e) {
    return fail([`Không đọc được ${url}: ${msg(e)}`]);
  }
}

// ------------------------------------------------------------------ chỉnh sửa phòng (meta hiệu lực)
// layout.roomOverrides[id] / layout.shellOverrides[floorId] (lib/data/schema.js): doors / frames / walls / props / surfaces có khoá nào thì
// THAY HẲN danh sách/đối tượng đó; points / customPoints / texts (nội dung) GỘP theo mã điểm / khoá chữ (lib/rooms/text.js applyContent).
export const LIST_KEYS = ['doors', 'frames', 'walls', 'size', 'props', 'surfaces', 'items'];
export const CONTENT_KEYS = ['points', 'customPoints', 'texts'];
export const OVERRIDE_KEYS = [...LIST_KEYS, ...CONTENT_KEYS];
const hasOwn = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);

export function hasOverride(override) {
  return OVERRIDE_KEYS.some((k) => hasOwn(override, k));
}

// Meta hiệu lực: bản sao nông của meta trong file với các danh sách lấy từ chỉnh sửa, chữ điểm thông tin / điểm thêm / chữ vẽ đã
// sửa gộp vào (điểm ẩn bỏ khỏi points, điểm mới nối sau, chữ đã sửa nằm ở texts[key].value). Không đụng tới meta gốc.
export function effectiveMeta(meta, override) {
  if (!meta || !hasOverride(override)) return meta;
  const out = { ...meta };
  for (const k of LIST_KEYS) {
    if (!hasOwn(override, k)) continue;
    if (k === 'size') {
      if (override.size && meta.size) out.size = { w: override.size.w, d: override.size.d, h: meta.size.h };
    } else {
      out[k] = override[k];
    }
  }
  if (hasOwn(override, 'frames') && meta.displayZones && Array.isArray(meta.frames) && Array.isArray(out.frames)) {
    const existing = new Set(out.frames.map((f) => f?.id));
    const missingZones = meta.frames.filter((f) => f?.id && meta.displayZones[f.id] && !existing.has(f.id));
    if (missingZones.length) out.frames = [...out.frames, ...missingZones];
  }
  return applyContent(out, { points: override.points, customPoints: override.customPoints, texts: override.texts });
}

// Mảnh đã nạp + chỉnh sửa -> mảnh dựng theo meta hiệu lực (baseMeta: meta trong file). Chỉnh sửa làm meta sai
// luật (lẽ ra trang quản trị đã chặn) thì bỏ qua, giữ phòng như trong file và ghi lý do vào warnings / overrideErrors.
export function applyOverride(piece, override, { expectedId, isShell = false } = {}) {
  if (!piece?.ok || !hasOverride(override)) return piece;
  const meta = effectiveMeta(piece.meta, override);
  const { errors, warnings } = validateMeta(meta, { expectedId: expectedId ?? piece.meta.id, isShell });
  if (errors.length) {
    return { ...piece, overrideErrors: errors, warnings: [...piece.warnings, `Bỏ qua chỉnh sửa phòng: ${errors.join('; ')}`] };
  }
  return { ...piece, meta, baseMeta: piece.meta, warnings };
}

// build() của mảnh đọc `meta` ở phạm vi module (không qua tham số), nên trong lúc build tạm đặt các danh sách hiệu
// lực lên chính đối tượng meta của module rồi trả lại như cũ ngay sau đó (kể cả khi build ném lỗi). build chạy đồng bộ,
// nên không lần dựng nào khác thấy được trạng thái tạm này.
function withMeta(piece, fn) {
  const base = piece.baseMeta;
  if (!base || base === piece.meta) return fn();
  const saved = LIST_KEYS.map((k) => [k, hasOwn(base, k), base[k]]);
  try {
    for (const k of LIST_KEYS) {
      if (hasOwn(piece.meta, k)) base[k] = piece.meta[k];
      else delete base[k];
    }
    return fn();
  } finally {
    for (const [k, had, v] of saved) {
      if (had) base[k] = v;
      else delete base[k];
    }
  }
}

function countMaterialUses(root, mat) {
  let n = 0;
  root.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    if (Array.isArray(o.material)) {
      for (const m of o.material) if (m === mat) n++;
    } else if (o.material === mat) {
      n++;
    }
  });
  return n;
}

function swapMeshMaterial(group, mesh, newMat) {
  if (!mesh || !newMat) return;
  const oldMat = mesh.material;
  mesh.material = newMat;
  if (oldMat && !Array.isArray(oldMat) && oldMat !== newMat && countMaterialUses(group, oldMat) === 0) {
    disposeMaterial(oldMat);
  }
}

function boxFootprintArea(o) {
  const p = o.geometry?.parameters;
  if (p && typeof p.width === 'number' && typeof p.height === 'number') return p.width * p.height;
  if (o.geometry) {
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const b = o.geometry.boundingBox;
    if (b && !b.isEmpty()) {
      const sx = b.max.x - b.min.x;
      const sy = b.max.y - b.min.y;
      const sz = b.max.z - b.min.z;
      return sx * Math.max(sy, sz);
    }
  }
  return 0;
}

function findMainFloorMesh(group) {
  let best = null;
  let bestScore = -1;
  group.traverse((o) => {
    if (!o.isMesh) return;
    if (o.geometry?.type !== 'PlaneGeometry' && o.name !== 'floor' && Math.abs(o.position.y) >= 0.05) return;
    if (Math.abs(o.rotation.x + Math.PI / 2) >= 0.05 || Math.abs(o.position.y) >= 0.05) return;
    const area = boxFootprintArea(o);
    const score = (o.name === 'floor' ? 1e6 : 0) + area;
    if (score > bestScore && area > 0) {
      best = o;
      bestScore = score;
    }
  });
  return best;
}

function findMainCeilingMesh(group, h) {
  if (typeof h !== 'number' || !Number.isFinite(h)) return null;
  let best = null;
  let bestScore = -1;
  group.traverse((o) => {
    if (!o.isMesh || o.name === 'ceiling-leds') return;
    if (o.geometry?.type !== 'PlaneGeometry' && o.name !== 'ceiling' && o.parent?.name !== 'ceiling') return;
    if (Math.abs(o.position.y - h) >= 0.05 || Math.abs(o.rotation.x - Math.PI / 2) >= 0.05) return;
    const area = boxFootprintArea(o);
    if (area > bestScore) {
      best = o;
      bestScore = area;
    }
  });
  return best;
}

function applySurfaceOverride(ctx, group, meta, surfaces) {
  if (surfaces.floorKind || surfaces.floorColor) {
    const floorMesh = findMainFloorMesh(group);
    if (floorMesh) {
      const mat = ctx.mat(surfaces.floorKind || 'floorTile', surfaces.floorColor ? { color: surfaces.floorColor } : undefined);
      swapMeshMaterial(group, floorMesh, mat);
    }
  }
  if (surfaces.ceilingColor) {
    const ceilingMesh = findMainCeilingMesh(group, meta.size?.h);
    if (ceilingMesh) {
      swapMeshMaterial(group, ceilingMesh, ctx.mat('ceiling', { color: surfaces.ceilingColor }));
    }
  }
}

export function instantiatePiece(THREE, ctx, piece, { id, name } = {}) {
  const pid = id ?? piece?.meta?.id;
  const fallback = (errors, warnings = []) => {
    const meta = placeholderMeta(pid, name ?? piece?.meta?.name ?? pid);
    const { group, colliders } = buildPlaceholder(THREE, ctx, meta);
    applyWorldUVs(group);
    markFloorDecals(group);
    group.userData.pieceId = pid;
    return { group, colliders, meta, errors, warnings, isPlaceholder: true };
  };
  if (!piece || !piece.ok) {
    return fallback(piece?.errors?.length ? [...piece.errors] : ['Mảnh không hợp lệ'], piece?.warnings || []);
  }
  let result;
  try {
    // ctx.text(key): chữ vẽ theo meta hiệu lực (chữ admin đã sửa, chưa sửa thì mặc định)
    result = withMeta(piece, () => piece.build(THREE, bindTexts(ctx, piece.meta)));
    if (result?.group) {
      if (piece.isUnityGlb && !piece.meta?.walkable) {
        result.colliders = applyUnityGlbMetaOverrides(THREE, ctx, result.group, result.colliders || [], piece.meta, piece.baseMeta);
      }
      if (piece.meta?.surfaces && typeof piece.meta.surfaces === 'object' && !piece.meta.walkable) {
        applySurfaceOverride(ctx, result.group, piece.meta, piece.meta.surfaces);
      }
      applyFrameTransformOverrides(THREE, result.group, result.colliders || [], piece.meta, piece.baseMeta || piece.meta);
      discoverAndApplySceneItems(THREE, result.group, result.colliders || [], piece.meta);
      if (Array.isArray(piece.meta?.props) && piece.meta.props.length > 0) {
        const built = buildProps(THREE, ctx, piece.meta.props);
        result.group.add(built.group);
        result.colliders = [...(result.colliders || []), ...built.colliders];
      }
      if (!piece.meta?.walkable && piece.baseMeta && Array.isArray(piece.meta?.frames)) {
        const baseFrames = piece.baseMeta.frames || [];
        const addedStandees = piece.meta.frames.filter((f) => f.kind === 'standee' && !baseFrames.some((b) => b.id === f.id));
        if (addedStandees.length > 0) {
          const standeeColliders = addedStandees.map((f) => ({
            x: f.x,
            z: f.z,
            w: Math.max(0.6, (f.w || 0.8) + 0.2),
            d: 0.45,
            rot: f.rot || 0,
          }));
          result.colliders = [...(result.colliders || []), ...standeeColliders];
        }
      }
    }
  } catch (e) {
    if (result?.group) disposeTree(result.group);
    return fallback([`build() ném lỗi: ${msg(e)}`], piece.warnings);
  }
  let v;
  try {
    v = validateBuild(piece.meta, result, THREE);
  } catch (e) {
    if (result?.group) disposeTree(result.group);
    return fallback([`validateBuild lỗi: ${msg(e)}`], piece.warnings);
  }
  if (v.errors.length) {
    if (result?.group) disposeTree(result.group);
    return fallback(v.errors, [...piece.warnings, ...v.warnings]);
  }
  result.group.userData.pieceId = pid;
  if (!piece.isUnityGlb) applyWorldUVs(result.group); // uv theo mét cho bề mặt ctx.mat(kind) có texture lặp
  markFloorDecals(result.group); // thảm / vòng / decal sát sàn: polygonOffset chống z-fighting
  const out = {
    group: result.group,
    colliders: result.colliders,
    meta: piece.meta,
    errors: [],
    warnings: [...piece.warnings, ...v.warnings],
    isPlaceholder: false,
  };
  if (typeof result.update === 'function') out.update = result.update;
  return out;
}

function cloneUnityGroup(src) {
  const cloned = src.clone(true);
  const geoMap = new Map();
  const matMap = new Map();
  const cloneMat = (m) => {
    if (!m) return m;
    if (matMap.has(m)) return matMap.get(m);
    const cm = m.clone();
    cm.userData = { ...m.userData, shared: false };
    for (const [k, v] of Object.entries(cm)) {
      if (v?.isTexture) {
        const ct = v.clone();
        ct.needsUpdate = true;
        cm[k] = ct;
      }
    }
    matMap.set(m, cm);
    return cm;
  };
  cloned.traverse((o) => {
    if (o.isMesh) {
      if (o.geometry) {
        if (!geoMap.has(o.geometry)) geoMap.set(o.geometry, o.geometry.clone());
        o.geometry = geoMap.get(o.geometry);
      }
      if (o.material) {
        o.material = Array.isArray(o.material) ? o.material.map(cloneMat) : cloneMat(o.material);
      }
    }
  });
  return cloned;
}

export const UNITY_OVERRIDES_TIMEOUT_MS = 8000;
const emptyUnityOverrides = () => ({ rooms: {}, shells: {}, exterior: {}, ignored: [] });

/**
 * Lấy danh sách phòng, vỏ tầng và vỏ ngoại thất đang có file .glb chỉnh tay từ Unity.
 * Quá timeoutMs (hoặc lỗi mạng / HTTP) thì trả danh sách rỗng, không để tour treo ở lần tải đầu.
 */
export async function fetchUnityOverrides(fetchImpl = null, timeoutMs = UNITY_OVERRIDES_TIMEOUT_MS) {
  if (typeof window === 'undefined' && !fetchImpl) return emptyUnityOverrides();
  const fn = fetchImpl || globalThis.fetch;
  if (typeof fn !== 'function') return emptyUnityOverrides();
  const ctrl = typeof AbortController === 'function' ? new AbortController() : null;
  let timer;
  const timedOut = new Promise((resolve) => {
    timer = setTimeout(() => { ctrl?.abort(); resolve(null); }, timeoutMs);
  });
  try {
    const work = (async () => {
      const res = await fn('/api/unity-rooms', { cache: 'no-store', signal: ctrl?.signal });
      if (!res?.ok) return null;
      return res.json();
    })();
    work.catch(() => {}); // đã bị timer thắng thì lỗi muộn không thành unhandled rejection
    const data = await Promise.race([work, timedOut]);
    if (!data) return emptyUnityOverrides();
    return {
      rooms: data?.overrides && typeof data.overrides === 'object' ? data.overrides : {},
      shells: data?.shellOverrides && typeof data.shellOverrides === 'object' ? data.shellOverrides : {},
      exterior: data?.exteriorOverrides && typeof data.exteriorOverrides === 'object' ? data.exteriorOverrides : {},
      ignored: Array.isArray(data?.ignored) ? data.ignored : [],
    };
  } catch {
    return emptyUnityOverrides();
  } finally {
    clearTimeout(timer);
  }
}

/** Lấy danh sách phòng đang có file .glb chỉnh tay từ Unity (public/models/rooms/<id>.glb). */
export async function fetchUnityRoomOverrides(fetchImpl = null) {
  const { rooms } = await fetchUnityOverrides(fetchImpl);
  return rooms;
}

/** Tra cứu bản ghi override tương ứng cho 1 phòng hoặc vỏ tầng (hỗ trợ cả id `floor2` lẫn `2`). */
export function resolveUnityPieceOverride(unityOverrides, { id, isShell = false } = {}) {
  if (!unityOverrides || !id) return null;
  if (!isShell) {
    return unityOverrides.rooms?.[id] ?? null;
  }
  const normalizedId = String(id).replace(/^floor-?/, '').replace(/-shell$/, '');
  return unityOverrides.shells?.[normalizedId] ?? unityOverrides.shells?.[String(id)] ?? null;
}

/**
 * Thay phần hình học build() của phòng/vỏ tầng bằng file .glb xuất từ Unity (nếu nạp hợp lệ và qua hợp đồng).
 * Lỗi tải hoặc vượt ngưỡng tam giác thì tự quay về mảnh code JS gốc.
 */
export async function withUnityGlbOverride(THREE, piece, glbUrl, deps = null) {
  const allowShell = Boolean(deps?.allowShell);
  if (!piece?.ok || !glbUrl || (piece.meta?.walkable && !allowShell)) return piece;

  let baseColliders = [];
  let tmp = null;
  try {
    tmp = withMeta(piece, () => piece.build(THREE, bindTexts({ ...createRoomCtx(THREE), shellScale: deps?.shellScale ?? 1 }, piece.meta)));
    baseColliders = Array.isArray(tmp?.colliders) ? [...tmp.colliders] : [];
  } catch {
    baseColliders = [];
  } finally {
    if (tmp?.group) disposeTree(tmp.group);
  }

  const loaded = await loadUnityRoomGlb(THREE, glbUrl, piece.meta, baseColliders, deps);
  if (!loaded.ok) {
    console.warn(loaded.error);
    return piece;
  }

  const keepTemplate = Boolean(deps?.keepTemplate);
  let consumed = false;
  const build = () => {
    if (!keepTemplate && !consumed) {
      consumed = true;
      return { group: loaded.group, colliders: [...loaded.colliders] };
    }
    return { group: cloneUnityGroup(loaded.group), colliders: [...loaded.colliders] };
  };

  return {
    ...piece,
    isUnityGlb: true,
    unityGlbUrl: glbUrl,
    build,
    disposeUnityTemplate: keepTemplate ? () => disposeTree(loaded.group) : undefined,
  };
}
