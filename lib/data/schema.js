// Dạng dữ liệu dùng chung cho site / layout / exhibits / images.
import { CONTENT_LIMITS, TEXT_KEY_RE } from '../rooms/text.js';

export const TEXT_LIMITS = { caption: 300, achievement: 2000 };

const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const num = (v, d) => (typeof v === 'number' && Number.isFinite(v) ? v : d);
const str = (v, d = '') => (typeof v === 'string' ? v : d);
const safeKey = (k) => k !== '__proto__';
function truncate(s, n) {
  if (s.length <= n) return s;
  const c = s.charCodeAt(n - 1);
  return s.slice(0, c >= 0xd800 && c <= 0xdbff ? n - 1 : n);
}
const rev = (v) => (Number.isInteger(v) && v >= 0 ? v : 0);

// Id phòng và khung tầng đi thẳng vào import('/rooms/<id>.js'), nên chỉ cho phép ký tự an toàn.
export const ID_RE = /^[A-Za-z0-9_-]+$/;
export const CONNECTION_RE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const isId = (v) => typeof v === 'string' && ID_RE.test(v);
const isEndpoint = (v) => typeof v === 'string' && CONNECTION_RE.test(v);
const isFloorId = (v) => (typeof v === 'string' || typeof v === 'number') && ID_RE.test(String(v));

// Kiểm tra dữ liệu thô admin gửi lên, trước khi normalize âm thầm bỏ mục xấu. Trả về thông báo lỗi hoặc null.
export function findInvalidId(site, layout) {
  if (isObj(site) && site.startFloor !== undefined && !isId(site.startFloor)) return 'Mã tầng không hợp lệ';
  for (const f of isObj(site) && Array.isArray(site.floors) ? site.floors : []) {
    if (!isObj(f) || !isFloorId(f.id)) return 'Mã tầng không hợp lệ';
    if (f.shell !== undefined && !isId(f.shell)) return 'Mã khung tầng không hợp lệ';
  }
  for (const [key, f] of Object.entries(isObj(layout) && isObj(layout.floors) ? layout.floors : {})) {
    if (!ID_RE.test(key)) return 'Mã tầng không hợp lệ';
    if (!isObj(f)) continue;
    for (const r of Array.isArray(f.rooms) ? f.rooms : []) {
      if (!isObj(r) || !isId(r.id)) return 'Mã phòng không hợp lệ';
    }
    for (const c of Array.isArray(f.connections) ? f.connections : []) {
      if (!isObj(c) || !isEndpoint(c.a) || !isEndpoint(c.b)) return 'Điểm nối không hợp lệ';
    }
  }
  return null;
}

export function wrapRot(r) {
  const n = num(r, 0);
  return Math.round((((n % 360) + 360) % 360) * 100) / 100 % 360;
}

export function normalizeSite(json) {
  const j = isObj(json) ? json : {};
  const floors = (Array.isArray(j.floors) ? j.floors : [])
    .filter((f) => isObj(f) && isFloorId(f.id) && (typeof f.shell !== 'string' || !f.shell || isId(f.shell)))
    .map((f) => {
      const id = String(f.id);
      return {
        id,
        label: str(f.label, id),
        name: str(f.name, id),
        status: f.status === 'open' ? 'open' : 'soon',
        shell: typeof f.shell === 'string' && f.shell ? f.shell : id,
      };
    });
  return { revision: rev(j.revision), startFloor: isId(j.startFloor) ? j.startFloor : '1', floors };
}

function normalizePlan(p) {
  const o = isObj(p) ? p : {};
  return {
    image: typeof o.image === 'string' && o.image ? o.image : null,
    imageW: num(o.imageW, 0), // kích thước thật của ảnh (px); 0 = chưa biết
    imageH: num(o.imageH, 0),
    pxPerMeter: num(o.pxPerMeter, 1),
    offsetX: num(o.offsetX, 0),
    offsetZ: num(o.offsetZ, 0),
    rotation: num(o.rotation, 0),
  };
}

