// Dạng dữ liệu dùng chung cho site / layout / exhibits / images.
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

export function wrapRot(r) {
  const n = num(r, 0);
  return Math.round((((n % 360) + 360) % 360) * 100) / 100 % 360;
}

export function normalizeSite(json) {
  const j = isObj(json) ? json : {};
  const floors = (Array.isArray(j.floors) ? j.floors : [])
    .filter((f) => isObj(f) && (typeof f.id === 'string' || typeof f.id === 'number'))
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
  return { revision: rev(j.revision), startFloor: str(j.startFloor, '1') || '1', floors };
}

function normalizePlan(p) {
  const o = isObj(p) ? p : {};
  return {
    image: typeof o.image === 'string' && o.image ? o.image : null,
    pxPerMeter: num(o.pxPerMeter, 1),
    offsetX: num(o.offsetX, 0),
    offsetZ: num(o.offsetZ, 0),
    rotation: num(o.rotation, 0),
  };
}

export function normalizeLayout(json) {
  const j = isObj(json) ? json : {};
  const floors = {};
  for (const [key, f] of Object.entries(isObj(j.floors) ? j.floors : {})) {
    if (!safeKey(key)) continue;
    const o = isObj(f) ? f : {};
    floors[String(key)] = {
      shellScale: num(o.shellScale, 1) > 0 ? num(o.shellScale, 1) : 1,
      plan: normalizePlan(o.plan),
      rooms: (Array.isArray(o.rooms) ? o.rooms : [])
        .filter((r) => isObj(r) && typeof r.id === 'string' && r.id && Number.isFinite(r.x) && Number.isFinite(r.z))
        .map((r) => ({ id: r.id, x: r.x, z: r.z, rot: wrapRot(r.rot) })),
      connections: (Array.isArray(o.connections) ? o.connections : [])
        .filter((c) => isObj(c) && typeof c.a === 'string' && typeof c.b === 'string')
        .map((c) => ({ a: c.a, b: c.b })),
    };
  }
  return { revision: rev(j.revision), floors };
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
