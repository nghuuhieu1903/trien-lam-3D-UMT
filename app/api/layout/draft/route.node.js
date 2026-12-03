import { findInvalidId, findInvalidOverrides, normalizeLayout, normalizeSite } from '@/lib/data/schema.js';
import { getStore, isPlainObject, json, readObjectBody, requireAdmin, requireRevision, route } from '@/lib/server/http.js';
import { listPieces } from '@/lib/server/pieces.js';

export const dynamic = 'force-dynamic';

export const GET = route(async (request) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const store = getStore();
  const draft = await store.readJson('layout.draft');
  if (draft) return json({ ...draft, site: normalizeSite(draft.site), layout: normalizeLayout(draft.layout) });
  const [site, layout] = await Promise.all([store.readJson('site'), store.readJson('layout')]);
  return json({ revision: 0, site: normalizeSite(site), layout: normalizeLayout(layout) });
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

  // Kiểm tra trên dữ liệu thô: normalize sẽ âm thầm bỏ mục xấu và admin không biết.
  const invalid = findInvalidId(body.site, body.layout) ?? findInvalidOverrides(body.layout);
  if (invalid) return json({ error: invalid }, 400);

  // Chỉnh sửa của phòng không còn file trong public/rooms bị bỏ âm thầm.
  const rooms = (await listPieces()).rooms.map((r) => r.id);
  const draft = { site: normalizeSite(body.site), layout: normalizeLayout(body.layout, { rooms }) };
  const { revision } = await getStore().writeJson('layout.draft', draft, { expectedRevision });
  return json({ revision });
});
