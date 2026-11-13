// The `ctx` object handed to every room's build(THREE, ctx).
import { SURFACE_KINDS, createSurfaceMaterial } from './surfaces.js';
import { fitText } from './text.js';

export const PALETTE = Object.freeze({
  navy: '#1E376C',
  red: '#ED1B30',
  cyan: '#53C8E9',
  ink: '#1D2456',
  gray: '#59595B',
  floor: '#F1EBE1',
  wall: '#F7F3EC',
  wood: '#D9A35E',
  white: '#FFFFFF',
});

const noop = () => {};

// A 2D context that accepts every call and property but draws nothing (Node / tests).
function createStub2D(canvas) {
  const target = {
    canvas,
    fillStyle: '#000000',
    strokeStyle: '#000000',
    font: '10px sans-serif',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    textAlign: 'start',
    textBaseline: 'alphabetic',
    globalAlpha: 1,
    globalCompositeOperation: 'source-over',
    shadowBlur: 0,
    shadowColor: 'rgba(0, 0, 0, 0)',
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    imageSmoothingEnabled: true,
    filter: 'none',
    measureText: (text = '') => ({
      width: 0,
      text: String(text),
      actualBoundingBoxAscent: 0,
      actualBoundingBoxDescent: 0,
      actualBoundingBoxLeft: 0,
      actualBoundingBoxRight: 0,
    }),
    createLinearGradient: () => ({ addColorStop: noop }),
    createRadialGradient: () => ({ addColorStop: noop }),
    createConicGradient: () => ({ addColorStop: noop }),
    createPattern: () => ({ setTransform: noop }),
    createImageData: (w = 1, h = 1) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    getImageData: (x, y, w = 1, h = 1) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    isPointInPath: () => false,
    isPointInStroke: () => false,
    getLineDash: () => [],
    getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }),
  };
  return new Proxy(target, {
    get(t, prop) {
      if (prop in t) return t[prop];
      if (typeof prop === 'symbol' || prop === 'then') return undefined;
      return noop; // fillRect, fillText, beginPath, arc, save, restore, …
    },
    set(t, prop, value) {
      t[prop] = value;
      return true;
    },
  });
}

export function createStubCanvas(w = 1, h = 1) {
  const canvas = {
    width: w,
    height: h,
    style: {},
    addEventListener: noop,
    removeEventListener: noop,
    toDataURL: () => 'data:,',
  };
  let g2d = null;
  canvas.getContext = (type) => {
    if (type !== '2d') return null;
    if (!g2d) g2d = createStub2D(canvas);
    return g2d;
  };
  return canvas;
}

export function createCanvas(w, h) {
  if (typeof document !== 'undefined' && typeof document.createElement === 'function') {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }
  return createStubCanvas(w, h);
}

export function createRoomCtx(THREE) {
  // toon(color): shared, cached material – rooms must not mutate it.
  // toon(color, opts): a fresh material (not cached) for textures, glass, etc.,
  // e.g. toon('#fff', { map }) or toon('#9cf', { transparent: true, opacity: 0.4 }).
  // Tên giữ từ thời vật liệu hoạt hình (MeshToonMaterial); nay là MeshStandardMaterial sơn mờ (loại 'paint').
  // Tuỳ chọn chỉ có ở vật liệu toon (gradientMap) bị bỏ qua.
  const cache = new Map();
  function toon(color, opts) {
    if (opts) return createSurfaceMaterial(THREE, 'paint', { ...opts, color });
    const key = new THREE.Color(color).getHexString();
    let m = cache.get(key);
    if (!m) {
      m = createSurfaceMaterial(THREE, 'paint', { color });
      cache.set(key, m);
    }
    return m;
  }

  // mat(kind) / mat(kind, { color }): vật liệu PBR dùng chung theo loại + màu (rooms must not mutate it).
  // mat(kind, opts) với tuỳ chọn khác (map, repeat, size, transparent, opacity, vertexColors…): bản mới.
  // Loại: xem SURFACE_KINDS trong lib/rooms/surfaces.js (floorTile, floorWood, floorCarpet, wallPaint, ceiling,
  // fabric, wood, metal, glass, plastic, screen).
  const kindCache = new Map();
  function mat(kind, opts) {
    const keys = opts ? Object.keys(opts).filter((k) => opts[k] !== undefined) : [];
    if (keys.length && !(keys.length === 1 && keys[0] === 'color')) return createSurfaceMaterial(THREE, kind, opts);
    if (!SURFACE_KINDS[kind]) throw new Error(`Loại bề mặt không có: ${kind}`);
    const key = `${kind}:${opts?.color !== undefined ? new THREE.Color(opts.color).getHexString() : ''}`;
    let m = kindCache.get(key);
    if (!m) {
      m = createSurfaceMaterial(THREE, kind, opts?.color !== undefined ? { color: opts.color } : {});
      kindCache.set(key, m);
    }
    return m;
  }

  // fitText(g, chữ, x, y, { maxWidth, maxLines, … }): vẽ chữ vừa khung (thu nhỏ / xuống dòng / "…"), xem lib/rooms/text.js.
  // text(key) (chữ vẽ admin sửa được, khai báo ở meta.texts) do loader gắn thêm lúc dựng (bindTexts).
  return { palette: PALETTE, toon, mat, createCanvas, fitText };
}
