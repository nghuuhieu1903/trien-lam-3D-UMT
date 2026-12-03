// Logic thuần cho màn "Sửa phòng" (components/admin/RoomEditor.jsx): không DOM, không three.js.
// Bản sửa (edit) = { doors, frames, walls, points, texts }: doors / frames / walls là bản sao của meta hiệu lực; points /
// texts là nội dung đã sửa (dạng như trong chỉnh sửa: { mã điểm: { title?, tag?, desc?, specs?, hidden? } },
// { khoá chữ: chữ }). overrideFromEdit rút ra chỉnh sửa tối thiểu để lưu vào layout.roomOverrides / shellOverrides.
// Luật đặt trên tường lấy từ lib/rooms/contract.js.
import {
  validateMeta, checkWalkability, spanFits, wallHalf, wallLength, doorGap, frameHitsDoor, frameGap,
  isWallOpen, isWallFrameOnOpenWall, LIMITS, WALL_T,
} from '../rooms/contract.js';
import { validateFloor, elevatorIssues } from '../layout/validate.js';
import { EXTRA_OVERRIDE_LIMITS, ROOM_SIZE_RANGE, findInvalidOverrides, normalizePieceOverride } from '../data/schema.js';
import { effectiveMeta } from '../rooms/loader.js';
import { PROP_CATALOG, propColliders, propFootprint } from '../rooms/props.js';
import { applyContent, cleanText, textMax } from '../rooms/text.js';

export const SNAP = 0.05; // bước bám lưới (m), giữ Alt để đặt tự do
export const STEP = 0.05; // mũi tên
export const BIG_STEP = 0.25; // Shift + mũi tên
export const MIN_FRAME = 0.2;
export const DEFAULT_FRAME = { w: 1.2, h: 0.9, y: 1.8 };
export const DEFAULT_SHELL_FRAME = { w: 1, h: 1.4, y: 1.7 };
export const DEFAULT_DOOR = { width: LIMITS.minDoorWidth, height: LIMITS.minDoorHeight };

export const ROOM_NAMES = {
  atrium: 'Sảnh Chính & Cầu Thang Thư Viện',
  lobby1: 'Sảnh Tầng 1',
  onehub: 'ONE UMT HUB',
  admissions: 'Phòng Tuyển Sinh',
  coffee1: 'Coffee Tầng 1',
  library: 'Thư Viện UMT',
  libhall: 'Sảnh Thư Viện Lầu 3',
  winlab: 'Phòng Máy Windows Lab',
  imac: 'Phòng Máy Apple iMac Lab',
  studio: 'Phim Trường Studio',
  auditorium: 'Hội Trường Lớn UMT',
};

// Bảng màu tường (giá trị lưu vào layout.json là mã hex – dữ liệu cảnh 3D, không phải màu giao diện).
export const WALL_PALETTE = [
  { label: 'Trắng ngà', hex: '#F7F3EC' },
  { label: 'Kem', hex: '#E8E4DA' },
  { label: 'Xám nhạt', hex: '#D1D5DB' },
  { label: 'Xám xanh', hex: '#CBD5E1' },
  { label: 'Gỗ mật ong', hex: '#D9A35E' },
  { label: 'Xanh UMT', hex: '#1E376C' },
  { label: 'Cyan nhạt', hex: '#ACE5F4' },
  { label: 'Trắng sứ', hex: '#F8FAFC' },
  { label: 'Be ấm', hex: '#E5DEC9' },
  { label: 'Ghi sáng', hex: '#E2E8F0' },
  { label: 'Xám than', hex: '#334155' },
];

export const FLOOR_KINDS = [
  { kind: 'floorTile', label: 'Gạch lát' },
  { kind: 'floorPolished', label: 'Đá mài bóng' },
  { kind: 'floorWood', label: 'Sàn gỗ' },
  { kind: 'floorCarpet', label: 'Thảm' },
];

export const FLOOR_PALETTE = [
  { label: 'Gạch kem', hex: '#F1EBE1' },
  { label: 'Đá sáng', hex: '#E5E7EB' },
  { label: 'Gỗ sồi', hex: '#D9A35E' },
  { label: 'Gỗ óc chó', hex: '#8B5E3C' },
  { label: 'Thảm ghi', hex: '#B8B0A4' },
  { label: 'Xanh slate', hex: '#475569' },
];

export const CEILING_PALETTE = [
  { label: 'Trắng mây', hex: '#F1F5F9' },
  { label: 'Trắng tinh', hex: '#FFFFFF' },
  { label: 'Kem nhạt', hex: '#F7F3EC' },
  { label: 'Xám nhạt', hex: '#E2E8F0' },
  { label: 'Xám đậm', hex: '#334155' },
  { label: 'Xanh đêm', hex: '#1E293B' },
];

export const PROP_PALETTE = [
  { label: 'Trắng ngà', hex: '#F7F3EC' },
  { label: 'Xanh UMT', hex: '#1E376C' },
  { label: 'Gỗ mật ong', hex: '#D9A35E' },
  { label: 'Bạc', hex: '#C9CED6' },
  { label: 'Xám than', hex: '#334155' },
  { label: 'Đỏ UMT', hex: '#ED1B30' },
];

export const PROP_MATERIAL_OPTIONS = [
  { kind: 'wallPaint', label: 'Sơn mờ' },
  { kind: 'wood', label: 'Gỗ' },
  { kind: 'glass', label: 'Kính trong' },
  { kind: 'metal', label: 'Kim loại' },
];

const EPS = 1e-6;
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);
const r3 = (v) => Math.round(v * 1000) / 1000 + 0;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const clone = (v) => JSON.parse(JSON.stringify(v ?? null));
const same = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export const snap = (v, free = false) => (free ? v : r3(Math.round(v / SNAP) * SNAP));
// Khung có x, z: đặt tự do (standee, khung sảnh tầng) – kéo trên sơ đồ, không thuộc tường nào.
export const isWallFrame = (f) => !(isNum(f?.x) && isNum(f?.z));

export function effectiveSize(base, edit) {
  if (!base?.size) return null;
  if (edit?.size && isNum(edit.size.w) && isNum(edit.size.d)) {
    return { w: edit.size.w, d: edit.size.d, h: base.size.h };
  }
  return base.size;
}

