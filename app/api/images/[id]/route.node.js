import { normalizeImages } from '@/lib/data/schema.js';
import { getStore, json, readObjectBody, requireAdmin, route } from '@/lib/server/http.js';
import { IMAGE_ID_RE, removeImagePair } from '@/lib/server/images.js';
import { HttpError } from '@/lib/server/store.js';

const notFound = () => new HttpError(404, 'Không tìm thấy ảnh');
const TEXT_FIELDS = ['title', 'tag', 'caption', 'description', 'credit', 'achievement', 'author', 'year', 'link', 'folder'];

async function imageId(context) {
  const { id } = await context.params;
  if (!IMAGE_ID_RE.test(id)) throw notFound();
  return id;
}

export const PUT = route(async (request, context) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const id = await imageId(context);
  const body = await readObjectBody(request, 64 * 1024);

  const store = getStore();
  const { revision, data } = await store.update('images', (cur) => {
    if (!cur?.items || !Object.hasOwn(cur.items, id)) throw notFound();
    const merged = { ...cur.items[id] };
    for (const field of TEXT_FIELDS) {
      if (typeof body[field] === 'string') merged[field] = body[field];
    }
    const { items } = normalizeImages({ items: { [id]: merged } });
    return { ...cur, items: { ...cur.items, [id]: items[id] } };
  });
  return json({ image: data.items[id], revision });
});

export const DELETE = route(async (request, context) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const id = await imageId(context);

  const store = getStore();
  const { revision } = await store.update('images', (cur) => {
    if (!cur?.items || !Object.hasOwn(cur.items, id)) throw notFound();
    const items = { ...cur.items };
    delete items[id];
    return { ...cur, items };
  });
  await removeImagePair(store.uploadsDir, id);
  return json({ ok: true, revision });
});