// opts.rooms: mã các phòng đang có (máy chủ đọc thư mục public/rooms) – chỉnh sửa của phòng lạ bị bỏ âm thầm.
export function normalizeLayout(json, opts = {}) {
  const j = isObj(json) ? json : {};
  const floors = {};
  for (const [key, f] of Object.entries(isObj(j.floors) ? j.floors : {})) {
    if (!safeKey(key) || !ID_RE.test(key)) continue;
    const o = isObj(f) ? f : {};
    floors[String(key)] = {
      shellScale: num(o.shellScale, 1) > 0 ? num(o.shellScale, 1) : 1,
      plan: normalizePlan(o.plan),
      rooms: (Array.isArray(o.rooms) ? o.rooms : [])
        .filter((r) => isObj(r) && isId(r.id) && Number.isFinite(r.x) && Number.isFinite(r.z))
        .map((r) => ({ id: r.id, x: r.x, z: r.z, rot: wrapRot(r.rot) })),
      connections: (Array.isArray(o.connections) ? o.connections : [])
        .filter((c) => isObj(c) && isEndpoint(c.a) && isEndpoint(c.b))
        .map((c) => ({ a: c.a, b: c.b })),
    };
  }
  const out = { revision: rev(j.revision), floors };
  const roomOverrides = normalizeOverrides(j.roomOverrides, ROOM_OVERRIDE_KEYS, opts.rooms);
  if (Object.keys(roomOverrides).length) out.roomOverrides = roomOverrides;
  const shellOverrides = normalizeOverrides(j.shellOverrides, SHELL_OVERRIDE_KEYS, Object.keys(floors));
  if (Object.keys(shellOverrides).length) out.shellOverrides = shellOverrides;
  return out;
}

// ------------------------------------------------------------- chỉnh sửa phòng / sảnh tầng
// layout.roomOverrides: { [mã phòng]: { doors?, frames?, walls?, points?, texts? } },
// layout.shellOverrides: { [mã tầng]: { frames?, points?, texts? } }.
// doors / frames / walls: có khoá nào thì danh sách đó THAY HẲN danh sách trong file phòng (lib/rooms/loader.js
// applyOverride). points / texts (nội dung): GỘP theo mã điểm / khoá chữ lên nội dung của file (lib/rooms/text.js
// applyContent); máy chủ không đọc file phòng nên mã điểm / khoá chữ lạ bị bỏ lúc áp (loader) và lúc admin lưu phòng
// (lib/admin/roomEdit.js). Ở đây chỉ kiểm tra dạng dữ liệu; luật hình học (cửa ≥ 1,8 × 2,6 m, khung không đè cửa…) do
// lib/rooms/contract.js kiểm.
export const OVERRIDE_LIMITS = { doors: 12, frames: 80 };
export const ROOM_OVERRIDE_KEYS = ['doors', 'frames', 'walls', 'points', 'texts'];
export const SHELL_OVERRIDE_KEYS = ['frames', 'points', 'texts'];
export const WALL_IDS = ['N', 'E', 'S', 'W'];
export const WALL_KINDS = ['solid', 'glass'];
export const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
const fin = (v) => typeof v === 'number' && Number.isFinite(v);
const pos = (v) => fin(v) && v > 0;
const r3 = (v) => Math.round(v * 1000) / 1000 + 0;

// Cửa / khung hợp lệ -> bản sạch (chỉ các trường đã biết), không hợp lệ -> null.
// Giới hạn số cho chỉnh sửa (m, độ): toạ độ / độ lệch |v| ≤ 1000, kích thước 0 < v ≤ 100, góc xoay |rot| ≤ 360.
export const OVERRIDE_RANGE = { coord: 1000, size: 100, rot: 360 };
const coord = (v) => fin(v) && Math.abs(v) <= OVERRIDE_RANGE.coord;
const size = (v) => fin(v) && v > 0 && v <= OVERRIDE_RANGE.size;
const angle = (v) => fin(v) && Math.abs(v) <= OVERRIDE_RANGE.rot;
const opt = (v, ok) => v === undefined || ok(v);

// Mọi trường mà lib/rooms/contract.js đọc của cửa: id, wall, offset, width, height.
function normDoor(d) {
  if (!isObj(d) || !isId(d.id) || !WALL_IDS.includes(d.wall) || !size(d.width) || !size(d.height) || !opt(d.offset, coord)) return null;
  return { id: d.id, wall: d.wall, offset: r3(d.offset ?? 0), width: r3(d.width), height: r3(d.height) };
}

