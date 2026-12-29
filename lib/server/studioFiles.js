// Phục vụ tệp do "Dựng 3D từ ảnh" ghi vào public/ khi server đang chạy.
// `next start` chỉ quét public/ lúc khởi động nên tệp sinh sau đó bị 404. Route gọi hàm này chỉ chạy khi Next
// không thấy tệp tĩnh; sau lần khởi động kế tiếp Next lại tự phục vụ trực tiếp.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { json } from './http.js';

const ROOM = /^rooms\/[A-Za-z0-9_-]+\.js$/;
const PANO = /^panos\/(?:[A-Za-z0-9_-]+\/(?:pano_[frblud]|thumb)|plan-[A-Za-z0-9_-]+)\.jpg$/;

// Giữ cùng Cache-Control với tệp tĩnh: phòng như mặc định của Next, ảnh như /panos/* trong next.config.mjs.
const TYPES = [
  [ROOM, 'text/javascript; charset=utf-8', 'public, max-age=0'],
  [PANO, 'image/jpeg', 'public, max-age=604800, stale-while-revalidate=86400'],
];

const notFound = () => json({ error: 'Không tìm thấy tệp' }, 404);

export async function serveStudioFile(parts, publicDir = path.join(process.cwd(), 'public')) {
  const rel = parts.join('/');
  const type = TYPES.find(([re]) => re.test(rel));
  if (!type) return notFound();
  let buf;
  try {
    buf = await readFile(path.join(publicDir, rel));
  } catch (e) {
    if (e.code === 'ENOENT') return notFound();
    throw e;
  }
  return new Response(buf, {
    headers: { 'Content-Type': type[1], 'Cache-Control': type[2], 'X-Content-Type-Options': 'nosniff' },
  });
}
