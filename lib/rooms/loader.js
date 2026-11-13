// Safe loader for room / floor-shell pieces: never throws, falls back to a placeholder room.
import { validateMeta, validateBuild } from './contract.js';
import { placeholderMeta, buildPlaceholder } from './placeholder.js';
import { applyWorldUVs } from './worldUV.js';
import { markFloorDecals } from './decals.js';
import { applyContent, bindTexts } from './text.js';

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
// layout.roomOverrides[id] / layout.shellOverrides[floorId] (lib/data/schema.js): doors / frames / walls có khoá nào thì
// THAY HẲN danh sách đó; points / texts (nội dung) GỘP theo mã điểm / khoá chữ (lib/rooms/text.js applyContent).
export const LIST_KEYS = ['doors', 'frames', 'walls'];
export const CONTENT_KEYS = ['points', 'texts'];
export const OVERRIDE_KEYS = [...LIST_KEYS, ...CONTENT_KEYS];
const hasOwn = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);

export function hasOverride(override) {
  return OVERRIDE_KEYS.some((k) => hasOwn(override, k));
}

// Meta hiệu lực: bản sao nông của meta trong file với các danh sách lấy từ chỉnh sửa, chữ điểm thông tin / chữ vẽ đã
// sửa gộp vào (điểm ẩn bỏ khỏi points, chữ đã sửa nằm ở texts[key].value). Không đụng tới meta gốc.
export function effectiveMeta(meta, override) {
  if (!meta || !hasOverride(override)) return meta;
  const out = { ...meta };
  for (const k of LIST_KEYS) if (hasOwn(override, k)) out[k] = override[k];
  return applyContent(out, { points: override.points, texts: override.texts });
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
  } catch (e) {
    return fallback([`build() ném lỗi: ${msg(e)}`], piece.warnings);
  }
  let v;
  try {
    v = validateBuild(piece.meta, result, THREE);
  } catch (e) {
    return fallback([`validateBuild lỗi: ${msg(e)}`], piece.warnings);
  }
  if (v.errors.length) return fallback(v.errors, [...piece.warnings, ...v.warnings]);
  result.group.userData.pieceId = pid;
  applyWorldUVs(result.group); // uv theo mét cho bề mặt ctx.mat(kind) có texture lặp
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
