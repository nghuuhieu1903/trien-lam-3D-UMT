// Kiểm tra ngân sách tam giác của file .glb trên trình duyệt trước khi upload lên /api/assets.
import { countTriangles, LIMITS } from '../rooms/contract.js';
import { disposeTree } from '../rooms/dispose.js';

export const MAX_PROP_TRIS = 15000;
export const MAX_GLB_BYTES = 16 * 1024 * 1024;

export function checkGlbBudget(tris, { baseTris = 0, otherPropsTris = 0, maxRoomTris = LIMITS.maxTriangles } = {}) {
  if (tris > MAX_PROP_TRIS) {
    return {
      ok: false,
      tris,
      error: `Mô hình có ${tris} tam giác – vượt giới hạn ${MAX_PROP_TRIS} tam giác cho mỗi đạo cụ.`,
    };
  }
  const estimatedTotal = baseTris + otherPropsTris + tris;
  if (estimatedTotal > maxRoomTris) {
    return {
      ok: false,
      tris,
      estimatedTotal,
      error: `Mô hình có ${tris} tam giác, làm tổng phòng ước tính ${estimatedTotal} tam giác vượt giới hạn ${maxRoomTris}.`,
    };
  }
  return { ok: true, tris, estimatedTotal };
}

export async function inspectGlbFile(file, budgetOpts = {}, deps = null) {
  if (!file || typeof file.arrayBuffer !== 'function') {
    return { ok: false, error: 'Chưa chọn file .glb hợp lệ.' };
  }
  if (typeof file.size === 'number' && file.size > MAX_GLB_BYTES) {
    return { ok: false, error: 'File .glb vượt quá giới hạn 16 MB.' };
  }

  let parsed = null;
  try {
    const loaderMod = deps?.GLTFLoader
      ? { GLTFLoader: deps.GLTFLoader }
      : await import('three/examples/jsm/loaders/GLTFLoader.js');
    const meshoptMod = deps?.MeshoptDecoder !== undefined
      ? { MeshoptDecoder: deps.MeshoptDecoder }
      : await import('three/examples/jsm/libs/meshopt_decoder.module.js');

    const loader = new loaderMod.GLTFLoader();
    if (meshoptMod.MeshoptDecoder && typeof loader.setMeshoptDecoder === 'function') {
      loader.setMeshoptDecoder(meshoptMod.MeshoptDecoder);
    }

    const buf = await file.arrayBuffer();
    parsed = await new Promise((resolve, reject) => {
      loader.parse(buf, '', resolve, reject);
    });
    if (!parsed?.scene) {
      return { ok: false, error: 'File .glb không có cảnh 3D hợp lệ.' };
    }
    const tris = countTriangles(parsed.scene);
    return checkGlbBudget(tris, budgetOpts);
  } catch {
    return { ok: false, error: 'Không đọc được file .glb hợp lệ.' };
  } finally {
    if (parsed?.scene) disposeTree(parsed.scene);
  }
}
