// Mặt cắt "nhà búp bê" theo từng mảnh: mỗi phòng cắt ngay dưới trần của chính nó (meta.size.h), khung tầng ngay dưới
// chiều cao của nó (meta.height). Mặt cắt của một mảnh chỉ bật khi camera cao hơn mặt cắt đó – camera thấp hơn thì
// đang đứng dưới trần mảnh đó, thấy đủ trần. Không phụ thuộc React; dùng trong components/CampusWorld3D.jsx.

// Mặt cắt thấp hơn trần chừng này: mất tấm trần cùng đồ treo sát trần (lam gỗ, ray đèn, đèn âm trần – treo tới
// 0,21 m dưới trần ở libhall), còn tường / màn hình / giàn đèn hội trường (đỉnh giàn 0,28 m dưới trần).
export const CUT_MARGIN = 0.25;
export const NO_CUT = 1e6; // hằng số của mặt phẳng khi không cắt
// THREE.FrontSide / BackSide / DoubleSide (module này không import three)
const FRONT_SIDE = 0;
const BACK_SIDE = 1;
const DOUBLE_SIDE = 2;
export const CAM_INSET = 0.3; // camera cách mặt tường của phòng ít nhất chừng này (khỏi cắt mặt tường bằng near plane)

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

// Độ cao mặt cắt của một mảnh: phòng theo size.h, khung tầng theo height; không có thì null (không cắt).
export function cutHeightOf(meta) {
  if (!meta) return null;
  if (isNum(meta.size?.h)) return meta.size.h - CUT_MARGIN;
  if (isNum(meta.height)) return meta.height - CUT_MARGIN;
  return null;
}

// Hằng số mặt phẳng (pháp tuyến hướng xuống) cho camera ở độ cao camY.
export function cutConstant(height, camY) {
  return height != null && camY > height ? height : NO_CUT;
}

// [{ key, height, rect, doors | walls }] của một tầng: khung tầng (rect null, walls = các collider dài của khung tầng –
// tường sảnh; cột / lõi không tính) + mỗi phòng đã dựng (rect theo bố cục, doors của meta).
export function floorCuts({ shell, rooms = {}, floorLayout }) {
  const out = [];
  const sh = cutHeightOf(shell?.meta);
  if (sh != null) {
    const walls = (shell.colliders || [])
      .filter((c) => Math.max(c.w, c.d) >= 1.5)
      .map((c) => ({ x: c.x, z: c.z, w: c.w, d: c.d, rot: c.rot || 0 }));
    out.push({ key: 'shell', height: sh, rect: null, walls });
  }
  for (const pl of floorLayout?.rooms || []) {
    const piece = rooms[pl.id];
    const h = cutHeightOf(piece?.meta);
    if (!piece || h == null || !piece.meta.size) continue;
    out.push({
      key: pl.id,
      height: h,
      rect: { x: pl.x, z: pl.z, w: piece.meta.size.w, d: piece.meta.size.d, rot: pl.rot || 0 },
      doors: piece.meta.doors || [],
      openWalls: ['N', 'E', 'S', 'W'].filter((w) => piece.meta.walls?.[w]?.kind === 'open'),
    });
  }
  return out;
}

// (x, z) sang toạ độ riêng của hình chữ nhật xoay (rot độ theo chiều kim đồng hồ, như toWorld).
function toLocal(r, x, z) {
  const t = ((r.rot || 0) * Math.PI) / 180;
  const c = Math.cos(t);
  const s = Math.sin(t);
  const dx = x - r.x;
  const dz = z - r.z;
  return [dx * c + dz * s, -dx * s + dz * c];
}

// Chỗ đoạn a → b (toạ độ riêng) cắt đường bao w × d: [{ t ∈ (0, 1), wall, s }] – wall N/E/S/W, s = offset dọc tường
// theo quy ước cửa của lib/rooms/contract.js (wallPoint).
function crossings([ax, az], [bx, bz], w, d) {
  const out = [];
  const hit = (p0, p1, e) => (p0 - e) * (p1 - e) < 0 ? (e - p0) / (p1 - p0) : null;
  for (const [e, wall] of [[-w / 2, 'W'], [w / 2, 'E']]) {
    const t = hit(ax, bx, e);
    if (t === null) continue;
    const lz = az + (bz - az) * t;
    if (Math.abs(lz) <= d / 2) out.push({ t, wall, s: wall === 'E' ? lz : -lz });
  }
  for (const [e, wall] of [[-d / 2, 'N'], [d / 2, 'S']]) {
    const t = hit(az, bz, e);
    if (t === null) continue;
    const lx = ax + (bx - ax) * t;
    if (Math.abs(lx) <= w / 2) out.push({ t, wall, s: wall === 'N' ? lx : -lx });
  }
  return out;
}

const EYE_Y = 1.4; // camera nhìn vào điểm này trên người chơi
export const CAMERA_FOV = 55; // góc nhìn dọc của camera tour (độ)
// Đỉnh tường còn lại giữa camera và người chơi chỉ được hiện ở phần đáy khung hình: thấp hơn tia nhìn vào người chơi
// ít nhất VIEW_KEEP × nửa góc nhìn dọc (0,7 → tường chiếm tối đa ~15 % chiều cao màn hình, ở mép dưới).
const VIEW_KEEP = 0.7;
const DOOR_EDGE = 0.1; // tia nhìn qua ô cửa phải cách khung cửa chừng này

