// Vật liệu PBR theo loại bề mặt (ctx.mat(kind, opts)) và bộ texture CC0 dùng chung (public/textures, xem LICENSE.md).
// Texture nạp một lần cho mỗi THREE và dùng chung giữa mọi phòng / mọi tầng (userData.shared: không dispose khi huỷ
// tầng). Nạp bất đồng bộ: vật liệu dùng được ngay, ảnh tới thì tự cập nhật – không chặn việc dựng tầng. Trong Node
// (test, không có DOM) texture là bản rỗng.

export const TEXTURE_BASE = '/textures';

// Thư mục texture -> các map có sẵn (color: ảnh màu sRGB; normal: OpenGL; roughness: xám tuyến tính).
export const TEXTURE_SETS = {
  tile: ['normal', 'roughness'],
  'wood-floor': ['color', 'normal', 'roughness'],
  carpet: ['color', 'normal', 'roughness'],
  plaster: ['roughness'],
  fabric: ['color', 'roughness'],
  wood: ['color'],
  metal: ['roughness'],
};

// Loại bề mặt: thông số MeshStandardMaterial + texture (tex, size = số mét cho một lần lặp texture).
// color null: dùng màu truyền vào hoặc trắng. roughnessMap nhân với roughness, nên roughness ở đây là hệ số.
export const SURFACE_KINDS = {
  paint: { roughness: 0.82, metalness: 0 }, // mặc định của ctx.toon(color)
  // sàn: phản chiếu môi trường yếu (envMapIntensity) để bóng nắng trên sàn không bị ánh môi trường làm nhạt
  floorTile: { color: '#F1EBE1', roughness: 0.55, metalness: 0, envMapIntensity: 0.35, tex: 'tile', size: 2.4, normalScale: 0.5 },
  // sàn đá / gạch bóng không ron (terrazzo, gạch lát chéo vẽ sẵn trên canvas): chỉ độ nhám thay đổi nhẹ
  floorPolished: { color: '#F1EBE1', roughness: 0.65, metalness: 0, envMapIntensity: 0.3, tex: 'plaster', maps: ['roughness'], size: 3.0 },
  floorWood: { color: '#FFFFFF', roughness: 0.75, metalness: 0, envMapIntensity: 0.4, tex: 'wood-floor', size: 2.0, normalScale: 0.4 },
  floorCarpet: { color: '#B8B0A4', roughness: 1, metalness: 0, envMapIntensity: 0.3, tex: 'carpet', size: 1.2, normalScale: 0.3 },
  // tường sơn: không map (normal 0,18 không thấy được mà tốn mỗi điểm ảnh)
  wallPaint: { color: '#F7F3EC', roughness: 0.9, metalness: 0 },
  ceiling: { color: '#F1F5F9', roughness: 0.95, metalness: 0 },
  // vải: chỉ ảnh màu (sợi dệt rất nhạt) + độ nhám; không normal map (gây vằn ngang khi nhìn xa)
  fabric: { color: '#1D4ED8', roughness: 1, metalness: 0, envMapIntensity: 0.4, tex: 'fabric', maps: ['color', 'roughness'], size: 0.35 },
  // gỗ: chỉ vân màu ấm, nhỏ; độ nhám cố định (map độ nhám gỗ óc chó làm mặt gỗ ánh xám). Không normal map: phần
  // lớn đồ gỗ là chi tiết nhỏ (ván kệ, nhãn), normal map chỉ tốn mà không thấy.
  wood: { color: '#D9A35E', roughness: 0.7, metalness: 0, envMapIntensity: 0.5, tex: 'wood', size: 0.6 },
  // kim loại xước: chỉ độ nhám thay đổi (normal map gần phẳng, lại trên đố / tay vịn mảnh)
  metal: { color: '#C9CED6', roughness: 0.7, metalness: 0.85, tex: 'metal', size: 1.0 },
  glass: { color: '#CFE8F5', roughness: 0.05, metalness: 0, transparent: true, opacity: 0.28, depthWrite: false },
  plastic: { color: '#FFFFFF', roughness: 0.42, metalness: 0 },
  screen: { color: '#111827', roughness: 0.15, metalness: 0.2 },
};

