import { getStore, json, readObjectBody, requireAdmin, requireRevision, route } from '@/lib/server/http.js';
import { publishDraft } from '@/lib/server/publish.js';

export const POST = route(async (request) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  // Thân request không bắt buộc; có `revision` thì phải trùng bản nháp hiện tại.
  const body = await readObjectBody(request, 8 * 1024, { optional: true });
  const revision = body.revision === undefined ? undefined : requireRevision(body);
  return json(await publishDraft(getStore(), { revision }));
});