// Mọi trường mà contract đọc của khung: id, kind, wall, offset, x, z, rot, y, w, h, standX, standZ. Khung đặt bằng x, z
// vẫn giữ wall / offset nếu có (màn LED hội trường: phòng cần wall để kiểm tra, x / z để đặt).
function normFrame(f) {
  if (!isObj(f) || !isId(f.id) || !size(f.w) || !size(f.h)) return null;
  if (f.kind !== undefined && f.kind !== 'wall' && f.kind !== 'standee') return null;
  const hasX = f.x !== undefined;
  const hasZ = f.z !== undefined;
  const explicit = hasX && hasZ;
  if ((hasX || hasZ) && !(explicit && coord(f.x) && coord(f.z))) return null;
  if (f.wall !== undefined && !WALL_IDS.includes(f.wall)) return null;
  if (!opt(f.offset, coord) || !opt(f.y, coord) || !opt(f.rot, angle)) return null;
  if (!explicit && (f.kind === 'standee' || f.wall === undefined || f.y === undefined)) return null;
  const hasSX = f.standX !== undefined;
  if (hasSX !== (f.standZ !== undefined) || (hasSX && !(coord(f.standX) && coord(f.standZ)))) return null;
  const out = { id: f.id };
  if (f.kind !== undefined) out.kind = f.kind;
  if (f.wall !== undefined) {
    out.wall = f.wall;
    if (!explicit || f.offset !== undefined) out.offset = r3(f.offset ?? 0);
  }
  if (explicit) {
    out.x = r3(f.x);
    out.z = r3(f.z);
  }
  if (f.rot !== undefined) out.rot = r3(f.rot);
  if (f.y !== undefined) out.y = r3(f.y);
  out.w = r3(f.w);
  out.h = r3(f.h);
  if (hasSX) {
    out.standX = r3(f.standX);
    out.standZ = r3(f.standZ);
  }
  return out;
}

function normWall(w) {
  if (!isObj(w) || !WALL_KINDS.includes(w.kind)) return null;
  if (w.color !== undefined && !(typeof w.color === 'string' && HEX_COLOR_RE.test(w.color))) return null;
  return w.color === undefined ? { kind: w.kind } : { kind: w.kind, color: w.color.toUpperCase() };
}

// Danh sách -> { list, bad }: bỏ mục xấu, trùng id, quá giới hạn; bad = mô tả lỗi đầu tiên (cho findInvalidOverrides).
function normList(raw, norm, limit, label) {
  if (!Array.isArray(raw)) return { list: [], bad: `${label} phải là danh sách` };
  const list = [];
  const seen = new Set();
  let bad = raw.length > limit ? `Quá ${limit} ${label.toLowerCase()}` : null;
  raw.forEach((item, i) => {
    const v = norm(item);
    if (!v) bad ??= `${label} thứ ${i + 1} không hợp lệ`;
    else if (seen.has(v.id)) bad ??= `${label} ${v.id} bị trùng id`;
    else if (list.length < limit) {
      seen.add(v.id);
      list.push(v);
    }
  });
  return { list, bad };
}

// ------------------------------------------------------------- nội dung: chữ điểm thông tin, chữ vẽ trong phòng

const lines = (v) => v.replace(/\r\n?/g, '\n');
// Chuỗi -> { v, bad }: cắt khoảng trắng hai đầu, cắt ở n ký tự (bad khi vượt).
function cleanStr(v, n, label) {
  if (typeof v !== 'string') return { v: null, bad: `${label} phải là chữ` };
  const t = lines(v).trim();
  return { v: truncate(t, n), bad: t.length > n ? `${label} quá ${n} ký tự` : null };
}

const POINT_FIELDS = ['title', 'tag', 'desc', 'specs', 'hidden'];
const POINT_TEXT = { title: ['Tiêu đề', CONTENT_LIMITS.title], tag: ['Nhãn', CONTENT_LIMITS.tag], desc: ['Mô tả', CONTENT_LIMITS.desc] };

