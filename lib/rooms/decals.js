// Chống z-fighting cho các tấm mỏng nằm sát sàn (thảm, vòng, mảng terrazzo, decal…): chỉ cách sàn 1–2 cm nên ở xa,
// độ sâu không phân biệt nổi → vệt xoáy loang lổ. Tấm như vậy được vẽ với polygonOffset (kéo về phía camera) trên
// một bản sao vật liệu (không động vào vật liệu dùng chung với vật khác, kể cả chính mặt sàn).
// Không import three: dùng lớp Box3 / Matrix4 sẵn có trên chính đối tượng.

export const DECAL_MAX_THICK = 0.04; // dày tối đa (m) để tính là tấm phẳng
export const DECAL_MAX_LIFT = 0.06; // đáy cao tối đa (m) so với sàn của mảnh
export const DECAL_MIN_LIFT = 0.001; // đáy phải cao hơn sàn (y = 0): chính mặt sàn không tính
export const DECAL_OFFSET = Object.freeze({ factor: -1, units: -4 });

// Tấm phẳng sát sàn theo hộp bao (toạ độ của mảnh): dày ≤ DECAL_MAX_THICK, đáy trong (MIN_LIFT, MAX_LIFT].
export function isFloorDecalBox(box) {
  if (!box || box.isEmpty?.()) return false;
  const thick = box.max.y - box.min.y;
  return thick <= DECAL_MAX_THICK && box.min.y > DECAL_MIN_LIFT && box.min.y <= DECAL_MAX_LIFT;
}

// Gắn polygonOffset cho mọi tấm phẳng sát sàn trong root (mảnh phòng / khung tầng, gốc ở mặt sàn). -> số mesh đã sửa
export function markFloorDecals(root) {
  root.updateWorldMatrix(true, true);
  const toRoot = root.matrixWorld.clone().invert();
  const clones = new Map();
  let n = 0;
  root.traverse((o) => {
    if (!o.isMesh || !o.geometry?.attributes?.position || !o.material) return;
    let box;
    if (o.isInstancedMesh) {
      o.computeBoundingBox();
      box = o.boundingBox.clone();
    } else {
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      box = o.geometry.boundingBox.clone();
    }
    box.applyMatrix4(toRoot.clone().multiply(o.matrixWorld));
    if (!isFloorDecalBox(box)) return;
    const own = (m) => {
      if (!m || m.polygonOffset) return m;
      let c = clones.get(m);
      if (!c) {
        c = m.clone();
        c.polygonOffset = true;
        c.polygonOffsetFactor = DECAL_OFFSET.factor;
        c.polygonOffsetUnits = DECAL_OFFSET.units;
        clones.set(m, c);
      }
      return c;
    };
    o.material = Array.isArray(o.material) ? o.material.map(own) : own(o.material);
    n++;
  });
  return n;
}