// meta: meta hiệu lực (danh sách cửa / khung / tường); override: chỉnh sửa đã lưu (lấy nội dung đã sửa).
// baseMeta: meta gốc từ file phòng (nếu truyền) để tự động nối lại các khung displayZones còn thiếu do bản override cũ.
export function editFromMeta(meta, override = null, baseMeta = null) {
  const frames = clone(meta.frames ?? []);
  const baseSource = baseMeta || meta;
  if (baseSource?.displayZones && Array.isArray(baseSource?.frames)) {
    const existingIds = new Set(frames.map((f) => f.id));
    for (const f of baseSource.frames) {
      if (baseSource.displayZones[f.id] && !existingIds.has(f.id)) {
        frames.push(clone(f));
        existingIds.add(f.id);
      }
    }
  }
  let size = null;
  if (override?.size && isNum(override.size.w) && isNum(override.size.d)) {
    size = clone(override.size);
  } else if (
    baseSource?.size &&
    meta?.size &&
    (Math.abs(meta.size.w - baseSource.size.w) > 0.005 || Math.abs(meta.size.d - baseSource.size.d) > 0.005)
  ) {
    size = { w: r3(meta.size.w), d: r3(meta.size.d) };
  }
  return {
    doors: clone(meta.doors ?? []),
    frames,
    walls: clone(meta.walls ?? {}),
    size,
    points: clone(override?.points ?? {}),
    customPoints: clone(override?.customPoints ?? []),
    texts: clone(override?.texts ?? {}),
    props: clone(override?.props ?? []),
    surfaces: clone(override?.surfaces ?? null),
    items: clone(override?.items ?? {}),
  };
}

const SURFACE_KEYS = ['floorKind', 'floorColor', 'ceilingColor'];
function cleanSurfaces(s) {
  if (!s || typeof s !== 'object') return null;
  const out = {};
  for (const k of SURFACE_KEYS) if (s[k]) out[k] = s[k];
  return Object.keys(out).length ? out : null;
}

const hasKey = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);
const basePoint = (base, id) => (base.points ?? []).find((p) => p.id === id);
const customPoint = (edit, id) => (edit.customPoints ?? []).find((p) => p.id === id);

// Nội dung đã sửa còn áp được (điểm / khoá chữ còn trong file phòng, điểm thêm mới, mục không rỗng).
function contentOverride(base, edit) {
  const o = {};
  const points = {};
  for (const [id, p] of Object.entries(edit.points ?? {})) {
    if (basePoint(base, id) && p && Object.keys(p).length) points[id] = p;
  }
  if (Object.keys(points).length) o.points = points;
  const baseIds = new Set((base.points ?? []).map((p) => p.id));
  const seenCustom = new Set();
  const customPoints = [];
  for (const cp of edit.customPoints ?? []) {
    if (!cp || !cp.id || baseIds.has(cp.id) || seenCustom.has(cp.id)) continue;
    seenCustom.add(cp.id);
    customPoints.push(cp);
  }
  if (customPoints.length) o.customPoints = customPoints;
  const texts = {};
  for (const [k, v] of Object.entries(edit.texts ?? {})) if (hasKey(base.texts, k) && typeof v === 'string') texts[k] = v;
  if (Object.keys(texts).length) o.texts = texts;
  return o;
}

// Chỉnh sửa tối thiểu so với meta trong file (chưa chuẩn hoá): chỉ danh sách đã khác, walls khi có tường được đặt,
// nội dung đã sửa, props và surfaces khi có.
export function rawOverride(base, edit) {
  const o = {};
  if (Array.isArray(base.doors) && !same(edit.doors, base.doors)) o.doors = edit.doors;
  if (!same(edit.frames, base.frames ?? [])) o.frames = edit.frames;
  if (Object.keys(edit.walls ?? {}).length) o.walls = edit.walls;
  if (
    base?.size &&
    edit?.size &&
    isNum(edit.size.w) &&
    isNum(edit.size.d) &&
    (Math.abs(edit.size.w - base.size.w) > 0.005 || Math.abs(edit.size.d - base.size.d) > 0.005)
  ) {
    o.size = { w: r3(edit.size.w), d: r3(edit.size.d) };
  }
  if (edit.props?.length > 0) o.props = edit.props;
  const surf = cleanSurfaces(edit.surfaces);
  if (surf) o.surfaces = surf;
  if (Object.keys(edit.items ?? {}).length) o.items = edit.items;
  return { ...o, ...contentOverride(base, edit) };
}

// Chỉnh sửa đúng như máy chủ sẽ lưu (lib/data/schema.js normalizePieceOverride) – thứ tour sẽ áp.
export function overrideFromEdit(base, edit, { shell = false } = {}) {
  return normalizePieceOverride(rawOverride(base, edit), { shell });
}

// Meta hiệu lực của bản sửa (giống lib/rooms/loader.js effectiveMeta(base, overrideFromEdit(base, edit))).
export function editMeta(base, edit) {
  const out = { ...base, frames: edit.frames };
  if (base?.size && edit?.size && isNum(edit.size.w) && isNum(edit.size.d)) {
    out.size = { w: edit.size.w, d: edit.size.d, h: base.size.h };
  }
  if (Array.isArray(base.doors)) out.doors = edit.doors;
  if (Object.keys(edit.walls ?? {}).length) out.walls = edit.walls;
  else delete out.walls;
  if (edit.props?.length > 0) out.props = edit.props;
  else delete out.props;
  const surf = cleanSurfaces(edit.surfaces);
  if (surf) out.surfaces = surf;
  else delete out.surfaces;
  if (Object.keys(edit.items ?? {}).length) out.items = edit.items;
  else delete out.items;
  return applyContent(out, contentOverride(base, edit));
}

// ------------------------------------------------------------------ nội dung (chữ điểm thông tin, chữ vẽ)

const trimLines = (s) => String(s ?? '').replace(/\r\n?/g, '\n').trim();
const specRows = (specs) => (specs ?? []).map((s) => ({ label: trimLines(s?.label), value: trimLines(s?.value) })).filter((s) => s.label || s.value);

