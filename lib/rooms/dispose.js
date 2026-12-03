// Giải phóng bộ nhớ đồ hoạ của cây đối tượng đã gỡ khỏi cảnh: lưới, khung xương, vật liệu và mọi texture riêng của
// vật liệu (canvas biển, ảnh…). Texture bề mặt dùng chung (userData.shared, lib/rooms/surfaces.js) thì giữ – các
// tầng / phòng khác còn dùng.

export function disposeMaterial(m) {
  if (!m) return;
  for (const v of Object.values(m)) if (v?.isTexture && !v.userData?.shared) v.dispose();
  m.dispose?.();
}

export function disposeTree(root) {
  if (!root) return;
  if (root.userData) root.userData.disposed = true;
  root.traverse((o) => {
    if (o.userData) o.userData.disposed = true;
    o.geometry?.dispose?.();
    o.skeleton?.dispose?.();
    (Array.isArray(o.material) ? o.material : o.material ? [o.material] : []).forEach(disposeMaterial);
  });
}
