// Danh sách mảnh có trong public/: phòng (public/rooms/<id>.js, bỏ file bắt đầu bằng _) và khung tầng
// (public/floors/<id>/shell.js). Dùng cho /api/rooms và để bỏ chỉnh sửa của phòng không còn file khi lưu nháp.
import { access, readdir } from 'node:fs/promises';
import path from 'node:path';

const byNatural = (a, b) => a.localeCompare(b, 'en', { numeric: true });

async function entries(dir) {
  try {
    return await readdir(dir, { withFileTypes: true });
  } catch (e) {
    if (e.code === 'ENOENT') return [];
    throw e;
  }
}

async function hasFile(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

export async function listPieces(publicDir = path.join(process.cwd(), 'public')) {
  const rooms = (await entries(path.join(publicDir, 'rooms')))
    .filter((e) => e.isFile() && e.name.endsWith('.js') && !e.name.startsWith('_'))
    .map((e) => ({ id: e.name.slice(0, -3), file: e.name }))
    .sort((a, b) => byNatural(a.id, b.id));

  const floorsDir = path.join(publicDir, 'floors');
  const shells = [];
  for (const e of await entries(floorsDir)) {
    if (e.isDirectory() && (await hasFile(path.join(floorsDir, e.name, 'shell.js')))) shells.push(e.name);
  }
  return { rooms, shells: shells.sort(byNatural) };
}
