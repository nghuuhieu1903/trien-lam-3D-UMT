// Nạp mảnh trong trang quản trị chỉ để đọc số liệu (collider, walkable…), dựng xong giải phóng ngay.
import { countTriangles } from '../rooms/contract.js';
import { createRoomCtx } from '../rooms/ctx.js';
import { disposeTree } from '../rooms/dispose.js';
import { applyOverride, instantiatePiece, loadPiece, shellUrl } from '../rooms/loader.js';

// texture bề mặt dùng chung (lib/rooms/surfaces.js) được giữ lại
export const disposeGroup = disposeTree;

// Vật cản (toạ độ thế giới, đã nhân shellScale) của khung tầng dựng với chỉnh sửa sảnh `override` (standee có chân đế).
export function shellColliders(THREE, piece, override, shellScale = 1) {
  const inst = instantiatePiece(THREE, { ...createRoomCtx(THREE), shellScale }, applyOverride(piece, override, { isShell: true }), { id: piece.meta?.id });
  const tris = countTriangles(inst.group);
  disposeGroup(inst.group);
  if (inst.isPlaceholder) return { ok: false, errors: inst.errors };
  return { ok: true, meta: inst.meta, tris, obstacles: (inst.colliders || []).map((c) => ({ x: c.x, z: c.z, w: c.w, d: c.d, rot: c.rot || 0 })) };
}

// Khung tầng chỉ dựng để đọc collider rồi bỏ ngay (kèm chỉnh sửa sảnh trong bản nháp nếu có).
// Tầng chưa có file khung tầng thì ok: false.
export async function loadShell(floor, shellScale, override) {
  try {
    const piece = await loadPiece(shellUrl(floor.shell || floor.id), { isShell: true });
    if (!piece.ok) return { ok: false, errors: piece.errors };
    const THREE = await import('three');
    const built = shellColliders(THREE, piece, override, shellScale);
    if (!built.ok) return built;
    return {
      ok: true,
      walkable: (built.meta.walkable || []).map(([x, z]) => [x * shellScale, z * shellScale]),
      elevators: (built.meta.elevators || []).map((e) => ({ x: e.x * shellScale, z: e.z * shellScale, rot: e.rot || 0 })),
      obstacles: built.obstacles,
    };
  } catch (e) {
    return { ok: false, errors: [e.message] };
  }
}

// Khoá nạp mảnh của màn "Gắn khung tranh": chỉ phụ thuộc tầng, mảnh đang chọn và override ĐÃ LƯU của mảnh đó,
// để upload ảnh / lưu chú thích (đổi boot.images) không nạp lại và xoá chỉnh sửa khung chưa lưu.
export function pieceLoadKey({ floorId, sel, layout, isShell }) {
  const override = isShell ? layout?.shellOverrides?.[floorId] : layout?.roomOverrides?.[sel];
  return `${floorId}|${sel}|${JSON.stringify(override ?? null)}`;
}

// Đổi Tầng / Khu vực chỉ làm mất chỉnh sửa metadata ảnh và chỉnh khung chưa lưu;
// `frames` (gán ảnh) là từ điển toàn cục, không bị reset nên không tính.
export const switchLosesEdits = ({ metaDirty, layoutFrameDirty }) => Boolean(metaDirty || layoutFrameDirty);
