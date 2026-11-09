import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { getStore, json, route } from '@/lib/server/http.js';
import { IMAGE_CONTENT_TYPES, IMAGE_FILE_RE, sniffImageType } from '@/lib/server/images.js';

export const dynamic = 'force-dynamic';

const notFound = () => json({ error: 'Không tìm thấy ảnh' }, 404);

export const GET = route(async (_request, context) => {
  const { name } = await context.params;
  if (!IMAGE_FILE_RE.test(name)) return notFound();

  let buf;
  try {
    buf = await readFile(path.join(getStore().uploadsDir, name));
  } catch (e) {
    if (e.code === 'ENOENT') return notFound();
    throw e;
  }
  // Loại ảnh lấy theo byte thật: tên luôn là .webp nhưng file có thể là JPEG hoặc PNG.
  const type = sniffImageType(buf);
  if (!type) return notFound();
  return new Response(buf, {
    headers: {
      'Content-Type': IMAGE_CONTENT_TYPES[type],
      'Cache-Control': 'public, max-age=31536000, immutable',
      'X-Content-Type-Options': 'nosniff',
    },
  });
});
