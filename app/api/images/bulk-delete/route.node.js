import { getStore, json, readObjectBody, requireAdmin, route } from '@/lib/server/http.js';
import { IMAGE_ID_RE, removeImagePair } from '@/lib/server/images.js';
import { HttpError } from '@/lib/server/store.js';

const MAX_BULK_IDS = 500;

export const POST = route(async (request) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const body = await readObjectBody(request, 128 * 1024);
  if (!Array.isArray(body.ids) || body.ids.length < 1 || body.ids.length > MAX_BULK_IDS) {
    throw new HttpError(400, 'Danh sách mã ảnh không hợp lệ');
  }
  const uniqueIds = [...new Set(body.ids)];
  if (!uniqueIds.every((id) => typeof id === 'string' && IMAGE_ID_RE.test(id))) {
    throw new HttpError(400, 'Danh sách mã ảnh không hợp lệ');
  }

  const store = getStore();
  let deletedIds = [];
  const { revision } = await store.update('images', (cur) => {
    const existing = cur?.items ?? {};
    deletedIds = uniqueIds.filter((id) => Object.hasOwn(existing, id));
    if (deletedIds.length === 0) return cur;
    const items = { ...existing };
    for (const id of deletedIds) delete items[id];
    return { ...cur, items };
  });

  await Promise.all(deletedIds.map((id) => removeImagePair(store.uploadsDir, id)));
  return json({ ok: true, deletedIds, deletedCount: deletedIds.length, revision });
});
