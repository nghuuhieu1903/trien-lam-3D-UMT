// Toạ độ texture theo mét cho vật liệu bề mặt có texture lặp (ctx.mat(kind) không truyền map: userData.worldUV).
// BoxGeometry / PlaneGeometry có uv 0..1 trên mỗi mặt, nên một texture "1 lần lặp = size mét" sẽ bị kéo giãn theo
// kích thước khối. Ở đây chiếu hộp (box mapping) theo pháp tuyến từng đỉnh: mặt hướng X lấy (z, y), hướng Y lấy
// (x, z), hướng Z lấy (x, y) – đơn vị mét trong toạ độ riêng của lưới (nhân scale của mesh).
// Lưới dùng chung với vật liệu có texture khác (biển, ảnh – cần uv 0..1) thì giữ nguyên. Làm một lần cho mỗi lưới.

const usesWorldUV = (m) => !!m?.userData?.worldUV;
const hasOtherTexture = (m) => !!m && !usesWorldUV(m) && !!(m.map || m.normalMap || m.roughnessMap || m.alphaMap || m.emissiveMap);

export function boxProjectUV(geometry, scale = { x: 1, y: 1, z: 1 }) {
  const pos = geometry.attributes.position;
  if (!pos || pos.isInterleavedBufferAttribute) return geometry;
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  const nor = geometry.attributes.normal;
  const n = pos.count;
  const uv = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    const x = pos.getX(i) * scale.x;
    const y = pos.getY(i) * scale.y;
    const z = pos.getZ(i) * scale.z;
    const ax = Math.abs(nor.getX(i));
    const ay = Math.abs(nor.getY(i));
    const az = Math.abs(nor.getZ(i));
    let u;
    let v;
    if (ax >= ay && ax >= az) { u = nor.getX(i) >= 0 ? -z : z; v = y; }
    else if (ay >= az) { u = x; v = nor.getY(i) >= 0 ? -z : z; }
    else { u = nor.getZ(i) >= 0 ? x : -x; v = y; }
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  geometry.setAttribute('uv', new pos.constructor(uv, 2)); // cùng lớp BufferAttribute với position (không import three)
  geometry.userData.worldUV = true;
  return geometry;
}

const CURVED_TYPES = new Set([
  'CylinderGeometry',
  'ConeGeometry',
  'SphereGeometry',
  'CapsuleGeometry',
  'TorusGeometry',
]);

export function curvedProjectUV(geometry, scale = { x: 1, y: 1, z: 1 }) {
  const pos = geometry.attributes.position;
  const baseUV = geometry.attributes.uv;
  if (!pos || pos.isInterleavedBufferAttribute || !baseUV) return boxProjectUV(geometry, scale);
  if (!geometry.attributes.normal) geometry.computeVertexNormals();
  const nor = geometry.attributes.normal;
  const p = geometry.parameters || {};
  const sx = Math.abs(scale.x) || 1;
  const sy = Math.abs(scale.y) || 1;
  const sz = Math.abs(scale.z) || 1;
  const n = pos.count;
  const uv = new Float32Array(n * 2);

  if (geometry.type === 'CylinderGeometry' || geometry.type === 'ConeGeometry') {
    const rTop = p.radiusTop ?? (geometry.type === 'ConeGeometry' ? 0 : 0.5);
    const rBot = p.radiusBottom ?? p.radius ?? 0.5;
    const rAvg = (rTop + rBot) / 2;
    const circ = Math.PI * 2 * rAvg * ((sx + sz) / 2);
    const h = (p.height ?? 1) * sy;
    for (let i = 0; i < n; i++) {
      if (Math.abs(nor.getY(i)) > 0.75) {
        uv[i * 2] = pos.getX(i) * sx;
        uv[i * 2 + 1] = (nor.getY(i) >= 0 ? -pos.getZ(i) : pos.getZ(i)) * sz;
      } else {
        uv[i * 2] = baseUV.getX(i) * circ;
        uv[i * 2 + 1] = baseUV.getY(i) * h;
      }
    }
  } else {
    const r = p.radius ?? 0.5;
    const circ = Math.PI * 2 * r * ((sx + sz) / 2);
    const meridian = Math.PI * r * sy + (p.length ? p.length * sy : 0);
    for (let i = 0; i < n; i++) {
      uv[i * 2] = baseUV.getX(i) * circ;
      uv[i * 2 + 1] = baseUV.getY(i) * meridian;
    }
  }

  geometry.setAttribute('uv', new pos.constructor(uv, 2));
  geometry.userData.worldUV = true;
  return geometry;
}

// Đổi uv sang mét cho mọi lưới trong root dùng vật liệu userData.worldUV.
export function applyWorldUVs(root) {
  const todo = new Map(); // geometry -> mesh (lấy scale)
  const skip = new Set();
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (mats.some(hasOtherTexture)) skip.add(o.geometry);
    else if (mats.some(usesWorldUV) && !todo.has(o.geometry)) todo.set(o.geometry, o);
  });
  for (const [geo, mesh] of todo) {
    if (skip.has(geo) || geo.userData.worldUV) continue;
    if (CURVED_TYPES.has(geo.type) && geo.attributes.uv) curvedProjectUV(geo, mesh.scale);
    else boxProjectUV(geo, mesh.scale);
  }
  return root;
}
