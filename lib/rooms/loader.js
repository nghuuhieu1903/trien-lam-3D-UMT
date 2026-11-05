// Safe loader for room / floor-shell pieces: never throws, falls back to a placeholder room.
import { validateMeta, validateBuild } from './contract.js';
import { placeholderMeta, buildPlaceholder } from './placeholder.js';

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
    return { ok: true, meta, build: mod.build, errors: [], warnings };
  } catch (e) {
    return fail([`Không đọc được ${url}: ${msg(e)}`]);
  }
}

export function instantiatePiece(THREE, ctx, piece, { id, name } = {}) {
  const pid = id ?? piece?.meta?.id;
  const fallback = (errors, warnings = []) => {
    const meta = placeholderMeta(pid, name ?? piece?.meta?.name ?? pid);
    const { group, colliders } = buildPlaceholder(THREE, ctx, meta);
    group.userData.pieceId = pid;
    return { group, colliders, meta, errors, warnings, isPlaceholder: true };
  };
  if (!piece || !piece.ok) {
    return fallback(piece?.errors?.length ? [...piece.errors] : ['Mảnh không hợp lệ'], piece?.warnings || []);
  }
  let result;
  try {
    result = piece.build(THREE, ctx);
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
