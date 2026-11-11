// Mặt cắt "nhà búp bê" theo từng mảnh: mỗi phòng cắt ngay dưới trần của chính nó (meta.size.h), khung tầng ngay dưới
// chiều cao của nó (meta.height). Mặt cắt của một mảnh chỉ bật khi camera cao hơn mặt cắt đó – camera thấp hơn thì
// đang đứng dưới trần mảnh đó, thấy đủ trần. Không phụ thuộc React; dùng trong components/CampusWorld3D.jsx.

// Mặt cắt thấp hơn trần chừng này: mất tấm trần cùng đồ treo sát trần (lam gỗ, ray đèn, đèn âm trần – treo tới
// 0,21 m dưới trần ở libhall), còn tường / màn hình / giàn đèn hội trường (đỉnh giàn 0,28 m dưới trần).
export const CUT_MARGIN = 0.25;
export const NO_CUT = 1e6; // hằng số của mặt phẳng khi không cắt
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

// [{ key, height, rect }] của một tầng: khung tầng (rect null) + mỗi phòng đã dựng (rect theo bố cục).
export function floorCuts({ shell, rooms = {}, floorLayout }) {
  const out = [];
  const sh = cutHeightOf(shell?.meta);
  if (sh != null) out.push({ key: 'shell', height: sh, rect: null });
  for (const pl of floorLayout?.rooms || []) {
    const piece = rooms[pl.id];
    const h = cutHeightOf(piece?.meta);
    if (!piece || h == null || !piece.meta.size) continue;
    out.push({ key: pl.id, height: h, rect: { x: pl.x, z: pl.z, w: piece.meta.size.w, d: piece.meta.size.d, rot: pl.rot || 0 } });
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

// Các t ∈ (0, 1) mà đoạn a → b (toạ độ riêng) cắt đường bao w × d.
function crossings([ax, az], [bx, bz], w, d) {
  const out = [];
  for (const [p0, p1, q0, q1, edge, half] of [[ax, bx, az, bz, w / 2, d / 2], [az, bz, ax, bx, d / 2, w / 2]]) {
    for (const e of [-edge, edge]) {
      if ((p0 - e) * (p1 - e) >= 0) continue;
      const t = (e - p0) / (p1 - p0);
      if (Math.abs(q0 + (q1 - q0) * t) <= half) out.push(t);
    }
  }
  return out;
}

const EYE_Y = 1.4; // camera nhìn vào điểm này trên người chơi
const SIGHT_CLEAR = 0.05; // tia nhìn phải qua đỉnh tường còn lại ít nhất chừng này

// Camera ở `cam` (độ cao camY) có nhìn thấy người chơi qua tường các phòng không. Tường một phòng còn cao tới mặt cắt
// của nó (cut height; khi mặt cắt chưa bật thì tường còn cao hơn cả camera). Tia nhìn cắt đường bao phòng ở độ cao
// thấp hơn đỉnh tường thì bị che (cửa coi như tường). Camera cũng không được sát mặt tường cao ngang nó (near plane).
export function cameraFits(cuts, camY, player, cam, inset = CAM_INSET) {
  for (const c of cuts) {
    if (!c.rect) continue;
    const { w, d } = c.rect;
    const a = toLocal(c.rect, cam.x, cam.z);
    if (c.height > camY - 0.5) {
      const near = Math.abs(a[0]) <= w / 2 + inset && Math.abs(a[1]) <= d / 2 + inset;
      const inside = Math.abs(a[0]) <= w / 2 - inset && Math.abs(a[1]) <= d / 2 - inset;
      if (near && !inside) return false;
    }
    for (const t of crossings(a, toLocal(c.rect, player.x, player.z), w, d)) {
      if (camY + (EYE_Y - camY) * t < c.height + SIGHT_CLEAR) return false;
    }
  }
  return true;
}

// Gắn mặt cắt `plane` cho mọi vật liệu trong root (trừ biển chữ sprite). claimed: WeakMap vật liệu → mặt cắt, dùng
// chung cho cả tầng; vật liệu đã thuộc mặt cắt của mảnh khác (vật liệu dùng chung giữa các mảnh) thì nhân bản cho mảnh
// này, trong cùng một mảnh vẫn dùng chung bản nhân. Bản nhân nằm trên mesh của cây nên được huỷ cùng tầng.
export function applyCutaway(root, plane, claimed) {
  const clones = new Map();
  const own = (m) => {
    const prev = claimed.get(m);
    if (prev === undefined || prev === plane) {
      claimed.set(m, plane);
      m.clippingPlanes = [plane];
      return m;
    }
    let c = clones.get(m);
    if (!c) {
      c = m.clone();
      c.clippingPlanes = [plane];
      claimed.set(c, plane);
      clones.set(m, c);
    }
    return c;
  };
  root.traverse((o) => {
    if (o.isSprite || !o.material) return; // biển chữ luôn hiện đủ
    o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material);
  });
}