// Chỉnh sửa chữ của một điểm -> { value, bad } (value null: không còn gì để sửa).
function normPoint(p) {
  if (!isObj(p)) return { value: null, bad: 'phải là đối tượng' };
  const out = {};
  let bad = null;
  for (const k of Object.keys(p)) if (!POINT_FIELDS.includes(k)) bad ??= `không sửa được mục "${k}"`;
  for (const [k, [label, n]] of Object.entries(POINT_TEXT)) {
    if (p[k] === undefined) continue;
    const r = cleanStr(p[k], n, label);
    bad ??= r.bad;
    if (r.v === null) continue;
    if (k === 'title' && !r.v) bad ??= 'Tiêu đề không được để trống';
    else out[k] = r.v;
  }
  if (p.specs !== undefined) {
    if (!Array.isArray(p.specs)) bad ??= 'Thông số phải là danh sách';
    else {
      if (p.specs.length > CONTENT_LIMITS.specs) bad ??= `Quá ${CONTENT_LIMITS.specs} dòng thông số`;
      const specs = [];
      for (const s of p.specs) {
        if (!isObj(s)) { bad ??= 'Dòng thông số không hợp lệ'; continue; }
        const val = typeof s.value === 'number' && Number.isFinite(s.value) ? String(s.value) : s.value;
        const l = cleanStr(s.label ?? '', CONTENT_LIMITS.spec, 'Tên thông số');
        const v = cleanStr(val ?? '', CONTENT_LIMITS.spec, 'Giá trị thông số');
        bad ??= l.bad ?? v.bad;
        if (l.v === null || v.v === null || (!l.v && !v.v)) continue;
        if (specs.length < CONTENT_LIMITS.specs) specs.push({ label: l.v, value: v.v });
      }
      out.specs = specs;
    }
  }
  if (p.hidden !== undefined && typeof p.hidden !== 'boolean') bad ??= 'hidden phải là true / false';
  if (p.hidden === true) out.hidden = true;
  return { value: Object.keys(out).length ? out : null, bad };
}

function normPoints(raw) {
  if (!isObj(raw)) return { value: {}, bad: 'points phải là đối tượng { mã điểm: … }' };
  const value = {};
  let bad = null;
  const ids = Object.keys(raw);
  if (ids.length > CONTENT_LIMITS.points) bad = `Quá ${CONTENT_LIMITS.points} điểm`;
  for (const id of ids.slice(0, CONTENT_LIMITS.points)) {
    if (!safeKey(id) || !ID_RE.test(id)) { bad ??= `Mã điểm ${id} không hợp lệ`; continue; }
    const r = normPoint(raw[id]);
    if (r.bad) bad ??= `Điểm ${id}: ${r.bad}`;
    if (r.value) value[id] = r.value;
  }
  return { value, bad };
}

function normTexts(raw) {
  if (!isObj(raw)) return { value: {}, bad: 'texts phải là đối tượng { khoá: chữ }' };
  const value = {};
  let bad = null;
  const keys = Object.keys(raw);
  if (keys.length > CONTENT_LIMITS.texts) bad = `Quá ${CONTENT_LIMITS.texts} chữ`;
  for (const k of keys.slice(0, CONTENT_LIMITS.texts)) {
    if (!safeKey(k) || !TEXT_KEY_RE.test(k)) { bad ??= `Khoá chữ ${k} không hợp lệ`; continue; }
    const r = cleanStr(raw[k], CONTENT_LIMITS.text, `Chữ ${k}`);
    bad ??= r.bad;
    if (r.v !== null) value[k] = r.v;
  }
  return { value, bad };
}

