import { normalizeImages } from '@/lib/data/schema.js';
import { getStore, json, readBody, requireAdmin, route } from '@/lib/server/http.js';
import { newImageId, removeImagePair, saveImagePair, sniffImageType } from '@/lib/server/images.js';

const MAX_LARGE = 10 * 1024 * 1024;
const MAX_SMALL = 2 * 1024 * 1024;
const MAX_BODY = MAX_LARGE + MAX_SMALL + 128 * 1024;

// Multipart luôn đổi xuống dòng thành CRLF khi gửi; đổi lại để giữ đúng chuỗi người dùng nhập.
function textField(form, name) {
  const v = form.get(name);
  return typeof v === 'string' ? v.replace(/\r\n?/g, '\n') : '';
}

function sizeField(form, name) {
  const n = Number(form.get(name));
  return Number.isFinite(n) && n > 0 ? n : 0;
}

const isFile = (v) => v !== null && typeof v === 'object' && typeof v.arrayBuffer === 'function';

export const POST = route(async (request) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const bytes = await readBody(request, MAX_BODY);
  let form;
  try {
    form = await new Response(bytes, { headers: { 'Content-Type': request.headers.get('content-type') ?? '' } }).formData();
  } catch {
    return json({ error: 'Dữ liệu tải lên không hợp lệ' }, 400);
  }

  const largeFile = form.get('large');
  const smallFile = form.get('small');
  if (!isFile(largeFile) || !isFile(smallFile)) return json({ error: 'Thiếu file ảnh' }, 400);
  if (largeFile.size > MAX_LARGE || smallFile.size > MAX_SMALL) return json({ error: 'Ảnh quá lớn' }, 413);

  const large = Buffer.from(await largeFile.arrayBuffer());
  const small = Buffer.from(await smallFile.arrayBuffer());
  if (!sniffImageType(large) || !sniffImageType(small)) return json({ error: 'File không phải ảnh WebP, JPEG hoặc PNG' }, 415);

  const store = getStore();
  const id = newImageId();
  const { items } = normalizeImages({
    items: {
      [id]: {
        title: textField(form, 'title'),
        caption: textField(form, 'caption'),
        credit: textField(form, 'credit'),
        achievement: textField(form, 'achievement'),
        w: sizeField(form, 'w'),
        h: sizeField(form, 'h'),
        createdAt: new Date().toISOString(),
      },
    },
  });

  await saveImagePair(store.uploadsDir, id, large, small);
  try {
    const { revision } = await store.update('images', (cur) => ({
      ...cur,
      items: { ...cur?.items, [id]: items[id] },
    }));
    return json({ imageId: id, image: items[id], revision });
  } catch (e) {
    await removeImagePair(store.uploadsDir, id).catch(() => {});
    throw e;
  }
});
