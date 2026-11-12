// Logic thuần cho màn "Sửa phòng" (components/admin/RoomEditor.jsx): không DOM, không three.js.
// Bản sửa (edit) = { doors, frames, walls } – bản sao của meta hiệu lực; overrideFromEdit rút ra chỉnh sửa tối thiểu
// để lưu vào layout.roomOverrides / shellOverrides. Luật đặt trên tường lấy từ lib/rooms/contract.js.
import {
  validateMeta, checkWalkability, spanFits, wallHalf, doorGap, frameHitsDoor, frameGap, LIMITS, WALL_T,
} from '../rooms/contract.js';
import { validateFloor, elevatorIssues } from '../layout/validate.js';
import { findInvalidOverrides, normalizePieceOverride } from '../data/schema.js';
import { effectiveMeta } from '../rooms/loader.js';

export const SNAP = 0.05; // bước bám lưới (m), giữ Alt để đặt tự do
export const STEP = 0.05; // mũi tên
export const BIG_STEP = 0.25; // Shift + mũi tên
export const MIN_FRAME = 0.2;
export const DEFAULT_FRAME = { w: 1.2, h: 0.9, y: 1.8 };
export const DEFAULT_SHELL_FRAME = { w: 1, h: 1.4, y: 1.7 };
export const DEFAULT_DOOR = { width: LIMITS.minDoorWidth, height: LIMITS.minDoorHeight };

// Bảng màu tường (giá trị lưu vào layout.json là mã hex – dữ liệu cảnh 3D, không phải màu giao diện).
export const WALL_PALETTE = [
  { label: 'Trắng ngà', hex: '#F7F3EC' },
  { label: 'Kem', hex: '#E8E4DA' },
  { label: 'Xám nhạt', hex: '#D1D5DB' },
  { label: 'Xám xanh', hex: '#CBD5E1' },
  { label: 'Gỗ mật ong', hex: '#D9A35E' },
  { label: 'Xanh UMT', hex: '#1E376C' },
  { label: 'Cyan nhạt', hex: '#ACE5F4' },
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

export function editFromMeta(meta) {
  return { doors: clone(meta.doors ?? []), frames: clone(meta.frames ?? []), walls: clone(meta.walls ?? {}) };
}

// Chỉnh sửa tối thiểu so với meta trong file (chưa chuẩn hoá): chỉ danh sách đã khác, walls khi có tường được đặt.
export function rawOverride(base, edit) {
  const o = {};
  if (Array.isArray(base.doors) && !same(edit.doors, base.doors)) o.doors = edit.doors;
  if (!same(edit.frames, base.frames ?? [])) o.frames = edit.frames;
  if (Object.keys(edit.walls ?? {}).length) o.walls = edit.walls;
  return o;
}

// Chỉnh sửa đúng như máy chủ sẽ lưu (lib/data/schema.js normalizePieceOverride) – thứ tour sẽ áp.
export function overrideFromEdit(base, edit, { shell = false } = {}) {
  return normalizePieceOverride(rawOverride(base, edit), { shell });
}

// Meta hiệu lực của bản sửa (giống lib/rooms/loader.js effectiveMeta(base, overrideFromEdit(base, edit))).
export function editMeta(base, edit) {
  const out = { ...base, frames: edit.frames };
  if (Array.isArray(base.doors)) out.doors = edit.doors;
  if (Object.keys(edit.walls ?? {}).length) out.walls = edit.walls;
  else delete out.walls;
  return out;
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
  if (kind === 'door' && edit.doors.length <= 1) return { error: 'Phòng cần ít nhất một cửa – không xoá được cửa cuối cùng' };
  const k = listKey(kind);
  return { edit: { ...edit, [k]: edit[k].filter((x) => x.id !== id) } };
}

// Kéo khung đặt tự do trên sơ đồ; trong phòng thì giữ trong lòng phòng (chừa bề dày tường như contract).
export function moveExplicit(base, edit, id, { x, z }, { free = false } = {}) {
  const s = base.size;
  const lim = (v, half) => (s ? clamp(v, -half + WALL_T, half - WALL_T) : v);
  return {
    ...edit,
    frames: edit.frames.map((f) => (f.id === id ? { ...f, x: r3(lim(snap(x, free), s?.w / 2)), z: r3(lim(snap(z, free), s?.d / 2)) } : f)),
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
// checkWalkability (colliders: vật cản do code phòng dựng, không đổi theo chỉnh sửa) + bố cục tầng.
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
    const w = checkWalkability(meta, colliders);
    errors.push(...w.errors);
    warnings.push(...w.warnings);
  }
  if (floor && !v.errors.length) {
    const before = new Set(floorMessages(floor, isShell ? { obstacles: floor.baseObstacles } : { meta: base }));
    for (const m of floorMessages(floor, isShell ? { obstacles: floor.obstacles } : { meta })) (before.has(m) ? warnings : errors).push(m);
  }
  return { errors: uniq(errors), warnings: uniq(warnings), meta };
}
