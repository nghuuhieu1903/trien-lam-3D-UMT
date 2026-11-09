import { normalizeLayout, normalizeSite } from '@/lib/data/schema.js';
import { getStore, isPlainObject, json, readObjectBody, requireAdmin, requireRevision, route } from '@/lib/server/http.js';

export const dynamic = 'force-dynamic';

export const GET = route(async (request) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const store = getStore();
  const draft = await store.readJson('layout.draft');
  if (draft) return json(draft);
  const [site, layout] = await Promise.all([store.readJson('site'), store.readJson('layout')]);
  return json({ revision: 0, site, layout });
});

export const PUT = route(async (request) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const body = await readObjectBody(request, 2 * 1024 * 1024);
  const expectedRevision = requireRevision(body);
  // Thiếu danh sách tầng thì từ chối, tránh xuất bản nhầm một bố cục rỗng.
  if (!isPlainObject(body.site) || !Array.isArray(body.site.floors) || !isPlainObject(body.layout) || !isPlainObject(body.layout.floors)) {
    return json({ error: 'Thiếu site hoặc layout' }, 400);
  }

  const draft = { site: normalizeSite(body.site), layout: normalizeLayout(body.layout) };
  const { revision } = await getStore().writeJson('layout.draft', draft, { expectedRevision });
  return json({ revision });
});