const KIND_PARAMS = ['color', 'tex', 'size', 'normalScale', 'maps'];

// ------------------------------------------------------------------ texture dùng chung

const stores = new WeakMap(); // THREE -> { base: Map(key -> Texture), views: Map(key -> Texture), viewsOf: Map(key -> [Texture]) }
const liveStores = new Set(); // cùng các store đó, để setSurfaceAnisotropy duyệt được
// Trình duyệt: 8 ngay từ đầu (= min(8, giới hạn GPU) của applyRenderLook trên hầu hết máy, khỏi tải lại texture; three tự kẹp) vì tầng đầu tiên dựng trước renderer;
// applyRenderLook đặt lại theo renderer. Node: 1.
let anisotropy = typeof document !== 'undefined' ? 8 : 1;

function storeOf(THREE) {
  let s = stores.get(THREE);
  if (!s) {
    stores.set(THREE, (s = { base: new Map(), views: new Map(), viewsOf: new Map() }));
    liveStores.add(s);
  }
  return s;
}

const hasDom = () => typeof document !== 'undefined' && typeof document.createElementNS === 'function';

// Texture gốc (repeat 1) của texSet/map: một bản cho mỗi THREE.
export function surfaceTexture(THREE, set, map) {
  const s = storeOf(THREE);
  const key = `${set}/${map}`;
  let t = s.base.get(key);
  if (!t) {
    const url = `${TEXTURE_BASE}/${set}/${map}.jpg`;
    // bản sao (textureView) dùng chung Source nhưng có version riêng: ảnh tới thì báo cả các bản sao tải lên GPU
    const onLoad = () => (s.viewsOf.get(key) || []).forEach((v) => { v.needsUpdate = true; });
    t = hasDom() ? new THREE.TextureLoader().load(url, onLoad) : new THREE.Texture();
    t.name = key;
    t.userData.shared = true;
    t.userData.src = url;
    t.wrapS = THREE.RepeatWrapping;
    t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = map === 'color' ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    t.anisotropy = anisotropy;
    s.base.set(key, t);
  }
  return t;
}

// Bản sao dùng chung ảnh (cùng Source → một lần tải lên GPU) với repeat riêng.
function textureView(THREE, set, map, ru, rv) {
  const s = storeOf(THREE);
  const key = `${set}/${map}@${ru.toFixed(4)},${rv.toFixed(4)}`;
  let t = s.views.get(key);
  if (!t) {
    const base = surfaceTexture(THREE, set, map);
    t = base.clone();
    t.userData = { ...base.userData };
    t.repeat.set(ru, rv);
    t.anisotropy = anisotropy;
    if (base.image) t.needsUpdate = true;
    s.views.set(key, t);
    const baseKey = `${set}/${map}`;
    if (!s.viewsOf.has(baseKey)) s.viewsOf.set(baseKey, []);
    s.viewsOf.get(baseKey).push(t);
  }
  return t;
}

// Đặt anisotropy (lấy từ renderer) cho mọi texture bề mặt đã có và sẽ có.
export function setSurfaceAnisotropy(n) {
  anisotropy = Math.max(1, n | 0);
  const apply = (t) => {
    if (t.anisotropy !== anisotropy) {
      t.anisotropy = anisotropy;
      if (t.image) t.needsUpdate = true;
    }
  };
  for (const s of liveStores) {
    s.base.forEach(apply);
    s.views.forEach(apply);
  }
}

// ------------------------------------------------------------------ chất lượng