// Camera ở `cam` (độ cao camY) có nhìn rõ người chơi qua tường không. Tường một phòng còn cao tới mặt cắt của nó (cut
// height; khi mặt cắt chưa bật thì tường còn cao hơn cả camera); tường khung tầng (sảnh lầu 2/9) cao tới mặt cắt khung
// tầng. Mỗi chỗ tia nhìn (camera → người chơi) cắt qua tường: đỉnh tường phải nằm đủ thấp trong khung hình (không che
// người chơi, không thành mảng tường lớn ở tiền cảnh); tia đi qua ô cửa dưới lanh tô thì thông (đi qua cửa không làm
// camera giật lại). Camera cũng không được sát mặt tường cao gần bằng nó (near plane cắt vào tường).
export function cameraFits(cuts, camY, player, cam, { inset = CAM_INSET, fov = CAMERA_FOV } = {}) {
  const flat = Math.hypot(player.x - cam.x, player.z - cam.z);
  const drop = camY - EYE_Y;
  const pitch = Math.atan2(drop, flat);
  const minDown = Math.min(1.45, pitch + (VIEW_KEEP * fov * Math.PI) / 360);
  const tanDown = Math.tan(minDown);
  const shows = (top, t) => camY - top < t * flat * tanDown; // đỉnh tường cao quá trong khung hình
  const near = (r, a, top, hollow) => {
    if (top <= camY - 0.5) return false;
    const out = Math.abs(a[0]) <= r.w / 2 + inset && Math.abs(a[1]) <= r.d / 2 + inset;
    const inside = Math.abs(a[0]) <= r.w / 2 - inset && Math.abs(a[1]) <= r.d / 2 - inset;
    return out && !(hollow && inside);
  };
  const nearOnlyOpenEdges = (r, a, openWalls) => {
    if (!openWalls?.length) return false;
    const nearEdges = [];
    if (a[0] >= r.w / 2 - inset) nearEdges.push('E');
    if (a[0] <= -r.w / 2 + inset) nearEdges.push('W');
    if (a[1] >= r.d / 2 - inset) nearEdges.push('S');
    if (a[1] <= -r.d / 2 + inset) nearEdges.push('N');
    return nearEdges.length > 0 && nearEdges.every((w) => openWalls.includes(w));
  };
  for (const c of cuts) {
    const top = c.height;
    if (c.rect) {
      const a = toLocal(c.rect, cam.x, cam.z);
      if (near(c.rect, a, top, true) && !nearOnlyOpenEdges(c.rect, a, c.openWalls)) return false;
      for (const x of crossings(a, toLocal(c.rect, player.x, player.z), c.rect.w, c.rect.d)) {
        const y = camY - drop * x.t;
        const gap =
          c.openWalls?.includes(x.wall) ||
          (c.doors || []).some(
            (dr) => dr.wall === x.wall && Math.abs(x.s - (dr.offset || 0)) <= dr.width / 2 - DOOR_EDGE && y < dr.height,
          );
        if (!gap && shows(top, x.t)) return false;
      }
    }
    for (const r of c.walls || []) {
      const a = toLocal(r, cam.x, cam.z);
      if (near(r, a, top, false)) return false;
      for (const x of crossings(a, toLocal(r, player.x, player.z), r.w, r.d)) if (shows(top, x.t)) return false;
    }
  }
  return true;
}

// Gắn mặt cắt `plane` cho mọi vật liệu trong root (trừ biển chữ sprite). claimed: WeakMap vật liệu → mặt cắt, dùng
// chung cho cả tầng; vật liệu đã thuộc mặt cắt của mảnh khác (vật liệu dùng chung giữa các mảnh) thì nhân bản cho mảnh
// này, trong cùng một mảnh vẫn dùng chung bản nhân. Bản nhân nằm trên mesh của cây nên được huỷ cùng tầng.
export function applyCutaway(root, plane, claimed) {
  const clones = new Map();
  const cut = (m) => { m.clippingPlanes = [plane]; };
  // Vật đặc bị cắt (cột, tường, lanh tô, tủ… cao quá mặt cắt) mất nắp trên: vẽ cả mặt trong để nhìn từ trên vẫn thấy
  // khối đặc thay vì vỏ rỗng lơ lửng. Chỉ vật vượt mặt cắt (đồ thấp không tốn thêm mặt sau); bóng đổ giữ như vật liệu
  // một mặt (mặt sau); vật trong suốt (kính) và đường viền giữ nguyên.
  const solidify = (m) => {
    if (!m.isMaterial || m.isLineBasicMaterial || m.transparent || m.side !== FRONT_SIDE) return;
    m.side = DOUBLE_SIDE;
    if (m.shadowSide == null) m.shadowSide = BACK_SIDE;
  };
  const top = (o) => {
    if (o.isInstancedMesh) {
      if (!o.boundingBox) o.computeBoundingBox();
      return o.boundingBox.clone().applyMatrix4(o.matrixWorld).max.y;
    }
    if (!o.geometry) return -Infinity;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    return o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).max.y;
  };
  const own = (m) => {
    const prev = claimed.get(m);
    if (prev === undefined || prev === plane) {
      claimed.set(m, plane);
      cut(m);
      return m;
    }
    let c = clones.get(m);
    if (!c) {
      c = m.clone();
      cut(c);
      claimed.set(c, plane);
      clones.set(m, c);
    }
    return c;
  };
  root.updateWorldMatrix(true, true);
  root.traverse((o) => {
    if (o.isSprite || !o.material) return; // biển chữ luôn hiện đủ
    o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material);
    if (o.isMesh && top(o) > plane.constant) [].concat(o.material).forEach(solidify);
  });
}
