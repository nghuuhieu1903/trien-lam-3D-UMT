import { normalizeExhibits } from '@/lib/data/schema.js';
import { getStore, isPlainObject, json, readObjectBody, requireAdmin, requireRevision, route } from '@/lib/server/http.js';

export const PUT = route(async (request) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const body = await readObjectBody(request, 2 * 1024 * 1024);
  const expectedRevision = requireRevision(body);
  if (!isPlainObject(body.frames)) return json({ error: 'Thiếu frames' }, 400);

  const { revision } = await getStore().writeJson('exhibits', normalizeExhibits(body), { expectedRevision });
  return json({ revision });
});