// Một mục chỉnh sửa -> { value, bad }. keys: các khoá được phép (sảnh tầng chỉ có frames).
function normOverride(o, keys) {
  if (!isObj(o)) return { value: {}, bad: 'Chỉnh sửa phải là đối tượng' };
  const value = {};
  let bad = null;
  for (const k of Object.keys(o)) if (!keys.includes(k)) bad ??= `Không sửa được mục "${k}"`;
  if (keys.includes('doors') && o.doors !== undefined) {
    const r = normList(o.doors, normDoor, OVERRIDE_LIMITS.doors, 'Cửa');
    value.doors = r.list;
    bad ??= r.bad;
  }
  if (keys.includes('frames') && o.frames !== undefined) {
    const r = normList(o.frames, normFrame, OVERRIDE_LIMITS.frames, 'Khung');
    value.frames = r.list;
    bad ??= r.bad;
  }
  if (keys.includes('walls') && o.walls !== undefined) {
    const walls = {};
    if (!isObj(o.walls)) bad ??= 'walls phải là đối tượng { N, E, S, W }';
    for (const [w, v] of Object.entries(isObj(o.walls) ? o.walls : {})) {
      const nv = WALL_IDS.includes(w) ? normWall(v) : null;
      if (nv) walls[w] = nv;
      else bad ??= `Tường ${w} không hợp lệ`;
    }
    if (Object.keys(walls).length) value.walls = walls;
  }
  for (const [k, norm] of [['points', normPoints], ['texts', normTexts]]) {
    if (!keys.includes(k) || o[k] === undefined) continue;
    const r = norm(o[k]);
    bad ??= r.bad;
    if (Object.keys(r.value).length) value[k] = r.value;
  }
  return { value, bad };
}

// Chuẩn hoá chỉnh sửa của MỘT mảnh đúng như máy chủ sẽ lưu (trang quản trị kiểm tra trên bản này).
export function normalizePieceOverride(o, { shell = false } = {}) {
  return normOverride(o, shell ? SHELL_OVERRIDE_KEYS : ROOM_OVERRIDE_KEYS).value;
}

// known: danh sách mã được giữ (mã lạ bỏ âm thầm); không truyền = giữ mọi mã hợp lệ.
function normalizeOverrides(raw, keys, known) {
  const out = {};
  for (const [id, o] of Object.entries(isObj(raw) ? raw : {})) {
    if (!safeKey(id) || !ID_RE.test(id) || (known && !known.includes(id))) continue;
    const { value } = normOverride(o, keys);
    if (Object.keys(value).length) out[id] = value;
  }
  return out;
}

// Kiểm tra chỉnh sửa phòng / sảnh tầng ở dữ liệu thô (trước khi normalize âm thầm bỏ). Lỗi -> thông báo, ổn -> null.
export function findInvalidOverrides(layout) {
  const groups = [
    [layout?.roomOverrides, ROOM_OVERRIDE_KEYS, 'phòng'],
    [layout?.shellOverrides, SHELL_OVERRIDE_KEYS, 'sảnh tầng'],
  ];
  for (const [raw, keys, label] of groups) {
    if (raw === undefined) continue;
    if (!isObj(raw)) return `Chỉnh sửa ${label} không hợp lệ`;
    for (const [id, o] of Object.entries(raw)) {
      if (!ID_RE.test(id)) return `Mã ${label} không hợp lệ`;
      const { bad } = normOverride(o, keys);
      if (bad) return `Chỉnh sửa ${label} ${id}: ${bad}`;
    }
  }
  return null;
}

export function normalizeExhibits(json) {
  const j = isObj(json) ? json : {};
  const frames = {};
  for (const [piece, fr] of Object.entries(isObj(j.frames) ? j.frames : {})) {
    if (!safeKey(piece)) continue;
    if (!isObj(fr)) continue;
    const out = {};
    for (const [fid, v] of Object.entries(fr)) {
      if (!safeKey(fid)) continue;
      if (!isObj(v) || typeof v.imageId !== 'string' || !v.imageId) continue;
      out[fid] = { imageId: v.imageId, focusX: num(v.focusX, 0.5), focusY: num(v.focusY, 0.5) };
    }
    frames[piece] = out;
  }
  return { revision: rev(j.revision), frames };
}

export function normalizeImages(json) {
  const j = isObj(json) ? json : {};
  const items = {};
  for (const [id, v] of Object.entries(isObj(j.items) ? j.items : {})) {
    if (!safeKey(id)) continue;
    if (!isObj(v)) continue;
    items[id] = {
      title: str(v.title),
      caption: truncate(str(v.caption), TEXT_LIMITS.caption),
      credit: str(v.credit),
      achievement: truncate(str(v.achievement), TEXT_LIMITS.achievement),
      w: num(v.w, 0),
      h: num(v.h, 0),
      createdAt: str(v.createdAt),
    };
  }
  return { revision: rev(j.revision), items };
}
