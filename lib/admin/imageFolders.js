// Thư mục ảnh theo từng phòng / sảnh tầng trong Kho ảnh.
// Khoá thư mục trùng khoá khu vực treo ảnh trong exhibits.frames: mã phòng (vd `coffee1`) hoặc `shell-<tầng>`.
// Thuần (không React, không fetch) để test được.
import { safeImageFolder } from '../data/schema.js';

export const FOLDER_ALL = '__all__';
export const FOLDER_UNFILED = '__unfiled__';

const has = (o, k) => o != null && typeof o === 'object' && Object.prototype.hasOwnProperty.call(o, k);

/**
 * Cây thư mục theo tầng: [{ floorId, floorName, folders: [{ key, label, kind }] }].
 * site.floors: [{ id, name }], layout.floors[floorId].rooms: [{ id }].
 * roomNames: { [roomId]: 'Tên hiển thị' }.
 */
export function buildFolderTree(site, layout, roomNames = {}) {
  const floors = Array.isArray(site?.floors) ? site.floors : [];
  const tree = [];
  const seen = new Set();
  for (const f of floors) {
    if (!f || typeof f.id !== 'string' || !f.id) continue;
    const floorName = typeof f.name === 'string' && f.name.trim() ? f.name.trim() : `Tầng ${f.id}`;
    const folders = [];
    const shellKey = safeImageFolder(`shell-${f.id}`);
    if (shellKey && !seen.has(shellKey)) {
      seen.add(shellKey);
      folders.push({ key: shellKey, label: `Sảnh – ${floorName}`, kind: 'shell' });
    }
    const rooms = Array.isArray(layout?.floors?.[f.id]?.rooms) ? layout.floors[f.id].rooms : [];
    for (const r of rooms) {
      const key = safeImageFolder(r?.id);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      const name = has(roomNames, key) ? roomNames[key] : key;
      folders.push({ key, label: name === key ? key : `${name} (${key})`, kind: 'room' });
    }
    tree.push({ floorId: f.id, floorName, folders });
  }
  return tree;
}

/** Map khoá thư mục -> nhãn, gồm cả thư mục lạ (phòng đã bị gỡ khỏi bố cục). */
export function folderLabels(tree) {
  const map = {};
  for (const fl of tree || []) for (const fo of fl.folders) map[fo.key] = fo.label;
  return map;
}

/** Khu vực đầu tiên đang treo ảnh (theo exhibits.frames), hoặc ''. */
export function firstHungArea(exhibits, imageId) {
  const frames = exhibits?.frames;
  if (!frames || typeof frames !== 'object') return '';
  for (const [area, byFrame] of Object.entries(frames)) {
    if (!byFrame || typeof byFrame !== 'object') continue;
    for (const entry of Object.values(byFrame)) {
      if (entry?.imageId === imageId) return safeImageFolder(area);
    }
  }
  return '';
}

/**
 * Thư mục hiệu lực của ảnh: thư mục đã gán tay; nếu chưa gán thì tự xếp theo khu vực đang treo.
 * Trả { key, auto } — key '' là chưa phân loại.
 */
export function effectiveFolder(imageId, image, exhibits) {
  const explicit = safeImageFolder(image?.folder);
  if (explicit) return { key: explicit, auto: false };
  const hung = firstHungArea(exhibits, imageId);
  return hung ? { key: hung, auto: true } : { key: '', auto: false };
}

/** Đếm số ảnh theo thư mục hiệu lực: { [key]: n }, khoá '' = chưa phân loại. */
export function countByFolder(entries, exhibits) {
  const counts = {};
  for (const [id, img] of entries || []) {
    const { key } = effectiveFolder(id, img, exhibits);
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

/** Ảnh có thuộc bộ lọc thư mục đang chọn không. */
export function matchesFolder(filter, imageId, image, exhibits) {
  if (!filter || filter === FOLDER_ALL) return true;
  const { key } = effectiveFolder(imageId, image, exhibits);
  if (filter === FOLDER_UNFILED) return key === '';
  return key === filter;
}

/** Thư mục gán cho ảnh mới tải lên khi đang mở một bộ lọc thư mục. */
export function uploadFolderFor(filter) {
  if (!filter || filter === FOLDER_ALL || filter === FOLDER_UNFILED) return '';
  return safeImageFolder(filter);
}
