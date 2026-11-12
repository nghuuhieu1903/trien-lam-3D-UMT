// Nạp mảnh trong trang quản trị chỉ để đọc số liệu (collider, walkable…), dựng xong giải phóng ngay.
import { createRoomCtx } from '../rooms/ctx.js';
import { instantiatePiece, loadPiece, shellUrl } from '../rooms/loader.js';

export function disposeGroup(group) {
  group.traverse((o) => {
    o.geometry?.dispose?.();
    const m = o.material;
    (Array.isArray(m) ? m : m ? [m] : []).forEach((mm) => {
      mm.map?.dispose?.();
      mm.gradientMap?.dispose?.();
      mm.dispose?.();
    });
  });
}

// Khung tầng chỉ dựng để đọc collider rồi bỏ ngay. Tầng chưa có file khung tầng thì ok: false.
export async function loadShell(floor, shellScale) {
  try {
    const piece = await loadPiece(shellUrl(floor.shell || floor.id), { isShell: true });
    if (!piece.ok) return { ok: false, errors: piece.errors };
    const THREE = await import('three');
    const ctx = { ...createRoomCtx(THREE), shellScale };
    const inst = instantiatePiece(THREE, ctx, piece, { id: floor.shell });
    disposeGroup(inst.group);
    if (inst.isPlaceholder) return { ok: false, errors: inst.errors };
    return {
      ok: true,
      walkable: (inst.meta.walkable || []).map(([x, z]) => [x * shellScale, z * shellScale]),
      elevators: (inst.meta.elevators || []).map((e) => ({ x: e.x * shellScale, z: e.z * shellScale, rot: e.rot || 0 })),
      obstacles: (inst.colliders || []).map((c) => ({ x: c.x, z: c.z, w: c.w, d: c.d, rot: c.rot || 0 })),
    };
  } catch (e) {
    return { ok: false, errors: [e.message] };
  }
}