// 'high': PBR đầy đủ (MeshStandardMaterial + normal / roughness map + phản chiếu môi trường).
// 'low': máy vẽ bằng CPU (SwiftShader, llvmpipe, "Microsoft Basic Render" – không có GPU / bị chặn tăng tốc): PBR chậm
// gấp 2–3 lần ở đó, nên dùng MeshLambertMaterial (giữ màu, ảnh màu, vertexColors, kính trong) và bỏ map chi tiết.
// ?quality=low|high trên URL ép một chế độ. Trong Node (test) luôn 'high'.
export const SOFTWARE_GL_RE = /swiftshader|llvmpipe|softpipe|software|basic render/i;
let quality = null;

export function setSurfaceQuality(q) {
  quality = q === 'low' || q === 'high' ? q : null;
}

export function surfaceQuality() {
  if (!quality) quality = hasDom() ? detectQuality() : 'high';
  return quality;
}

function detectQuality() {
  try {
    const forced = new URLSearchParams(window.location?.search || '').get('quality');
    if (forced === 'low' || forced === 'high') return forced;
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return 'high';
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(gl.getParameter(ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return SOFTWARE_GL_RE.test(name) ? 'low' : 'high';
  } catch {
    return 'high';
  }
}

// thông số chỉ có ở MeshStandardMaterial – bỏ khi dựng MeshLambertMaterial
const PBR_ONLY = ['roughness', 'metalness', 'roughnessMap', 'metalnessMap', 'normalMap', 'normalScale', 'envMapIntensity'];

// ------------------------------------------------------------------ vật liệu

// Tạo MeshStandardMaterial cho loại `kind`. opts: color, map (texture màu riêng, vd. canvas – thắng ảnh màu của
// loại), repeat [u, v] (số lần lặp texture chi tiết khi lưới có uv 0..1), size (mét / lần lặp, khi dùng uv theo mét)
// cùng mọi thông số MeshStandardMaterial khác (transparent, opacity, vertexColors, side, emissive…).
export function createSurfaceMaterial(THREE, kind, opts = {}) {
  const def = SURFACE_KINDS[kind];
  if (!def) throw new Error(`Loại bề mặt không có: ${kind}`);
  const { repeat, size: sizeOpt, gradientMap, ...rest } = opts; // gradientMap: chỉ có ở vật liệu toon cũ – bỏ
  const params = {};
  for (const [k, v] of Object.entries(def)) if (!KIND_PARAMS.includes(k)) params[k] = v;
  Object.assign(params, rest);
  params.color = rest.color ?? def.color ?? '#FFFFFF';
  const low = surfaceQuality() === 'low';
  if (low) for (const k of PBR_ONLY) delete params[k];
  const m = low ? new THREE.MeshLambertMaterial(params) : new THREE.MeshStandardMaterial(params);
  // ảnh màu riêng của phòng (canvas sàn thảm / gạch): lọc anisotropic như texture bề mặt, đỡ vằn ở góc nhìn xiên
  if (rest.map?.isTexture && rest.map.anisotropy < anisotropy) rest.map.anisotropy = anisotropy;
  if (def.tex) {
    let maps = def.maps ?? TEXTURE_SETS[def.tex];
    let ru;
    let rv;
    let worldUV = false;
    if (repeat) [ru, rv] = repeat;
    else if (rest.map) [ru, rv] = [rest.map.repeat.x, rest.map.repeat.y];
    else {
      const size = sizeOpt ?? def.size ?? 1;
      ru = rv = 1 / size;
      worldUV = true;
    }
    if (maps.includes('color') && !rest.map) m.map = textureView(THREE, def.tex, 'color', ru, rv);
    if (low) maps = maps.filter((k) => k === 'color'); // Lambert: chỉ giữ ảnh màu
    if (maps.includes('normal')) {
      m.normalMap = textureView(THREE, def.tex, 'normal', ru, rv);
      const ns = def.normalScale ?? 1;
      m.normalScale.set(ns, ns);
    }
    if (maps.includes('roughness')) m.roughnessMap = textureView(THREE, def.tex, 'roughness', ru, rv);
    if (worldUV && (m.map || m.normalMap || m.roughnessMap)) m.userData.worldUV = true;
  }
  m.userData.surface = kind;
  return m;
}
