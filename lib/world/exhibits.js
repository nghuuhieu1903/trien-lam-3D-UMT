// Ảnh trưng bày trên khung: tra cứu dữ liệu, chọn bản ảnh theo khoảng cách, nạp texture và cắt vừa khung.
import { tokenHex } from '../tokens.js';

export const LEVEL_NEAR_M = 12; // dưới mức này dùng bản 1600
export const LEVEL_FAR_M = 40; // dưới mức này dùng bản 512, xa hơn thì không tải
export const MAX_CONCURRENT_LOADS = 4;
export const CHECK_INTERVAL_MS = 300;
export const RETRY_AFTER_MS = 30000; // mức ảnh lỗi được thử lại sau khoảng này
export const MAX_RETRIES = 2; // số lần thử lại tối đa cho mỗi mức của mỗi ảnh
export const NEAR_FRAME_M = 3; // đứng trong bán kính này thì nhấn E mở bảng
export const LOGO_URL = '/panos/umt-logo.png';

const has = (o, k) => o != null && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);

/** Ảnh đang gán cho khung, hoặc null nếu chưa gán / ảnh đã bị xoá khỏi images.items. */
export function resolveExhibit(exhibits, images, key, frameId) {
  const byKey = has(exhibits?.frames, key) ? exhibits.frames[key] : null;
  const e = has(byKey, frameId) ? byKey[frameId] : null;
  if (!e || typeof e.imageId !== 'string') return null;
  if (!has(images?.items, e.imageId)) return null;
  return { imageId: e.imageId, image: images.items[e.imageId], focusX: e.focusX ?? 0.5, focusY: e.focusY ?? 0.5 };
}

/** 1600 | 512 | null theo khoảng cách (m) từ người xem tới khung. */
export function chooseLevel(distance) {
  if (distance < LEVEL_NEAR_M) return 1600;
  if (distance < LEVEL_FAR_M) return 512;
  return null;
}

/** repeat/offset của texture để ảnh phủ kín khung (kiểu object-fit: cover), focusX/Y trong 0–1 (Y=0 là mép trên). */
export function coverFit(imgAspect, frameAspect, focusX = 0.5, focusY = 0.5) {
  const fx = Math.min(1, Math.max(0, focusX));
  const fy = Math.min(1, Math.max(0, focusY));
  if (!(imgAspect > 0) || !(frameAspect > 0) || Math.abs(imgAspect - frameAspect) < 1e-6) {
    return { repeatX: 1, repeatY: 1, offsetX: 0, offsetY: 0 };
  }
  if (imgAspect > frameAspect) {
    const repeatX = frameAspect / imgAspect;
    return { repeatX, repeatY: 1, offsetX: (1 - repeatX) * fx, offsetY: 0 };
  }
  const repeatY = imgAspect / frameAspect;
  return { repeatX: 1, repeatY, offsetX: 0, offsetY: (1 - repeatY) * (1 - fy) };
}

/** Người chơi (px, pz) có đứng ở phía mặt trước của khung không (normal: pháp tuyến mặt trước trong thế giới). */
export function isInFront(frameWorld, normal, px, pz) {
  return (px - frameWorld.x) * normal.x + (pz - frameWorld.z) * normal.z > 0;
}

const levelUrl = (base, imageId, level) => `${base}/${encodeURIComponent(imageId)}-${level}.webp`;

function defaultLoadTexture(THREE) {
  const loader = new THREE.TextureLoader();
  return (url) => new Promise((resolve, reject) => loader.load(url, resolve, undefined, reject));
}

/**
 * frames: bản ghi từ assembleFloor ({ key, frameId, mesh, world, stand?, w, h }).
 * Không sửa vật liệu dùng chung: khung có ảnh được gán vật liệu MỚI; dispose() chỉ giải phóng thứ do ở đây tạo ra.
 */
