import { createHash } from 'node:crypto';
import { getStore, json, route } from '../../../lib/server/http.js';

export const dynamic = 'force-dynamic';

// Chỉ 4 file công khai; auth.json, bản nháp và backups không bao giờ qua đường này.
const PUBLIC_FILES = new Map([
  ['site.json', 'site'],
  ['layout.json', 'layout'],
  ['exhibits.json', 'exhibits'],
  ['images.json', 'images'],
]);

function etagMatches(headerValue, etag) {
  if (!headerValue) return false;
  const trimmed = headerValue.trim();
  if (trimmed === '*') return true;
  return trimmed
    .split(',')
    .map((part) => part.trim().replace(/^W\//i, ''))
    .some((token) => token === etag);
}

export const GET = route(async (request, context) => {
  const { name } = await context.params;
  const key = PUBLIC_FILES.get(name);
  if (!key) return json({ error: 'Không tìm thấy' }, 404);
  const data = await getStore().readJson(key);
  if (!data) return json({ error: 'Không tìm thấy' }, 404);

  const bodyText = JSON.stringify(data);
  const etag = `"${createHash('sha1').update(bodyText).digest('hex').slice(0, 20)}"`;
  const cacheControl = 'public, max-age=60';

  if (etagMatches(request?.headers?.get?.('if-none-match'), etag)) {
    return new Response(null, {
      status: 304,
      headers: { 'Cache-Control': cacheControl, ETag: etag },
    });
  }

  return new Response(bodyText, {
    status: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControl,
      ETag: etag,
    },
  });
});