// Chữ và vị trí đang hiệu lực của điểm `id` (để hiện trong ô nhập) + đã sửa / tự thêm chưa.
export function pointView(base, edit, id) {
  const p = basePoint(base, id);
  if (p) {
    const o = edit.points?.[id] ?? {};
    const pick = (k) => (typeof o[k] === 'string' ? o[k] : p[k] ?? '');
    return {
      id,
      title: pick('title'),
      tag: pick('tag'),
      desc: pick('desc'),
      specs: (Array.isArray(o.specs) ? o.specs : p.specs ?? []).map((s) => ({ label: String(s.label ?? ''), value: String(s.value ?? '') })),
      hidden: o.hidden === true,
      x: isNum(o.x) ? o.x : p.x,
      y: isNum(o.y) ? o.y : p.y,
      z: isNum(o.z) ? o.z : p.z,
      standX: isNum(o.standX) ? o.standX : p.standX,
      standZ: isNum(o.standZ) ? o.standZ : p.standZ,
      isCustom: false,
      edited: Object.keys(o).length > 0,
    };
  }
  const cp = customPoint(edit, id);
  if (cp) {
    return {
      id: cp.id,
      title: String(cp.title ?? ''),
      tag: String(cp.tag ?? ''),
      desc: String(cp.desc ?? ''),
      specs: (cp.specs ?? []).map((s) => ({ label: String(s.label ?? ''), value: String(s.value ?? '') })),
      hidden: cp.hidden === true,
      x: cp.x,
      y: cp.y,
      z: cp.z,
      standX: cp.standX,
      standZ: cp.standZ,
      isCustom: true,
      edited: true,
    };
  }
  return { id, title: '', tag: '', desc: '', specs: [], hidden: false, isCustom: false, edited: false };
}

// Danh sách toàn bộ điểm (gốc + tự thêm) ở trạng thái hiệu lực hiện tại.
export function allPointsView(base, edit) {
  const seen = new Set();
  const list = [];
  for (const p of base.points ?? []) {
    if (!p?.id || seen.has(p.id)) continue;
    seen.add(p.id);
    list.push(pointView(base, edit, p.id));
  }
  for (const cp of edit.customPoints ?? []) {
    if (!cp?.id || seen.has(cp.id)) continue;
    seen.add(cp.id);
    list.push(pointView(base, edit, cp.id));
  }
  return list;
}

// Sửa chữ của điểm `id`: patch { title?, tag?, desc?, specs?, hidden? }. Với điểm gốc, trường trùng mặc định
// thì bỏ khỏi chỉnh sửa; tiêu đề để trống = dùng tiêu đề mặc định; hidden false = hiện như thường.
export function setPoint(base, edit, id, patch) {
  const p = basePoint(base, id);
  if (p) {
    const cur = { ...(edit.points?.[id] ?? {}) };
    for (const k of ['title', 'tag', 'desc']) {
      if (!hasKey(patch, k)) continue;
      const v = trimLines(patch[k]);
      if (v === trimLines(p[k]) || (k === 'title' && !v)) delete cur[k];
      else cur[k] = patch[k];
    }
    if (hasKey(patch, 'specs')) {
      if (same(specRows(patch.specs), specRows(p.specs))) delete cur.specs;
      else cur.specs = (patch.specs ?? []).map((s) => ({ label: String(s.label ?? ''), value: String(s.value ?? '') }));
    }
    if (hasKey(patch, 'hidden')) {
      if (patch.hidden) cur.hidden = true;
      else delete cur.hidden;
    }
    const points = { ...(edit.points ?? {}) };
    if (Object.keys(cur).length) points[id] = cur;
    else delete points[id];
    return { ...edit, points };
  }
  const cp = customPoint(edit, id);
  if (!cp) return edit;
  const next = { ...cp };
  if (hasKey(patch, 'title')) next.title = String(patch.title ?? '');
  if (hasKey(patch, 'desc')) next.desc = String(patch.desc ?? '');
  if (hasKey(patch, 'tag')) {
    if (trimLines(patch.tag)) next.tag = String(patch.tag);
    else delete next.tag;
  }
  if (hasKey(patch, 'specs')) {
    const rows = (patch.specs ?? []).map((s) => ({ label: String(s.label ?? ''), value: String(s.value ?? '') }));
    if (rows.length) next.specs = rows;
    else delete next.specs;
  }
  if (hasKey(patch, 'hidden')) {
    if (patch.hidden) next.hidden = true;
    else delete next.hidden;
  }
  return { ...edit, customPoints: (edit.customPoints ?? []).map((item) => (item.id === id ? next : item)) };
}

export function resetPoint(edit, id) {
  const points = { ...(edit.points ?? {}) };
  delete points[id];
  return { ...edit, points };
}

// Thêm điểm thông tin mới tại `pos` ({ x?, y?, z? }), bám lưới và giữ trong lòng phòng.
export function addCustomPoint(base, edit, pos = null) {
  const list = edit.customPoints ?? [];
  if (list.length >= EXTRA_OVERRIDE_LIMITS.customPoints) {
    return { error: `Đã đạt giới hạn ${EXTRA_OVERRIDE_LIMITS.customPoints} điểm thông tin thêm` };
  }
  const id = nextId([...(base.points ?? []), ...list], 'diem');
  const s = effectiveSize(base, edit);
  const lim = (v, half) => (s ? clamp(v, -half + WALL_T, half - WALL_T) : v);
  const rawX = isNum(pos?.x) ? pos.x : (base.anchors?.hall?.x ?? base.anchors?.center?.x ?? 0);
  const rawZ = isNum(pos?.z) ? pos.z : (base.anchors?.hall?.z ?? base.anchors?.center?.z ?? 0);
  const rawY = isNum(pos?.y) ? pos.y : 1.4;
  const pt = {
    id,
    title: 'Điểm thông tin mới',
    desc: '',
    x: r3(lim(snap(rawX), s?.w / 2)),
    y: r3(s ? clamp(snap(rawY), 0.2, Math.max(0.2, s.h - 0.2)) : snap(rawY)),
    z: r3(lim(snap(rawZ), s?.d / 2)),
  };
  return { id, edit: { ...edit, customPoints: [...list, pt] } };
}

