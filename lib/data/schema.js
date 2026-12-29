// Dạng dữ liệu dùng chung cho site / layout / exhibits / images.
import { CONTENT_LIMITS, TEXT_KEY_RE } from '../rooms/text.js';

export const TEXT_LIMITS = {
  tag: 60,
  caption: 300,
  description: 3000,
  achievement: 2000,
  author: 150,
  year: 60,
  credit: 200,
  link: 500,
};

// Chỉ chấp nhận đường dẫn http:// hoặc https:// hợp lệ để tránh URL nguy hiểm (javascript:, data:...).
export function safeExternalUrl(raw) {
  if (typeof raw !== 'string') return '';
  const t = raw.trim();
  if (!t || t.length > TEXT_LIMITS.link || /[\s<>"]/.test(t)) return '';
  try {
    const u = new URL(t);
    return u.protocol === 'http:' || u.protocol === 'https:' ? t : '';
  } catch {
    return '';
  }
}

const ASSET_PREFIXES = ['/panos/', '/uploads/', '/models/'];

// Chỉ chấp nhận đường dẫn tài nguyên nội bộ an toàn (/panos/, /uploads/, /models/).
export function safeAssetPath(raw) {
  if (typeof raw !== 'string') return '';
  const t = raw.trim();
  if (!t || t.length > 300 || /[\s\\<>"]/.test(t) || t.includes('..')) return '';
  return ASSET_PREFIXES.some((p) => t.startsWith(p) && t.length > p.length) ? t : '';
}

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
// Thư mục ảnh trong Kho ảnh = mã khu vực treo: mã phòng (vd `coffee1`) hoặc `shell-<tầng>`; rỗng = chưa phân loại.
export const IMAGE_FOLDER_MAX = 40;
export function safeImageFolder(raw) {
  if (typeof raw !== 'string') return '';
  const t = raw.trim();
  if (!t || t.length > IMAGE_FOLDER_MAX || !ID_RE.test(t)) return '';
  if (t === '__proto__' || t === 'constructor' || t === 'prototype') return '';
  return t;
}
export const CONNECTION_RE = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;
const isId = (v) => typeof v === 'string' && ID_RE.test(v);
const isEndpoint = (v) => typeof v === 'string' && CONNECTION_RE.test(v);
const isFloorId = (v) => (typeof v === 'string' || typeof v === 'number') && ID_RE.test(String(v));

export const REMOVED_ROOM_IDS = new Set(['sanh3']);

// Kiểm tra dữ liệu thô admin gửi lên, trước khi normalize âm thầm bỏ mục xấu. Trả về thông báo lỗi hoặc null.
export function findInvalidId(site, layout) {
  if (isObj(site) && site.startFloor !== undefined && !isId(site.startFloor)) return 'Mã tầng không hợp lệ';
  for (const f of isObj(site) && Array.isArray(site.floors) ? site.floors : []) {
    if (!isObj(f) || !isFloorId(f.id)) return 'Mã tầng không hợp lệ';
    if (f.shell !== undefined && !isId(f.shell)) return 'Mã khung tầng không hợp lệ';
  }
  if (isObj(site) && site.tour360 !== undefined) {
    const t = site.tour360;
    if (!isObj(t)) return 'Dữ liệu Tour 360° không hợp lệ';
    if (t.startNodeId !== undefined && t.startNodeId !== '' && !isId(t.startNodeId)) return 'Mã trạm mở đầu Tour 360° không hợp lệ';
    if (t.floorplan !== undefined) {
      if (!isObj(t.floorplan)) return 'Sơ đồ Tour 360° không hợp lệ';
      if (t.floorplan.image && !safeAssetPath(t.floorplan.image)) return 'Đường dẫn ảnh sơ đồ Tour 360° không hợp lệ';
    }
    if (t.nodes !== undefined) {
      if (!Array.isArray(t.nodes)) return 'Danh sách trạm Tour 360° không hợp lệ';
      for (const n of t.nodes) {
        if (!isObj(n) || !isId(n.id)) return 'Mã trạm Tour 360° không hợp lệ';
        if (n.roomId !== undefined && n.roomId !== '' && !isId(n.roomId)) return 'Mã phòng Tour 360° không hợp lệ';
        if (n.folder && !safeAssetPath(n.folder)) return 'Đường dẫn thư mục Tour 360° không hợp lệ';
        if (n.panoUrl && !safeAssetPath(n.panoUrl)) return 'Đường dẫn ảnh Panorama 360° không hợp lệ';
        if (n.thumbUrl && !safeAssetPath(n.thumbUrl)) return 'Đường dẫn ảnh đại diện Tour 360° không hợp lệ';
        for (const h of Array.isArray(n.hotspots) ? n.hotspots : []) {
          if (!isObj(h) || !isId(h.targetId)) return 'Mã trạm đích hotspot không hợp lệ';
        }
      }
    }
  }
  if (isObj(site) && site.settings !== undefined) {
    const err = findInvalidSettings(site.settings);
    if (err) return err;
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

const CARDINAL = ['top', 'bottom', 'left', 'right'];
const pct = (v) => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100;
const pitchVal = (v) => typeof v === 'number' && Number.isFinite(v) && v >= -85 && v <= 85;

function normalizeTour360(t) {
  const fp = isObj(t.floorplan) ? t.floorplan : {};
  const fpLabels = (Array.isArray(fp.labels) ? fp.labels : [])
    .filter((l) => isObj(l) && typeof l.text === 'string' && lines(l.text).trim() && pct(l.x) && pct(l.y))
    .slice(0, 40)
    .map((l) => ({ text: truncate(lines(l.text).trim(), 60), x: r3(l.x), y: r3(l.y) }));
  const floorplan = {
    image: safeAssetPath(fp.image),
    aspect: fin(fp.aspect) && fp.aspect >= 0.1 && fp.aspect <= 10 ? fp.aspect : 1,
    labels: fpLabels,
  };
  const nodes = [];
  const seen = new Set();
  for (const n of Array.isArray(t.nodes) ? t.nodes : []) {
    if (nodes.length >= 100) break;
    if (!isObj(n) || !isId(n.id) || seen.has(n.id)) continue;
    if (REMOVED_ROOM_IDS.has(n.id) || (n.roomId && REMOVED_ROOM_IDS.has(n.roomId))) continue;
    seen.add(n.id);
    const hotspots = (Array.isArray(n.hotspots) ? n.hotspots : [])
      .filter((h) => isObj(h) && isId(h.targetId) && !REMOVED_ROOM_IDS.has(h.targetId))
      .slice(0, 24)
      .map((h) => ({
        targetId: h.targetId,
        label: truncate(lines(str(h.label)).trim(), 80),
        yaw: h.yaw === null || h.yaw === undefined ? null : (angle(h.yaw) ? r3(h.yaw) : null),
        pitch: h.pitch === null || h.pitch === undefined ? null : (pitchVal(h.pitch) ? r3(h.pitch) : null),
      }));
    nodes.push({
      id: n.id,
      name: truncate(lines(str(n.name)).trim(), 120),
      category: truncate(lines(str(n.category)).trim(), 80),
      description: truncate(lines(str(n.description)).trim(), 1000),
      roomId: isId(n.roomId) && !REMOVED_ROOM_IDS.has(n.roomId) ? n.roomId : '',
      label3D: CARDINAL.includes(n.label3D) ? n.label3D : 'bottom',
      folder: n.folder ? safeAssetPath(n.folder) : '',
      panoUrl: n.panoUrl ? safeAssetPath(n.panoUrl) : '',
      thumbUrl: n.thumbUrl ? safeAssetPath(n.thumbUrl) : '',
      mapPos: isObj(n.mapPos) && pct(n.mapPos.x) && pct(n.mapPos.y) ? { x: r3(n.mapPos.x), y: r3(n.mapPos.y) } : { x: 50, y: 50 },
      mapLabel: CARDINAL.includes(n.mapLabel) ? n.mapLabel : 'bottom',
      heading: n.heading === null || n.heading === undefined ? null : (angle(n.heading) ? r3(n.heading) : null),
      initialYaw: angle(n.initialYaw) ? r3(n.initialYaw) : 0,
      initialPitch: pitchVal(n.initialPitch) ? r3(n.initialPitch) : 0,
      hotspots,
    });
  }
  let startNodeId = isId(t.startNodeId) ? t.startNodeId : '';
  if (REMOVED_ROOM_IDS.has(startNodeId)) {
    startNodeId = nodes[0]?.id ?? '';
  }
  return {
    startNodeId,
    floorplan,
    nodes,
  };
}

const ENV_PRESET_DEFAULTS = {
  daylight: { exposure: 1.0, sunIntensity: 2.9, hemiIntensity: 0.5, sunColor: '#FFF8EC', skyTopColor: '#5CC2EC', skyBottomColor: '#EAF8FF', fogColor: '#D6F0FB' },
  exhibition: { exposure: 1.05, sunIntensity: 1.9, hemiIntensity: 0.85, sunColor: '#FFFDF7', skyTopColor: '#94A3B8', skyBottomColor: '#F1F5F9', fogColor: '#E2E8F0' },
  sunset: { exposure: 0.95, sunIntensity: 2.4, hemiIntensity: 0.55, sunColor: '#FFD2A6', skyTopColor: '#3B4D7A', skyBottomColor: '#FDE6C4', fogColor: '#F3C6A5' },
  'night-gallery': { exposure: 0.88, sunIntensity: 1.15, hemiIntensity: 0.72, sunColor: '#DBEAFE', skyTopColor: '#0B1528', skyBottomColor: '#334155', fogColor: '#1E293B' },
};
const ENV_PRESET_IDS = Object.keys(ENV_PRESET_DEFAULTS);
const ENV_COLOR_KEYS = ['sunColor', 'skyTopColor', 'skyBottomColor', 'fogColor'];
const clampRange = (v, min, max) => Math.min(max, Math.max(min, v));

function findInvalidSettings(s) {
  if (!isObj(s)) return 'Cài đặt giao diện & 3D không hợp lệ';
  if (s.branding !== undefined) {
    if (!isObj(s.branding)) return 'Cài đặt thương hiệu không hợp lệ';
    if (s.branding.logoUrl !== undefined && s.branding.logoUrl !== '' && !safeAssetPath(s.branding.logoUrl)) {
      return 'Đường dẫn logo không hợp lệ';
    }
  }
  if (s.environment !== undefined) {
    if (!isObj(s.environment)) return 'Cài đặt môi trường 3D không hợp lệ';
    if (s.environment.preset !== undefined && !ENV_PRESET_IDS.includes(s.environment.preset)) {
      return 'Mẫu ánh sáng 3D không hợp lệ';
    }
    for (const k of ENV_COLOR_KEYS) {
      const val = s.environment[k];
      if (val !== undefined && val !== '' && (typeof val !== 'string' || !HEX_COLOR_RE.test(val))) {
        return 'Mã màu hex môi trường 3D không hợp lệ';
      }
    }
  }
  if (s.spawn !== undefined) {
    if (!isObj(s.spawn)) return 'Cài đặt xuất phát không hợp lệ';
    if (s.spawn.floorId !== undefined && s.spawn.floorId !== '' && !isFloorId(s.spawn.floorId)) {
      return 'Mã tầng xuất phát không hợp lệ';
    }
    if (s.spawn.roomId !== undefined && s.spawn.roomId !== '' && !isId(s.spawn.roomId)) {
      return 'Mã phòng xuất phát không hợp lệ';
    }
    if (s.spawn.defaultViewMode !== undefined && s.spawn.defaultViewMode !== 'third' && s.spawn.defaultViewMode !== 'first') {
      return 'Góc nhìn mặc định không hợp lệ';
    }
  }
  if (s.audio !== undefined) {
    if (!isObj(s.audio)) return 'Cài đặt âm thanh không hợp lệ';
    if (s.audio.bgmUrl !== undefined && s.audio.bgmUrl !== '' && !safeAssetPath(s.audio.bgmUrl)) {
      return 'Đường dẫn nhạc nền không hợp lệ';
    }
  }
  if (s.graphics !== undefined && !isObj(s.graphics)) return 'Cài đặt đồ hoạ không hợp lệ';
  if (s.characters !== undefined) {
    if (!Array.isArray(s.characters)) return 'Danh sách nhân vật không hợp lệ';
    const seen = new Set();
    for (const c of s.characters) {
      if (!isObj(c) || !isId(c.id)) return 'Mã nhân vật không hợp lệ';
      if (seen.has(c.id)) return `Mã nhân vật "${c.id}" bị trùng`;
      seen.add(c.id);
      if (typeof c.name !== 'string' || !lines(c.name).trim()) return 'Tên nhân vật không được để trống';
      if (!safeAssetPath(c.url)) return 'Đường dẫn mô hình nhân vật không hợp lệ';
    }
  }
  if (s.waypoints !== undefined) {
    if (!Array.isArray(s.waypoints)) return 'Danh sách điểm dừng hành trình không hợp lệ';
    const seen = new Set();
    for (const w of s.waypoints) {
      if (!isObj(w) || !isId(w.id)) return 'Mã điểm dừng hành trình không hợp lệ';
      if (seen.has(w.id)) return `Mã điểm dừng "${w.id}" bị trùng`;
      seen.add(w.id);
      if (typeof w.label !== 'string' || !lines(w.label).trim()) return 'Tên điểm dừng hành trình không được để trống';
      if (!isFloorId(w.floorId)) return 'Mã tầng của điểm dừng không hợp lệ';
      if (w.roomId !== undefined && w.roomId !== '' && !isId(w.roomId)) return 'Mã phòng của điểm dừng không hợp lệ';
    }
  }
  return null;
}

function normalizeSettings(s) {
  const out = {};

  if (isObj(s.branding)) {
    const b = s.branding;
    const title = truncate(lines(str(b.title)).trim(), 120);
    const logoUrl = b.logoUrl ? safeAssetPath(b.logoUrl) : '';
    const welcomeTitle = truncate(lines(str(b.welcomeTitle)).trim(), 120);
    const welcomeDesc = truncate(lines(str(b.welcomeDesc)).trim(), 500);
    const showControlsHint = typeof b.showControlsHint === 'boolean' ? b.showControlsHint : true;
    if (title || logoUrl || welcomeTitle || welcomeDesc || b.showControlsHint === false) {
      out.branding = { title, logoUrl, welcomeTitle, welcomeDesc, showControlsHint };
    }
  }

  if (isObj(s.environment)) {
    const e = s.environment;
    const hasEnv = ENV_PRESET_IDS.includes(e.preset)
      || fin(e.exposure)
      || fin(e.sunIntensity)
      || fin(e.hemiIntensity)
      || ENV_COLOR_KEYS.some((k) => typeof e[k] === 'string' && HEX_COLOR_RE.test(e[k]));
    if (hasEnv) {
      const preset = ENV_PRESET_IDS.includes(e.preset) ? e.preset : 'daylight';
      const base = ENV_PRESET_DEFAULTS[preset];
      out.environment = {
        preset,
        exposure: fin(e.exposure) ? r3(clampRange(e.exposure, 0.4, 2.0)) : base.exposure,
        sunIntensity: fin(e.sunIntensity) ? r3(clampRange(e.sunIntensity, 0, 5)) : base.sunIntensity,
        hemiIntensity: fin(e.hemiIntensity) ? r3(clampRange(e.hemiIntensity, 0, 3)) : base.hemiIntensity,
        sunColor: typeof e.sunColor === 'string' && HEX_COLOR_RE.test(e.sunColor) ? e.sunColor.toUpperCase() : base.sunColor,
        skyTopColor: typeof e.skyTopColor === 'string' && HEX_COLOR_RE.test(e.skyTopColor) ? e.skyTopColor.toUpperCase() : base.skyTopColor,
        skyBottomColor: typeof e.skyBottomColor === 'string' && HEX_COLOR_RE.test(e.skyBottomColor) ? e.skyBottomColor.toUpperCase() : base.skyBottomColor,
        fogColor: typeof e.fogColor === 'string' && HEX_COLOR_RE.test(e.fogColor) ? e.fogColor.toUpperCase() : base.fogColor,
      };
    }
  }

  if (isObj(s.spawn)) {
    const sp = s.spawn;
    const floorId = isFloorId(sp.floorId) ? String(sp.floorId) : '';
    let roomId = isId(sp.roomId) ? sp.roomId : '';
    if (REMOVED_ROOM_IDS.has(roomId)) roomId = '';
    const hasYaw = angle(sp.yawDeg);
    const yawDeg = hasYaw ? r3(sp.yawDeg) : 0;
    const hasView = sp.defaultViewMode === 'third' || sp.defaultViewMode === 'first';
    const defaultViewMode = sp.defaultViewMode === 'first' ? 'first' : 'third';
    if (floorId || roomId || hasYaw || hasView) {
      out.spawn = { floorId, roomId, yawDeg, defaultViewMode };
    }
  }

  if (isObj(s.audio)) {
    const a = s.audio;
    const bgmUrl = a.bgmUrl ? safeAssetPath(a.bgmUrl) : '';
    const hasVol = fin(a.volume);
    const volume = hasVol ? r3(clampRange(a.volume, 0, 1)) : 0.5;
    const hasAuto = typeof a.autoplay === 'boolean';
    const autoplay = hasAuto ? a.autoplay : false;
    if (bgmUrl || hasVol || hasAuto) {
      out.audio = { bgmUrl, volume, autoplay };
    }
  }

  if (isObj(s.graphics)) {
    const g = s.graphics;
    const hasDpr = fin(g.maxDprMobile);
    const maxDprMobile = hasDpr ? r3(clampRange(g.maxDprMobile, 1, 2)) : 2;
    const hasShadows = typeof g.shadowsEnabled === 'boolean';
    const shadowsEnabled = hasShadows ? g.shadowsEnabled : true;
    if (hasDpr || hasShadows) {
      out.graphics = { maxDprMobile, shadowsEnabled };
    }
  }

  if (Array.isArray(s.characters)) {
    const chars = [];
    const seen = new Set();
    for (const c of s.characters) {
      if (chars.length >= 12) break;
      if (!isObj(c) || !isId(c.id) || seen.has(c.id)) continue;
      const name = truncate(lines(str(c.name)).trim(), 80);
      const url = safeAssetPath(c.url);
      if (!name || !url) continue;
      seen.add(c.id);
      chars.push({
        id: c.id,
        name,
        description: truncate(lines(str(c.description)).trim(), 300),
        url,
        height: fin(c.height) ? r3(clampRange(c.height, 0.5, 3.0)) : 1.8,
        rotationDeg: angle(c.rotationDeg) ? r3(c.rotationDeg) : 0,
      });
    }
    if (chars.length > 0) out.characters = chars;
  }

  if (Array.isArray(s.waypoints)) {
    const wps = [];
    const seen = new Set();
    for (const w of s.waypoints) {
      if (wps.length >= 30) break;
      if (!isObj(w) || !isId(w.id) || seen.has(w.id)) continue;
      if (w.roomId && REMOVED_ROOM_IDS.has(w.roomId)) continue;
      const label = truncate(lines(str(w.label)).trim(), 120);
      const floorId = isFloorId(w.floorId) ? String(w.floorId) : '';
      if (!label || !floorId) continue;
      seen.add(w.id);
      wps.push({
        id: w.id,
        label,
        floorId,
        roomId: isId(w.roomId) && !REMOVED_ROOM_IDS.has(w.roomId) ? w.roomId : '',
        x: coord(w.x) ? r3(w.x) : 0,
        z: coord(w.z) ? r3(w.z) : 0,
        yawDeg: angle(w.yawDeg) ? r3(w.yawDeg) : 0,
        dwellSec: fin(w.dwellSec) ? r3(clampRange(w.dwellSec, 2, 30)) : 6,
        note: truncate(lines(str(w.note)).trim(), 300),
      });
    }
    if (wps.length > 0) out.waypoints = wps;
  }

  return out;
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
  const out = { revision: rev(j.revision), startFloor: isId(j.startFloor) ? j.startFloor : '1', floors };
  if (isObj(j.tour360)) out.tour360 = normalizeTour360(j.tour360);
  if (isObj(j.settings)) {
    const settings = normalizeSettings(j.settings);
    if (Object.keys(settings).length > 0) out.settings = settings;
  }
  return out;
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
        .filter((r) => isObj(r) && isId(r.id) && !REMOVED_ROOM_IDS.has(r.id) && Number.isFinite(r.x) && Number.isFinite(r.z))
        .map((r) => ({ id: r.id, x: r.x, z: r.z, rot: wrapRot(r.rot) })),
      connections: (Array.isArray(o.connections) ? o.connections : [])
        .filter((c) => isObj(c) && isEndpoint(c.a) && isEndpoint(c.b) && !REMOVED_ROOM_IDS.has(c.a.split('.')[0]) && !REMOVED_ROOM_IDS.has(c.b.split('.')[0]))
        .map((c) => ({ a: c.a, b: c.b })),
    };
  }
  const out = { revision: rev(j.revision), floors };
  const roomOverrides = normalizeOverrides(j.roomOverrides, ROOM_OVERRIDE_KEYS, opts.rooms);
  for (const id of REMOVED_ROOM_IDS) {
    delete roomOverrides[id];
  }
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
export const EXTRA_OVERRIDE_LIMITS = { customPoints: 40, props: 60, items: 120 };
export const ROOM_OVERRIDE_KEYS = ['doors', 'frames', 'walls', 'size', 'points', 'customPoints', 'texts', 'props', 'surfaces', 'items'];
export const SHELL_OVERRIDE_KEYS = ['frames', 'points', 'customPoints', 'texts', 'props', 'items'];
export const WALL_IDS = ['N', 'E', 'S', 'W'];
export const WALL_KINDS = ['solid', 'glass', 'open'];
export const ROOM_SIZE_RANGE = { min: 7, max: 40 };
export const PROP_KINDS = [
  'pedestal',
  'glass-case',
  'info-desk',
  'bench',
  'planter',
  'divider',
  'glb-model',
  'block-box',
  'block-wall',
  'block-cylinder',
  'block-sphere',
  'block-arch',
];
export const PROP_MATERIALS = ['wallPaint', 'wood', 'glass', 'metal'];
export const FLOOR_SURFACE_KINDS = ['floorTile', 'floorPolished', 'floorWood', 'floorCarpet'];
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

const ROOM_SIZE_FIELDS = ['w', 'd'];

function normRoomSize(s) {
  if (!isObj(s)) return { value: null, bad: 'size phải là đối tượng { w, d }' };
  let bad = null;
  for (const k of Object.keys(s)) {
    if (!ROOM_SIZE_FIELDS.includes(k)) bad ??= `không sửa được mục "${k}"`;
  }
  if (
    !fin(s.w) ||
    s.w < ROOM_SIZE_RANGE.min ||
    s.w > ROOM_SIZE_RANGE.max ||
    !fin(s.d) ||
    s.d < ROOM_SIZE_RANGE.min ||
    s.d > ROOM_SIZE_RANGE.max
  ) {
    return { value: null, bad: 'Kích thước phòng (w, d) không hợp lệ (cần từ 7 đến 40 m)' };
  }
  if (bad) return { value: null, bad };
  return { value: { w: r3(s.w), d: r3(s.d) }, bad };
}

function normProp(p) {
  if (!isObj(p) || !isId(p.id) || !PROP_KINDS.includes(p.kind) || !coord(p.x) || !coord(p.z)) return null;
  const out = { id: p.id, kind: p.kind, x: r3(p.x), z: r3(p.z) };
  if (p.y !== undefined) {
    if (!fin(p.y) || p.y < 0 || p.y > 6) return null;
    out.y = r3(p.y);
  }
  if (p.w !== undefined) {
    if (!fin(p.w) || p.w < 0.2 || p.w > 20) return null;
    out.w = r3(p.w);
  }
  if (p.d !== undefined) {
    if (!fin(p.d) || p.d < 0.2 || p.d > 20) return null;
    out.d = r3(p.d);
  }
  if (p.h !== undefined) {
    if (!fin(p.h) || p.h < 0.1 || p.h > 8) return null;
    out.h = r3(p.h);
  }
  if (p.rot !== undefined) {
    if (!angle(p.rot)) return null;
    out.rot = r3(p.rot);
  }
  if (p.scale !== undefined) {
    if (!fin(p.scale) || p.scale < 0.3 || p.scale > 4) return null;
    out.scale = r3(p.scale);
  }
  if (p.material !== undefined) {
    if (!PROP_MATERIALS.includes(p.material)) return null;
    out.material = p.material;
  }
  if (p.color !== undefined) {
    if (typeof p.color !== 'string' || !HEX_COLOR_RE.test(p.color)) return null;
    out.color = p.color.toUpperCase();
  }
  if (p.collidable !== undefined) {
    if (typeof p.collidable !== 'boolean') return null;
    out.collidable = p.collidable;
  }
  if (p.modelUrl !== undefined) {
    const mu = safeAssetPath(p.modelUrl);
    if (!mu) return null;
    out.modelUrl = mu;
  }
  if (p.label !== undefined) {
    if (typeof p.label !== 'string') return null;
    const lbl = lines(p.label).trim();
    if (lbl.length > 80) return null;
    if (lbl) out.label = lbl;
  }
  return out;
}

const SURFACE_FIELDS = ['floorKind', 'floorColor', 'ceilingColor'];
const SCENE_ITEM_FIELDS = ['dx', 'dy', 'dz', 'rot', 'hidden'];

function normSceneItem(raw) {
  if (!isObj(raw)) return { value: null, bad: 'phải là đối tượng' };
  const out = {};
  let bad = null;
  for (const k of Object.keys(raw)) {
    if (!SCENE_ITEM_FIELDS.includes(k)) bad ??= `không sửa được mục "${k}"`;
  }
  for (const k of ['dx', 'dy', 'dz']) {
    if (raw[k] === undefined) continue;
    if (!coord(raw[k])) bad ??= `Độ dịch ${k} không hợp lệ`;
    else {
      const v = r3(raw[k]);
      if (Math.abs(v) >= 1e-4) out[k] = v;
    }
  }
  if (raw.rot !== undefined) {
    if (!angle(raw.rot)) bad ??= 'Góc xoay rot không hợp lệ';
    else {
      const v = r3(raw.rot);
      if (Math.abs(v) >= 1e-4) out.rot = v;
    }
  }
  if (raw.hidden !== undefined) {
    if (typeof raw.hidden !== 'boolean') bad ??= 'hidden phải là true / false';
    else if (raw.hidden === true) out.hidden = true;
  }
  return { value: Object.keys(out).length ? out : null, bad };
}

function normSceneItems(raw) {
  if (!isObj(raw)) return { value: {}, bad: 'items phải là đối tượng { mã vật thể: … }' };
  const value = {};
  let bad = null;
  const ids = Object.keys(raw);
  if (ids.length > EXTRA_OVERRIDE_LIMITS.items) bad = `Quá ${EXTRA_OVERRIDE_LIMITS.items} vật thể 3D`;
  for (const id of ids.slice(0, EXTRA_OVERRIDE_LIMITS.items)) {
    if (!safeKey(id) || !ID_RE.test(id)) {
      bad ??= `Mã vật thể ${id} không hợp lệ`;
      continue;
    }
    const r = normSceneItem(raw[id]);
    if (r.bad) bad ??= `Vật thể ${id}: ${r.bad}`;
    if (r.value) value[id] = r.value;
  }
  return { value, bad };
}

function normSurfaces(s) {
  if (!isObj(s)) return { value: null, bad: 'surfaces phải là đối tượng' };
  const out = {};
  let bad = null;
  for (const k of Object.keys(s)) {
    if (!SURFACE_FIELDS.includes(k)) bad ??= `không sửa được mục "${k}"`;
  }
  if (s.floorKind !== undefined) {
    if (!FLOOR_SURFACE_KINDS.includes(s.floorKind)) bad ??= `Vật liệu sàn "${s.floorKind}" không hợp lệ`;
    else out.floorKind = s.floorKind;
  }
  if (s.floorColor !== undefined) {
    if (typeof s.floorColor !== 'string' || !HEX_COLOR_RE.test(s.floorColor)) bad ??= 'Màu sàn không hợp lệ';
    else out.floorColor = s.floorColor.toUpperCase();
  }
  if (s.ceilingColor !== undefined) {
    if (typeof s.ceilingColor !== 'string' || !HEX_COLOR_RE.test(s.ceilingColor)) bad ??= 'Màu trần không hợp lệ';
    else out.ceilingColor = s.ceilingColor.toUpperCase();
  }
  return { value: Object.keys(out).length ? out : null, bad };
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

const POINT_FIELDS = ['title', 'tag', 'desc', 'specs', 'hidden', 'x', 'y', 'z', 'standX', 'standZ'];
const CUSTOM_POINT_FIELDS = ['id', 'title', 'tag', 'desc', 'specs', 'hidden', 'x', 'y', 'z', 'standX', 'standZ'];
const POINT_TEXT = { title: ['Tiêu đề', CONTENT_LIMITS.title], tag: ['Nhãn', CONTENT_LIMITS.tag], desc: ['Mô tả', CONTENT_LIMITS.desc] };

function normSpecs(raw) {
  if (!Array.isArray(raw)) return { specs: null, bad: 'Thông số phải là danh sách' };
  let bad = raw.length > CONTENT_LIMITS.specs ? `Quá ${CONTENT_LIMITS.specs} dòng thông số` : null;
  const specs = [];
  for (const s of raw) {
    if (!isObj(s)) { bad ??= 'Dòng thông số không hợp lệ'; continue; }
    const val = typeof s.value === 'number' && Number.isFinite(s.value) ? String(s.value) : s.value;
    const l = cleanStr(s.label ?? '', CONTENT_LIMITS.spec, 'Tên thông số');
    const v = cleanStr(val ?? '', CONTENT_LIMITS.spec, 'Giá trị thông số');
    bad ??= l.bad ?? v.bad;
    if (l.v === null || v.v === null || (!l.v && !v.v)) continue;
    if (specs.length < CONTENT_LIMITS.specs) specs.push({ label: l.v, value: v.v });
  }
  return { specs, bad };
}

function normPointCoords(p, out, requireXZ = false) {
  let bad = null;
  if (requireXZ && (!coord(p.x) || !coord(p.z))) return 'Toạ độ điểm (x, z) không hợp lệ';
  for (const k of ['x', 'y', 'z']) {
    if (p[k] === undefined) continue;
    if (!coord(p[k])) bad ??= `Toạ độ ${k} không hợp lệ`;
    else out[k] = r3(p[k]);
  }
  const hasSX = p.standX !== undefined;
  const hasSZ = p.standZ !== undefined;
  if (hasSX || hasSZ) {
    if (hasSX !== hasSZ || !coord(p.standX) || !coord(p.standZ)) {
      bad ??= 'Toạ độ đứng standX / standZ không hợp lệ';
    } else {
      out.standX = r3(p.standX);
      out.standZ = r3(p.standZ);
    }
  }
  return bad;
}

// Chỉnh sửa chữ & vị trí của một điểm -> { value, bad } (value null: không còn gì để sửa).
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
    const sr = normSpecs(p.specs);
    bad ??= sr.bad;
    if (sr.specs) out.specs = sr.specs;
  }
  if (p.hidden !== undefined && typeof p.hidden !== 'boolean') bad ??= 'hidden phải là true / false';
  if (p.hidden === true) out.hidden = true;
  bad ??= normPointCoords(p, out, false);
  return { value: Object.keys(out).length ? out : null, bad };
}

function normCustomPoint(p) {
  if (!isObj(p) || !isId(p.id)) return { value: null, bad: 'Mã điểm không hợp lệ' };
  const out = { id: p.id };
  let bad = null;
  for (const k of Object.keys(p)) if (!CUSTOM_POINT_FIELDS.includes(k)) bad ??= `không sửa được mục "${k}"`;
  const tr = cleanStr(p.title, CONTENT_LIMITS.title, 'Tiêu đề');
  if (tr.v === null || !tr.v) return { value: null, bad: tr.bad ?? 'Tiêu đề không được để trống' };
  bad ??= tr.bad;
  out.title = tr.v;
  const dr = cleanStr(p.desc === undefined ? '' : p.desc, CONTENT_LIMITS.desc, 'Mô tả');
  if (dr.v === null) return { value: null, bad: dr.bad };
  bad ??= dr.bad;
  out.desc = dr.v;
  if (p.tag !== undefined) {
    const gr = cleanStr(p.tag, CONTENT_LIMITS.tag, 'Nhãn');
    bad ??= gr.bad;
    if (gr.v !== null) out.tag = gr.v;
  }
  if (p.specs !== undefined) {
    const sr = normSpecs(p.specs);
    bad ??= sr.bad;
    if (sr.specs) out.specs = sr.specs;
  }
  if (p.hidden !== undefined && typeof p.hidden !== 'boolean') bad ??= 'hidden phải là true / false';
  if (p.hidden === true) out.hidden = true;
  const coordErr = normPointCoords(p, out, true);
  if (coordErr) return { value: null, bad: coordErr };
  return { value: out, bad };
}

function normCustomPoints(raw) {
  const limit = EXTRA_OVERRIDE_LIMITS.customPoints;
  if (!Array.isArray(raw)) return { list: [], bad: 'customPoints phải là danh sách' };
  const list = [];
  const seen = new Set();
  let bad = raw.length > limit ? `Quá ${limit} điểm thêm` : null;
  raw.forEach((item, i) => {
    const r = normCustomPoint(item);
    if (!r.value) bad ??= `Điểm thêm thứ ${i + 1}: ${r.bad ?? 'không hợp lệ'}`;
    else if (seen.has(r.value.id)) bad ??= `Điểm thêm ${r.value.id} bị trùng id`;
    else {
      bad ??= r.bad;
      if (list.length < limit) {
        seen.add(r.value.id);
        list.push(r.value);
      }
    }
  });
  return { list, bad };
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
  if (keys.includes('size') && o.size !== undefined) {
    const r = normRoomSize(o.size);
    bad ??= r.bad;
    if (r.value) value.size = r.value;
  }
  for (const [k, norm] of [['points', normPoints], ['texts', normTexts]]) {
    if (!keys.includes(k) || o[k] === undefined) continue;
    const r = norm(o[k]);
    bad ??= r.bad;
    if (Object.keys(r.value).length) value[k] = r.value;
  }
  if (keys.includes('customPoints') && o.customPoints !== undefined) {
    const r = normCustomPoints(o.customPoints);
    bad ??= r.bad;
    if (r.list.length) value.customPoints = r.list;
  }
  if (keys.includes('props') && o.props !== undefined) {
    const r = normList(o.props, normProp, EXTRA_OVERRIDE_LIMITS.props, 'Đạo cụ 3D');
    bad ??= r.bad;
    if (r.list.length) value.props = r.list;
  }
  if (keys.includes('surfaces') && o.surfaces !== undefined) {
    const r = normSurfaces(o.surfaces);
    bad ??= r.bad;
    if (r.value) value.surfaces = r.value;
  }
  if (keys.includes('items') && o.items !== undefined) {
    const r = normSceneItems(o.items);
    bad ??= r.bad;
    if (Object.keys(r.value).length) value.items = r.value;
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
    if (!safeKey(id) || !ID_RE.test(id) || REMOVED_ROOM_IDS.has(id) || (known && !known.includes(id))) continue;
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
      tag: truncate(str(v.tag), TEXT_LIMITS.tag),
      caption: truncate(str(v.caption), TEXT_LIMITS.caption),
      description: truncate(str(v.description), TEXT_LIMITS.description),
      credit: truncate(str(v.credit), TEXT_LIMITS.credit),
      achievement: truncate(str(v.achievement), TEXT_LIMITS.achievement),
      author: truncate(str(v.author), TEXT_LIMITS.author),
      year: truncate(str(v.year), TEXT_LIMITS.year),
      link: safeExternalUrl(v.link),
      folder: safeImageFolder(v.folder),
      w: num(v.w, 0),
      h: num(v.h, 0),
      createdAt: str(v.createdAt),
    };
  }
  return { revision: rev(j.revision), items };
}
