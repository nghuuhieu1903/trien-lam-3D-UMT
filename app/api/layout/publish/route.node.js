import { normalizeLayout, normalizeSite } from '@/lib/data/schema.js';
import { getStore, json, requireAdmin, route } from '@/lib/server/http.js';
import { HttpError } from '@/lib/server/store.js';

export const POST = route(async (request) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const store = getStore();
  // Giữ khoá của bản nháp suốt quá trình để site.json và layout.json luôn cùng một bản nháp.
  const result = await store.withLock('layout.draft', async () => {
    const draft = await store.readJson('layout.draft');
    if (!draft) throw new HttpError(400, 'Chưa có bản nháp');
    const site = await store.writeJson('site', normalizeSite(draft.site));
    const layout = await store.writeJson('layout', normalizeLayout(draft.layout));
    return { siteRevision: site.revision, layoutRevision: layout.revision };
  });
  return json(result);
});