// Dời điểm thông tin (gốc hoặc tự thêm): patch { x?, y?, z?, standX?, standZ? }.
export function movePoint(base, edit, id, patch, { free = false } = {}) {
  const s = effectiveSize(base, edit);
  const lim = (v, half) => (s ? clamp(v, -half + WALL_T, half - WALL_T) : v);
  const limY = (v) => (s ? clamp(v, 0.2, Math.max(0.2, s.h - 0.2)) : v);
  const applyCoords = (target, defaults = null) => {
    const next = { ...target };
    if (isNum(patch?.x)) {
      const v = r3(lim(snap(patch.x, free), s?.w / 2));
      if (defaults && Math.abs(v - defaults.x) < EPS) delete next.x;
      else next.x = v;
    }
    if (isNum(patch?.z)) {
      const v = r3(lim(snap(patch.z, free), s?.d / 2));
      if (defaults && Math.abs(v - defaults.z) < EPS) delete next.z;
      else next.z = v;
    }
    if (isNum(patch?.y)) {
      const v = r3(limY(snap(patch.y, free)));
      if (defaults && isNum(defaults.y) && Math.abs(v - defaults.y) < EPS) delete next.y;
      else next.y = v;
    }
    if (isNum(patch?.standX) && isNum(patch?.standZ)) {
      const sx = r3(lim(snap(patch.standX, free), s?.w / 2));
      const sz = r3(lim(snap(patch.standZ, free), s?.d / 2));
      if (defaults && Math.abs(sx - (defaults.standX ?? defaults.x)) < EPS && Math.abs(sz - (defaults.standZ ?? defaults.z)) < EPS) {
        delete next.standX;
        delete next.standZ;
      } else {
        next.standX = sx;
        next.standZ = sz;
      }
    }
    return next;
  };
  const bp = basePoint(base, id);
  if (bp) {
    const cur = { ...(edit.points?.[id] ?? {}) };
    const next = applyCoords(cur, bp);
    const points = { ...(edit.points ?? {}) };
    if (Object.keys(next).length) points[id] = next;
    else delete points[id];
    return { ...edit, points };
  }
  const cp = customPoint(edit, id);
  if (cp) {
    return {
      ...edit,
      customPoints: (edit.customPoints ?? []).map((item) => (item.id === id ? applyCoords(item) : item)),
    };
  }
  return edit;
}

export function removeCustomPoint(edit, id) {
  return { ...edit, customPoints: (edit.customPoints ?? []).filter((p) => p.id !== id) };
}

// Chữ vẽ `key` để hiện trong ô nhập: { key, label, value, default, multiline, maxLength, edited }.
export function textView(base, edit, key) {
  const d = base.texts?.[key] ?? { label: key, default: '' };
  const edited = hasKey(edit.texts, key);
  return {
    key,
    label: d.label,
    value: edited ? edit.texts[key] : d.default,
    default: d.default,
    multiline: d.multiline === true,
    maxLength: textMax(d),
    edited,
  };
}

// Sửa chữ vẽ `key`; trùng chữ mặc định thì bỏ khỏi chỉnh sửa. Chữ rỗng được giữ (xoá chữ trên bảng).
export function setText(base, edit, key, value) {
  const d = base.texts?.[key];
  if (!d) return edit;
  const texts = { ...(edit.texts ?? {}) };
  if (cleanText(d, value) === d.default) delete texts[key];
  else texts[key] = String(value ?? '');
  return { ...edit, texts };
}

export function resetText(edit, key) {
  const texts = { ...(edit.texts ?? {}) };
  delete texts[key];
  return { ...edit, texts };
}

// Đếm cho tiêu đề mục: số điểm / chữ của phòng, số đã sửa, số điểm đang ẩn.
export function contentCounts(base, edit) {
  const c = contentOverride(base, edit);
  const customCount = (c.customPoints ?? []).length;
  return {
    points: (base.points ?? []).length + customCount,
    texts: Object.keys(base.texts ?? {}).length,
    editedPoints: Object.keys(c.points ?? {}).length + customCount,
    editedTexts: Object.keys(c.texts ?? {}).length,
    hiddenPoints: Object.values(c.points ?? {}).filter((p) => p.hidden).length + (c.customPoints ?? []).filter((p) => p.hidden).length,
  };
}

// ------------------------------------------------------------------ luật trên tường

// Vật `item` (kind 'door' | 'frame') có đặt hợp luật trên tường của nó không, so với các vật khác của meta.
export function fits(meta, kind, item) {
  const H = meta.size.h;
  const doors = (meta.doors ?? []).filter((d) => d.wall === item.wall && d.id !== item.id);
  const frames = (meta.frames ?? []).filter((f) => isWallFrame(f) && f.wall === item.wall && f.id !== item.id);
  if (kind === 'door') {
    if (!spanFits(meta, item.wall, item.offset, item.width) || item.height > H + EPS) return false;
    return doors.every((d) => doorGap(item, d) >= -EPS) && frames.every((f) => !frameHitsDoor(f, item));
  }
  if (!spanFits(meta, item.wall, item.offset, item.w)) return false;
  if (item.y - item.h / 2 < -EPS || item.y + item.h / 2 > H + EPS) return false;
  return doors.every((d) => !frameHitsDoor(item, d)) && frames.every((f) => frameGap(item, f) >= -EPS);
}

// Kẹp kích thước và vị trí vào trong tường (chưa xét vật khác).
function clampItem(meta, kind, item) {
  const half = wallHalf(meta, item.wall);
  const H = meta.size.h;
  if (kind === 'door') {
    const width = clamp(item.width, DEFAULT_DOOR.width, Math.max(DEFAULT_DOOR.width, 2 * half));
    return { ...item, width, offset: r3(clamp(item.offset, -half + width / 2, half - width / 2)) };
  }
  const w = clamp(item.w, MIN_FRAME, Math.max(MIN_FRAME, 2 * half));
  const h = clamp(item.h, MIN_FRAME, Math.max(MIN_FRAME, H));
  return { ...item, w, h, offset: r3(clamp(item.offset, -half + w / 2, half - w / 2)), y: r3(clamp(item.y, h / 2, H - h / 2)) };
}

const FIELDS = { door: ['offset', 'width'], frame: ['offset', 'y', 'w', 'h'] };
const listKey = (kind) => (kind === 'door' ? 'doors' : 'frames');
const replace = (edit, kind, item) => ({ ...edit, [listKey(kind)]: edit[listKey(kind)].map((x) => (x.id === item.id ? item : x)) });

// Kéo / đổi cỡ vật `id`: patch các trường số (offset, y, w, h, width). Bám lưới (trừ free), kẹp trong tường; chạm vật
// khác thì dừng ở chỗ hợp lệ xa nhất trên đường từ vị trí cũ tới vị trí muốn. Vật đang sai luật thì đi tự do để sửa.
export function moveItem(base, edit, kind, id, patch, { free = false } = {}) {
  const meta = editMeta(base, edit);
  const prev = meta[listKey(kind)].find((x) => x.id === id);
  if (!prev) return edit;
  const at = (t) => {
    const it = { ...prev };
    for (const k of FIELDS[kind]) {
      if (!isNum(patch[k])) continue;
      const from = prev[k] ?? 0;
      it[k] = snap(from + (patch[k] - from) * t, free);
    }
    return clampItem(meta, kind, it);
  };
  const want = at(1);
  if (fits(meta, kind, want) || !fits(meta, kind, prev)) return replace(edit, kind, want);
  for (let k = 39; k >= 1; k--) {
    const it = at(k / 40);
    if (fits(meta, kind, it)) return replace(edit, kind, it);
  }
  return edit;
}

