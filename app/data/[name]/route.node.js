import { getStore, json, route } from '@/lib/server/http.js';

export const dynamic = 'force-dynamic';

// Chỉ 4 file công khai; auth.json, bản nháp và backups không bao giờ qua đường này.
const PUBLIC_FILES = new Map([
  ['site.json', 'site'],
  ['layout.json', 'layout'],
  ['exhibits.json', 'exhibits'],
  ['images.json', 'images'],
]);

export const GET = route(async (_request, context) => {
  const { name } = await context.params;
  const key = PUBLIC_FILES.get(name);
  if (!key) return json({ error: 'Không tìm thấy' }, 404);
  const data = await getStore().readJson(key);
  if (!data) return json({ error: 'Không tìm thấy' }, 404);
  return json(data, 200, { 'Cache-Control': 'public, max-age=60' });
});
