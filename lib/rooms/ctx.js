// The `ctx` object handed to every room's build(THREE, ctx).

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
  const gradient = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat);
  gradient.minFilter = THREE.NearestFilter;
  gradient.magFilter = THREE.NearestFilter;
  gradient.generateMipmaps = false;
  gradient.needsUpdate = true;

  // toon(color): shared, cached material – rooms must not mutate it.
  // toon(color, opts): a fresh material (not cached) for textures, glass, etc.,
  // e.g. toon('#fff', { map }) or toon('#9cf', { transparent: true, opacity: 0.4 }).
  const cache = new Map();
  function toon(color, opts) {
    if (opts) return new THREE.MeshToonMaterial({ color, gradientMap: gradient, ...opts });
    const key = new THREE.Color(color).getHexString();
    let m = cache.get(key);
    if (!m) {
      m = new THREE.MeshToonMaterial({ color, gradientMap: gradient });
      cache.set(key, m);
    }
    return m;
  }

  return { palette: PALETTE, toon, createCanvas };
}