function nextId(list, prefix) {
  const ids = new Set(list.map((x) => x.id));
  let n = 1;
  while (ids.has(`${prefix}${n}`)) n++;
  return `${prefix}${n}`;
}

// Chỗ trống đầu tiên trên tường, dò từ giữa ra hai bên theo bước SNAP.
function findSpot(meta, kind, item) {
  const half = wallHalf(meta, item.wall);
  for (let k = 0; k * SNAP <= half + EPS; k++) {
    for (const s of k ? [k * SNAP, -k * SNAP] : [0]) {
      const it = { ...item, offset: r3(s) };
      if (fits(meta, kind, it)) return it;
    }
  }
  return null;
}

export function addFrame(base, edit, wall) {
  const meta = editMeta(base, edit);
  const id = nextId(edit.frames, 'khung');
  const h = Math.min(DEFAULT_FRAME.h, meta.size.h);
  const it = findSpot(meta, 'frame', { id, wall, offset: 0, y: snap(Math.min(DEFAULT_FRAME.y, meta.size.h - h / 2)), w: DEFAULT_FRAME.w, h });
  if (!it) return { error: 'Tường này không còn chỗ cho khung mới' };
  return { id, edit: { ...edit, frames: [...edit.frames, it] } };
}

// Khung đặt tự do (sảnh tầng): tại (x, z), quay mặt Nam.
export function addExplicitFrame(edit, { x, z }) {
  const id = nextId(edit.frames, 'khung');
  const f = { id, x: snap(x), z: snap(z), rot: 0, ...DEFAULT_SHELL_FRAME };
  return { id, edit: { ...edit, frames: [...edit.frames, f] } };
}

export function addDoor(base, edit, wall) {
  const meta = editMeta(base, edit);
  const id = nextId(edit.doors, 'cua');
  const it = findSpot(meta, 'door', { id, wall, offset: 0, ...DEFAULT_DOOR });
  if (!it) return { error: 'Tường này không còn chỗ cho cửa mới' };
  return { id, edit: { ...edit, doors: [...edit.doors, it] } };
}

export function removeItem(edit, kind, id) {
  const hasOpenWall = Object.values(edit.walls ?? {}).some((w) => w?.kind === 'open');
  if (kind === 'door' && edit.doors.length <= 1 && !hasOpenWall) {
    return { error: 'Phòng cần ít nhất một cửa – không xoá được cửa cuối cùng' };
  }
  const k = listKey(kind);
  return { edit: { ...edit, [k]: edit[k].filter((x) => x.id !== id) } };
}

// Kéo khung đặt tự do trên sơ đồ hoặc trong 3D; hỗ trợ x, y, z và tự dời kèm standX/standZ nếu có.
export function moveExplicit(base, edit, id, { x, y, z }, { free = false } = {}) {
  const s = effectiveSize(base, edit);
  const lim = (v, half) => (s ? clamp(v, -half + WALL_T, half - WALL_T) : v);
  const limY = (v) => (s ? clamp(v, 0.1, Math.max(0.2, s.h - 0.1)) : clamp(v, 0.1, 6));
  const cur = edit.frames.find((f) => f.id === id);
  if (!cur) return edit;
  const nx = isNum(x) ? r3(lim(snap(x, free), s?.w / 2)) : cur.x;
  const nz = isNum(z) ? r3(lim(snap(z, free), s?.d / 2)) : cur.z;
  const ny = isNum(y) ? r3(limY(snap(y, free))) : cur.y;
  const dx = isNum(nx) && isNum(cur.x) ? nx - cur.x : 0;
  const dz = isNum(nz) && isNum(cur.z) ? nz - cur.z : 0;
  return {
    ...edit,
    frames: edit.frames.map((f) => {
      if (f.id !== id) return f;
      const next = { ...f, x: nx, z: nz };
      if (isNum(ny)) next.y = ny;
      if ((dx || dz) && isNum(f.standX) && isNum(f.standZ)) {
        next.standX = r3(lim(f.standX + dx, s?.w / 2));
        next.standZ = r3(lim(f.standZ + dz, s?.d / 2));
      }
      return next;
    }),
  };
}

export function rotateExplicit(edit, id, deg = 45) {
  return { ...edit, frames: edit.frames.map((f) => (f.id === id ? { ...f, rot: r3((((f.rot || 0) + deg) % 360 + 360) % 360) } : f)) };
}

// Đặt kiểu / màu một tường: patch { kind?, color? } (color null = bỏ màu riêng); patch null = về như code phòng.
export function setWall(edit, wall, patch) {
  const walls = { ...edit.walls };
  if (patch === null) delete walls[wall];
  else {
    const cur = { kind: 'solid', ...walls[wall], ...patch };
    if (!cur.color) delete cur.color;
    walls[wall] = cur;
  }
  return { ...edit, walls };
}

function rotatedHalfExtents(x, z, w, d, rot = 0) {
  const rad = ((rot || 0) * Math.PI) / 180;
  const cs = Math.abs(Math.cos(rad));
  const sn = Math.abs(Math.sin(rad));
  return {
    hx: Math.abs(x) + (w * cs + d * sn) / 2,
    hz: Math.abs(z) + (w * sn + d * cs) / 2,
  };
}

