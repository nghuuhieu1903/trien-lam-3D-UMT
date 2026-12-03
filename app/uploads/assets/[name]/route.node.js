import { createReadStream } from 'node:fs';
import { open } from 'node:fs/promises';
import path from 'node:path';
import { Readable } from 'node:stream';
import { ASSET_CONTENT_TYPES, ASSET_FILE_RE, parseByteRange, sniffAssetType } from '../../../../lib/server/assets.js';
import { getStore, json, route } from '../../../../lib/server/http.js';

export const dynamic = 'force-dynamic';

const notFound = () => json({ error: 'Không tìm thấy tài nguyên' }, 404);

export const GET = route(async (request, context) => {
  const { name } = await context.params;
  if (!ASSET_FILE_RE.test(name)) return notFound();

  const filePath = path.join(getStore().uploadsDir, 'assets', name);
  let fh;
  let size;
  let header;
  try {
    fh = await open(filePath, 'r');
    const st = await fh.stat();
    size = st.size;
    const headLen = Math.min(16, size);
    header = Buffer.allocUnsafe(headLen);
    if (headLen > 0) {
      const { bytesRead } = await fh.read(header, 0, headLen, 0);
      header = header.subarray(0, bytesRead);
    }
  } catch (e) {
    if (e.code === 'ENOENT') return notFound();
    throw e;
  } finally {
    await fh?.close().catch(() => {});
  }

  const type = sniffAssetType(header);
  if (!type) return notFound();

  const baseHeaders = {
    'Content-Type': ASSET_CONTENT_TYPES[type],
    'Cache-Control': 'public, max-age=31536000, immutable',
    'Accept-Ranges': 'bytes',
    'X-Content-Type-Options': 'nosniff',
  };

  const range = parseByteRange(request?.headers?.get?.('range'), size);
  if (range && !range.valid) {
    return new Response(null, {
      status: 416,
      headers: {
        ...baseHeaders,
        'Content-Range': `bytes */${size}`,
      },
    });
  }

  if (range && range.valid) {
    const length = range.end - range.start + 1;
    const stream = Readable.toWeb(createReadStream(filePath, { start: range.start, end: range.end }));
    return new Response(stream, {
      status: 206,
      headers: {
        ...baseHeaders,
        'Content-Range': `bytes ${range.start}-${range.end}/${size}`,
        'Content-Length': String(length),
      },
    });
  }

  const stream = Readable.toWeb(createReadStream(filePath));
  return new Response(stream, {
    status: 200,
    headers: {
      ...baseHeaders,
      'Content-Length': String(size),
    },
  });
});