export function createExhibitManager(
  THREE,
  { frames, exhibits, images, uploadsBase = '/uploads', loadTexture, logoUrl = LOGO_URL, now = () => performance.now() },
) {
  const load = loadTexture || defaultLoadTexture(THREE);
  const created = { materials: new Set(), textures: new Set(), geometries: new Set() };
  const track = (set, o) => (set.add(o), o);

  const entries = []; // khung có ảnh
  const byMesh = new Map();
  const empties = [];
  for (const rec of frames || []) {
    const ex = resolveExhibit(exhibits, images, rec.key, rec.frameId);
    // khung trống mà phòng muốn giữ hình riêng (màn LED hội trường: mesh.userData.keepWhenEmpty) thì để nguyên
    if (!ex) { if (!rec.mesh.userData?.keepWhenEmpty) empties.push(rec); continue; }
    const nv = rec.mesh.getWorldDirection(new THREE.Vector3()); // +Z của tấm khung trong thế giới, tính một lần
    const st = { rec, ex, normal: { x: nv.x, z: nv.z }, rank: 0, loadingRank: 0, failed: new Map(), warned: false, material: null, texture: null };
    entries.push(st);
    byMesh.set(rec.mesh, st);
  }

  const planesOf = (mesh) => (Array.isArray(mesh.material) ? mesh.material[0] : mesh.material)?.clippingPlanes ?? null;

  /* --- khung trống: tấm màu surface-muted + logo UMT mờ, dùng chung giữa các khung cùng mặt cắt --- */
  // Mỗi mảnh (phòng / khung tầng) có mặt cắt riêng (lib/world/cutaway.js): một cặp vật liệu cho mỗi bộ clippingPlanes.
  let disposed = false;
  if (empties.length) {
    const pairs = new Map(); // clippingPlanes (hoặc null) -> { plate, logoMat }
    const pairFor = (planes) => {
      let pr = pairs.get(planes);
      if (!pr) {
        pr = {
          plate: track(created.materials, new THREE.MeshBasicMaterial({ color: tokenHex('surface-muted', '#F2F2F2'), toneMapped: false })),
          logoMat: track(created.materials, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.18, depthWrite: false, toneMapped: false })),
        };
        if (planes) { pr.plate.clippingPlanes = planes; pr.logoMat.clippingPlanes = planes; }
        pairs.set(planes, pr);
      }
      return pr;
    };
    const logoGeo = track(created.geometries, new THREE.PlaneGeometry(1, 1));
    const logoMeshes = [];
    for (const rec of empties) {
      const { plate, logoMat } = pairFor(planesOf(rec.mesh));
      rec.mesh.material = plate;
      const logo = new THREE.Mesh(logoGeo, logoMat);
      logo.name = 'frame-logo';
      logo.position.z = 0.004;
      logo.visible = false;
      rec.mesh.add(logo);
      logoMeshes.push([rec, logo]);
    }
    if (logoUrl) {
      Promise.resolve()
        .then(() => load(logoUrl))
        .then((tex) => {
          if (disposed) { tex.dispose?.(); return; }
          track(created.textures, tex);
          tex.colorSpace = THREE.SRGBColorSpace;
          for (const { logoMat } of pairs.values()) {
            logoMat.map = tex;
            logoMat.needsUpdate = true;
          }
          const aspect = tex.image?.width && tex.image?.height ? tex.image.width / tex.image.height : 1;
          for (const [rec, logo] of logoMeshes) {
            const h = Math.min(rec.h || 1, (rec.w || 1) / aspect) * 0.45;
            logo.scale.set(h * aspect, h, 1);
            logo.visible = true;
          }
        })
        .catch(() => {}); // không có logo thì chỉ còn tấm màu
    }
  }

  /* --- nạp ảnh --- */
  let active = 0;
  const applyTexture = (st, tex, rank) => {
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    const aspect = st.ex.image.w > 0 && st.ex.image.h > 0 ? st.ex.image.w / st.ex.image.h : (tex.image?.width || 1) / (tex.image?.height || 1);
    const fit = coverFit(aspect, (st.rec.w || 1) / (st.rec.h || 1), st.ex.focusX, st.ex.focusY);
    tex.repeat.set(fit.repeatX, fit.repeatY);
    tex.offset.set(fit.offsetX, fit.offsetY);
    track(created.textures, tex);
    if (!st.material) {
      const mat = track(created.materials, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); // ảnh trưng bày giữ đúng màu (không qua tone mapping)
      const planes = planesOf(st.rec.mesh);
      if (planes) mat.clippingPlanes = planes;
      st.material = mat;
      st.rec.mesh.material = mat;
    } else {
      st.material.map = tex;
      st.material.needsUpdate = true;
    }
    if (st.texture) { st.texture.dispose(); created.textures.delete(st.texture); }
    st.texture = tex;
    st.rank = rank;
  };

  const start = (st, level) => {
    const rank = level === 1600 ? 2 : 1;
    st.loadingRank = rank;
    active++;
    Promise.resolve()
      .then(() => load(levelUrl(uploadsBase, st.ex.imageId, level)))
      .then((tex) => {
        if (disposed || rank <= st.rank) { tex.dispose?.(); return; }
        applyTexture(st, tex, rank);
      })
      .catch((err) => {
        const prev = st.failed.get(rank);
        st.failed.set(rank, { count: (prev?.count || 0) + 1, at: now() });
        if (!st.warned) {
          st.warned = true;
          console.warn(`Không tải được ảnh trưng bày ${st.ex.imageId} (${st.rec.key}/${st.rec.frameId}):`, err?.message || err);
        }
      })
      .finally(() => {
        active--;
        st.loadingRank = 0;
      });
  };

  // mức chưa lỗi, hoặc đã lỗi nhưng còn lượt thử lại và đã qua RETRY_AFTER_MS
  const loadable = (st, rank, t) => {
    const f = st.failed.get(rank);
    return !f || (f.count <= MAX_RETRIES && t - f.at >= RETRY_AFTER_MS);
  };

  let lastCheck = -Infinity;
  function update(px, pz) {
    if (disposed) return;
    const t = now();
    if (t - lastCheck < CHECK_INTERVAL_MS) return;
    lastCheck = t;
    if (active >= MAX_CONCURRENT_LOADS) return;
    const todo = [];
    for (const st of entries) {
      const dist = Math.hypot(st.rec.world.x - px, st.rec.world.z - pz);
      const want = chooseLevel(dist);
      if (!want) continue;
      if (st.loadingRank) continue; // đang tải một mức khác: đợi xong
      // mức mong muốn đã lỗi (chưa tới lúc thử lại) thì lùi về mức thấp hơn gần nhất chưa lỗi
      let rank = want === 1600 ? 2 : 1;
      while (rank > 0 && !loadable(st, rank, t)) rank--;
      if (rank <= st.rank) continue;
      todo.push([st, rank === 2 ? 1600 : 512, dist]);
    }
    todo.sort((a, b) => a[2] - b[2]);
    for (const [st, level] of todo) {
      if (active >= MAX_CONCURRENT_LOADS) break;
      start(st, level);
    }
  }

  function pick(object3d) {
    for (let o = object3d; o; o = o.parent) {
      const st = byMesh.get(o);
      if (st) return st.rec;
    }
    return null;
  }

  /**
   * Khung có ảnh gần nhất trong bán kính (mặt phẳng ngang), hoặc null. Khung có chỗ đứng xem riêng (rec.stand, ví dụ
   * màn hình trên sân khấu) thì đo từ chỗ đứng đó; còn lại đo từ tấm khung.
   */
  function nearest(px, pz, range = NEAR_FRAME_M) {
    let best = null;
    let bestD = range;
    for (const st of entries) {
      const { stand } = st.rec;
      const d = stand ? Math.hypot(stand.x - px, stand.z - pz) : Math.hypot(st.rec.world.x - px, st.rec.world.z - pz);
      // tấm khung một mặt (kể cả standee): chỉ nhắc khi đứng phía trước
      if (d < bestD && (stand || isInFront(st.rec.world, st.normal, px, pz))) { bestD = d; best = st; }
    }
    return best ? { rec: best.rec, exhibit: best.ex, distance: bestD } : null;
  }

  const find = (key, frameId) => entries.find((st) => st.rec.key === key && st.rec.frameId === frameId)?.rec ?? null;

  const list = (key) =>
    entries
      .filter((st) => !key || st.rec.key === key)
      .map((st) => ({
        key: st.rec.key,
        frameId: st.rec.frameId,
        ...st.ex,
        url: levelUrl(uploadsBase, st.ex.imageId, 1600),
      }));

  const info = (rec) => {
    const st = byMesh.get(rec?.mesh);
    return st ? { ...st.ex, url: levelUrl(uploadsBase, st.ex.imageId, 1600) } : null;
  };

  function dispose() {
    disposed = true;
    for (const rec of empties) {
      for (const c of [...rec.mesh.children]) if (c.name === 'frame-logo') rec.mesh.remove(c);
    }
    for (const t of created.textures) t.dispose();
    for (const m of created.materials) m.dispose();
    for (const g of created.geometries) g.dispose();
    created.textures.clear(); created.materials.clear(); created.geometries.clear();
  }

  return { update, pick, nearest, find, list, info, dispose, meshes: entries.map((s) => s.rec.mesh) };
}