// Ngưỡng kích thước sàn tối thiểu an toàn { minW, minD } (Hướng B) để tường không cắt vào nội thất gốc hoặc vật admin đã đặt.
export function minSafeRoomSize(base, baseColliders = [], edit = null) {
  if (!base?.size) return { minW: ROOM_SIZE_RANGE.min, minD: ROOM_SIZE_RANGE.min };
  const baseHalfW = base.size.w / 2;
  const baseHalfD = base.size.d / 2;
  let halfW = ROOM_SIZE_RANGE.min / 2;
  let halfD = ROOM_SIZE_RANGE.min / 2;

  const growBase = (hx, hz) => {
    if (isNum(hx)) halfW = Math.max(halfW, Math.min(baseHalfW, hx));
    if (isNum(hz)) halfD = Math.max(halfD, Math.min(baseHalfD, hz));
  };
  const growUser = (hx, hz) => {
    if (isNum(hx)) halfW = Math.max(halfW, hx);
    if (isNum(hz)) halfD = Math.max(halfD, hz);
  };

  if (base.id === 'coffee1') {
    growBase(15.2 / 2, 0);
  }

  for (const c of baseColliders ?? []) {
    if (!c || !isNum(c.x) || !isNum(c.z) || !isNum(c.w) || !isNum(c.d)) continue;
    const ext = rotatedHalfExtents(c.x, c.z, c.w, c.d, c.rot);
    growBase(ext.hx + WALL_T + 0.15, ext.hz + WALL_T + 0.15);
  }

  if (base.spawn && isNum(base.spawn.x) && isNum(base.spawn.z)) {
    growBase(Math.abs(base.spawn.x) + WALL_T + 0.45, Math.abs(base.spawn.z) + WALL_T + 0.45);
  }

  for (const st of base.seats ?? []) {
    if (!st || !isNum(st.x) || !isNum(st.z)) continue;
    growBase(Math.abs(st.x) + WALL_T + 0.35, Math.abs(st.z) + WALL_T + 0.35);
    if (isNum(st.standX) && isNum(st.standZ)) {
      growBase(Math.abs(st.standX) + WALL_T + 0.35, Math.abs(st.standZ) + WALL_T + 0.35);
    }
  }

  for (const bp of base.points ?? []) {
    if (!bp?.id) continue;
    const ov = edit?.points?.[bp.id];
    if (ov?.hidden === true) continue;
    const px = isNum(ov?.x) ? ov.x : bp.x;
    const pz = isNum(ov?.z) ? ov.z : bp.z;
    const moved = isNum(ov?.x) || isNum(ov?.z);
    if (isNum(px) && isNum(pz)) {
      (moved ? growUser : growBase)(Math.abs(px) + WALL_T + 0.2, Math.abs(pz) + WALL_T + 0.2);
    }
    const sx = isNum(ov?.standX) ? ov.standX : bp.standX;
    const sz = isNum(ov?.standZ) ? ov.standZ : bp.standZ;
    const standMoved = isNum(ov?.standX) || isNum(ov?.standZ);
    if (isNum(sx) && isNum(sz)) {
      (standMoved ? growUser : growBase)(Math.abs(sx) + WALL_T + 0.35, Math.abs(sz) + WALL_T + 0.35);
    }
  }

  for (const cp of edit?.customPoints ?? []) {
    if (!cp || cp.hidden === true) continue;
    if (isNum(cp.x) && isNum(cp.z)) {
      growUser(Math.abs(cp.x) + WALL_T + 0.2, Math.abs(cp.z) + WALL_T + 0.2);
    }
    if (isNum(cp.standX) && isNum(cp.standZ)) {
      growUser(Math.abs(cp.standX) + WALL_T + 0.35, Math.abs(cp.standZ) + WALL_T + 0.35);
    }
  }

  const doors = edit?.doors ?? base.doors ?? [];
  for (const d of doors) {
    if (!d || !isNum(d.width)) continue;
    const req = Math.abs(d.offset || 0) + d.width / 2 + WALL_T;
    if (d.wall === 'N' || d.wall === 'S') growUser(req, 0);
    else if (d.wall === 'E' || d.wall === 'W') growUser(0, req);
  }

  const metaForWalls = { ...base, walls: edit?.walls ?? base.walls ?? {} };
  const frames = edit?.frames ?? base.frames ?? [];
  for (const f of frames) {
    if (!f) continue;
    const bf = (base.frames ?? []).find((x) => x.id === f.id);
    if (isNum(f.standX) && isNum(f.standZ)) {
      const standUnchanged = bf && bf.standX === f.standX && bf.standZ === f.standZ;
      (standUnchanged ? growBase : growUser)(Math.abs(f.standX) + WALL_T, Math.abs(f.standZ) + WALL_T);
    }
    if (isWallFrameOnOpenWall(metaForWalls, f)) continue;
    if (isWallFrame(f)) {
      if (isNum(f.w)) {
        const req = Math.abs(f.offset || 0) + f.w / 2 + WALL_T;
        if (f.wall === 'N' || f.wall === 'S') growUser(req, 0);
        else if (f.wall === 'E' || f.wall === 'W') growUser(0, req);
      }
    } else if (isNum(f.x) && isNum(f.z)) {
      const unchangedBase = bf && Math.abs((bf.x ?? 0) - f.x) < 1e-4 && Math.abs((bf.z ?? 0) - f.z) < 1e-4;
      (unchangedBase ? growBase : growUser)(Math.abs(f.x) + WALL_T, Math.abs(f.z) + WALL_T);
    }
  }

  for (const p of edit?.props ?? []) {
    if (!p || !isNum(p.x) || !isNum(p.z)) continue;
    const fp = propFootprint(p);
    const ext = rotatedHalfExtents(p.x, p.z, fp.w, fp.d, fp.rot);
    growUser(ext.hx + WALL_T, ext.hz + WALL_T);
  }

  const toMinDim = (half, baseDim) => {
    const raw = 2 * half;
    const ceiled = Math.ceil(raw * 10 - 1e-7) / 10;
    const val = raw <= baseDim + 1e-7 && ceiled > baseDim ? baseDim : ceiled;
    return Math.min(ROOM_SIZE_RANGE.max, Math.max(ROOM_SIZE_RANGE.min, val));
  };
  return {
    minW: toMinDim(halfW, base.size.w),
    minD: toMinDim(halfD, base.size.d),
  };
}

export function setRoomSize(base, edit, patch, baseColliders = []) {
  if (!base?.size) return edit;
  if (patch === null) return { ...edit, size: null };
  const { minW, minD } = minSafeRoomSize(base, baseColliders, edit);
  const curW = edit?.size?.w ?? base.size.w;
  const curD = edit?.size?.d ?? base.size.d;
  const w = clamp(isNum(patch?.w) ? patch.w : curW, minW, ROOM_SIZE_RANGE.max);
  const d = clamp(isNum(patch?.d) ? patch.d : curD, minD, ROOM_SIZE_RANGE.max);
  if (Math.abs(w - base.size.w) < 0.01 && Math.abs(d - base.size.d) < 0.01) {
    return { ...edit, size: null };
  }
  return { ...edit, size: { w: r3(w), d: r3(d) } };
}

// ------------------------------------------------------------------ đạo cụ 3D & vật liệu sàn/trần

export function addProp(base, edit, kind, pos = null) {
  if (!PROP_CATALOG[kind]) return { error: 'Loại đạo cụ không hợp lệ' };
  const list = edit.props ?? [];
  if (list.length >= EXTRA_OVERRIDE_LIMITS.props) {
    return { error: `Đã đạt giới hạn ${EXTRA_OVERRIDE_LIMITS.props} đạo cụ 3D` };
  }
  const id = nextId([...(base.props ?? []), ...list], 'prop');
  const s = effectiveSize(base, edit);
  const lim = (v, half) => (s ? clamp(v, -half + WALL_T, half - WALL_T) : v);
  const rawX = isNum(pos?.x) ? pos.x : (base.anchors?.hall?.x ?? base.anchors?.center?.x ?? 0);
  const rawZ = isNum(pos?.z) ? pos.z : (base.anchors?.hall?.z ?? base.anchors?.center?.z ?? 0);
  const prop = {
    id,
    kind,
    x: r3(lim(snap(rawX), s?.w / 2)),
    z: r3(lim(snap(rawZ), s?.d / 2)),
    rot: 0,
  };
  return { id, edit: { ...edit, props: [...list, prop] } };
}

export function moveProp(base, edit, id, pos, { free = false } = {}) {
  const s = effectiveSize(base, edit);
  const lim = (v, half) => (s ? clamp(v, -half + WALL_T, half - WALL_T) : v);
  return {
    ...edit,
    props: (edit.props ?? []).map((p) => {
      if (p.id !== id) return p;
      const next = { ...p };
      if (isNum(pos?.x)) next.x = r3(lim(snap(pos.x, free), s?.w / 2));
      if (isNum(pos?.z)) next.z = r3(lim(snap(pos.z, free), s?.d / 2));
      return next;
    }),
  };
}

export function rotateProp(edit, id, deltaDeg = 45) {
  return {
    ...edit,
    props: (edit.props ?? []).map((p) => (p.id === id ? { ...p, rot: r3((((p.rot || 0) + deltaDeg) % 360 + 360) % 360) } : p)),
  };
}

export function updateProp(edit, id, patch) {
  if (!patch || typeof patch !== 'object') return edit;
  return {
    ...edit,
    props: (edit.props ?? []).map((p) => {
      if (p.id !== id) return p;
      const next = { ...p };
      for (const [k, v] of Object.entries(patch)) {
        if (k === 'id') continue;
        if (v === null || v === undefined || v === '') delete next[k];
        else next[k] = v;
      }
      return next;
    }),
  };
}

export function removeProp(edit, id) {
  return { ...edit, props: (edit.props ?? []).filter((p) => p.id !== id) };
}

export function setSurfaces(edit, patch) {
  if (patch === null) return { ...edit, surfaces: null };
  const next = { ...(edit.surfaces ?? {}) };
  for (const [k, v] of Object.entries(patch)) {
    if (!SURFACE_KEYS.includes(k)) continue;
    if (!v) delete next[k];
    else next[k] = v;
  }
  return { ...edit, surfaces: Object.keys(next).length ? next : null };
}

// ------------------------------------------------------------------ vật thể nội thất có sẵn (meta.items)

function cleanSceneItemPatch(next) {
  const out = {};
  for (const k of ['dx', 'dy', 'dz']) {
    if (isNum(next[k])) {
      const v = r3(next[k]);
      if (Math.abs(v) >= 1e-4) out[k] = v;
    }
  }
  if (isNum(next.rot)) {
    const v = r3(((next.rot % 360) + 360) % 360);
    if (Math.abs(v) >= 1e-4 && Math.abs(v - 360) >= 1e-4) out.rot = v;
  }
  if (next.hidden === true) out.hidden = true;
  return out;
}

export function updateSceneItem(edit, itemId, patch) {
  if (!itemId || !patch || typeof patch !== 'object') return edit;
  const items = { ...(edit.items ?? {}) };
  const cur = { ...(items[itemId] ?? {}) };
  for (const [k, v] of Object.entries(patch)) {
    if (v === null || v === undefined || v === false) delete cur[k];
    else cur[k] = v;
  }
  const cleaned = cleanSceneItemPatch(cur);
  if (Object.keys(cleaned).length) items[itemId] = cleaned;
  else delete items[itemId];
  return { ...edit, items };
}

export function moveSceneItem(base, edit, itemId, { dx, dy, dz }, { free = false } = {}) {
  const cur = edit.items?.[itemId] ?? {};
  const next = { ...cur };
  if (isNum(dx)) next.dx = clamp(snap(dx, free), -60, 60);
  if (isNum(dy)) next.dy = clamp(snap(dy, free), -6, 6);
  if (isNum(dz)) next.dz = clamp(snap(dz, free), -60, 60);
  return updateSceneItem(edit, itemId, next);
}

export function rotateSceneItem(edit, itemId, deltaDeg = 45) {
  const cur = edit.items?.[itemId] ?? {};
  const nextRot = (((cur.rot || 0) + deltaDeg) % 360 + 360) % 360;
  return updateSceneItem(edit, itemId, { rot: r3(nextRot) });
}

export function setSceneItemHidden(edit, itemId, hidden) {
  return updateSceneItem(edit, itemId, { hidden: Boolean(hidden) });
}

export function resetSceneItem(edit, itemId) {
  if (!edit?.items?.[itemId]) return edit;
  const items = { ...edit.items };
  delete items[itemId];
  return { ...edit, items };
}

/**
 * Áp dụng delta kéo/xoay từ Gizmo 3D (`RoomView3D`) lên đối tượng đang chọn (`frame` | `point` | `prop` | `item`).
 */
export function applyTargetTransform(base, edit, target, { dx = 0, dy = 0, dz = 0, dRotDeg = 0, free = false } = {}) {
  if (!target?.id || !edit) return edit;
  if (target.kind === 'frame') {
    const f = (edit.frames ?? []).find((x) => x.id === target.id);
    if (!f) return edit;
    if (isWallFrame(f)) {
      const dOffset = f.wall === 'N' ? dx : f.wall === 'S' ? -dx : f.wall === 'E' ? dz : f.wall === 'W' ? -dz : 0;
      return moveItem(base, edit, 'frame', target.id, {
        offset: (f.offset || 0) + dOffset,
        y: (isNum(f.y) ? f.y : 1.6) + dy,
      }, { free });
    }
    let next = edit;
    if (dx || dy || dz) {
      next = moveExplicit(base, next, target.id, {
        x: (f.x || 0) + dx,
        y: (isNum(f.y) ? f.y : 1.5) + dy,
        z: (f.z || 0) + dz,
      }, { free });
    }
    if (dRotDeg) next = rotateExplicit(next, target.id, dRotDeg);
    return next;
  }
  if (target.kind === 'point') {
    const pv = pointView(base, edit, target.id);
    if (!pv || (!isNum(pv.x) && !isNum(pv.z))) return edit;
    return movePoint(base, edit, target.id, {
      x: (pv.x || 0) + dx,
      y: (isNum(pv.y) ? pv.y : 1.5) + dy,
      z: (pv.z || 0) + dz,
    }, { free });
  }
  if (target.kind === 'prop') {
    const pr = (edit.props ?? []).find((p) => p.id === target.id);
    if (!pr) return edit;
    let next = edit;
    if (dx || dz) {
      next = moveProp(base, next, target.id, { x: (pr.x || 0) + dx, z: (pr.z || 0) + dz }, { free });
    }
    if (dy) {
      const dims = propDimensions(pr);
      const ny = r3(clamp(snap((dims.y || 0) + dy, free), 0, 6));
      next = updateProp(next, target.id, { y: ny === 0 ? null : ny });
    }
    if (dRotDeg) next = rotateProp(next, target.id, dRotDeg);
    return next;
  }
  if (target.kind === 'item') {
    const cur = edit.items?.[target.id] ?? {};
    let next = edit;
    if (dx || dy || dz) {
      next = moveSceneItem(base, next, target.id, {
        dx: (cur.dx || 0) + dx,
        dy: (cur.dy || 0) + dy,
        dz: (cur.dz || 0) + dz,
      }, { free });
    }
    if (dRotDeg) next = rotateSceneItem(next, target.id, dRotDeg);
    return next;
  }
  return edit;
}

/**
 * Khôi phục vị trí / góc xoay gốc cho đối tượng đang chọn trong 3D.
 */
export function resetTargetTransform(base, edit, target) {
  if (!target?.id || !edit) return edit;
  if (target.kind === 'item') return resetSceneItem(edit, target.id);
  if (target.kind === 'point') {
    if (basePoint(base, target.id)) return resetPoint(edit, target.id);
    return edit;
  }
  if (target.kind === 'prop') return updateProp(edit, target.id, { rot: null, y: null });
  if (target.kind === 'frame') {
    const bf = (base?.frames ?? []).find((f) => f.id === target.id);
    if (!bf) return edit;
    const exists = (edit.frames ?? []).some((f) => f.id === target.id);
    const nextFrames = exists
      ? edit.frames.map((f) => (f.id === target.id ? clone(bf) : f))
      : [...(edit.frames ?? []), clone(bf)];
    return { ...edit, frames: nextFrames };
  }
  return edit;
}

/**
 * Xoá (nếu là đối tượng admin thêm) hoặc ẩn (nếu là đối tượng gốc) từ phím Delete / nút trên toolbar 3D.
 */
export function deleteTargetTransform(base, edit, target) {
  if (!target?.id || !edit) return { edit };
  if (target.kind === 'item') return { edit: setSceneItemHidden(edit, target.id, true), hidden: true };
  if (target.kind === 'prop') return { edit: removeProp(edit, target.id), deleted: true };
  if (target.kind === 'point') {
    if (customPoint(edit, target.id)) return { edit: removeCustomPoint(edit, target.id), deleted: true };
    return { edit: setPoint(base, edit, target.id, { hidden: true }), hidden: true };
  }
  if (target.kind === 'frame') {
    const res = removeItem(edit, 'frame', target.id);
    return res?.error ? res : { edit: res.edit, deleted: true };
  }
  return { edit };
}

// ------------------------------------------------------------------ kiểm tra

// Vấn đề bố cục của tầng (thông báo). Phòng: chỉ của phòng đang sửa (meta thay cho phòng đó). Sảnh: mọi phòng trên tầng
// + lối trước thang máy, với vật cản của khung tầng `obstacles` (dựng theo chỉnh sửa sảnh).
function floorMessages(floor, { meta, obstacles }) {
  const rooms = floor.placement ? [...floor.rooms.filter((r) => r.id !== floor.placement.id), { ...floor.placement, meta }] : floor.rooms;
  const shellObstacles = obstacles ?? floor.obstacles ?? [];
  const issues = validateFloor({ walkable: floor.walkable, shellObstacles, rooms, connections: floor.connections ?? [] })
    .filter((it) => !floor.placement || it.roomId === floor.placement.id);
  if (!floor.placement) issues.push(...elevatorIssues({ elevators: floor.elevators ?? [], shellObstacles, rooms }));
  return issues.map((it) => it.message);
}

const uniq = (a) => [...new Set(a)];

// Lỗi (chặn Lưu / Xuất bản) và cảnh báo của bản sửa, kiểm tra trên đúng dữ liệu máy chủ sẽ lưu: validateMeta +
// checkWalkability (colliders: vật cản do code phòng dựng + vật cản của đạo cụ 3D) + bố cục tầng.
// floor (phòng): { walkable, obstacles, rooms, placement, connections }.
// floor (sảnh): { walkable, rooms, elevators, connections, baseObstacles, obstacles } – obstacles là vật cản của khung tầng
// dựng theo chỉnh sửa (standee), baseObstacles theo file.
// Vấn đề bố cục có từ trước khi sửa chỉ là cảnh báo, vấn đề mới do sửa gây ra là lỗi.
export function validateEdit({ base, edit, isShell = false, colliders = [], floor = null }) {
  const raw = rawOverride(base, edit);
  const stored = normalizePieceOverride(raw, { shell: isShell });
  const meta = effectiveMeta(base, stored) ?? base;
  const errors = [];
  const bad = findInvalidOverrides(isShell ? { shellOverrides: { [base.id || 'x']: raw } } : { roomOverrides: { [base.id || 'x']: raw } });
  if (bad) errors.push(bad);
  const v = validateMeta(meta, { expectedId: base.id, isShell });
  errors.push(...v.errors);
  const warnings = [...v.warnings];
  if (!isShell && !errors.length) {
    const extraColliders = (meta.props ?? []).flatMap((p) => propColliders(p));
    const w = checkWalkability(meta, [...colliders, ...extraColliders]);
    errors.push(...w.errors);
    warnings.push(...w.warnings);
  }
  if (floor && !v.errors.length) {
    const before = new Set(floorMessages(floor, isShell ? { obstacles: floor.baseObstacles } : { meta: base }));
    const metaNoSize = !isShell && base?.size ? { ...meta, size: base.size } : meta;
    const withoutSize = isShell ? before : new Set(floorMessages(floor, { meta: metaNoSize }));
    for (const m of floorMessages(floor, isShell ? { obstacles: floor.obstacles } : { meta })) {
      if (before.has(m) || (!isShell && !withoutSize.has(m))) warnings.push(m);
      else errors.push(m);
    }
  }
  return { errors: uniq(errors), warnings: uniq(warnings), meta };
}
