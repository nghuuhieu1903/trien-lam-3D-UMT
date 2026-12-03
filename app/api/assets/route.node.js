import { newAssetId, saveAsset, sniffAssetType } from '@/lib/server/assets.js';
import { getStore, json, readBody, requireAdmin, route } from '@/lib/server/http.js';

const MAX_ASSET = 16 * 1024 * 1024;
const MAX_BODY = MAX_ASSET + 128 * 1024;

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

  const file = form.get('file');
  if (!isFile(file)) return json({ error: 'Thiếu file tài nguyên' }, 400);
  if (file.size > MAX_ASSET) return json({ error: 'File quá lớn (tối đa 16 MB)' }, 413);

  const buf = Buffer.from(await file.arrayBuffer());
  const ext = sniffAssetType(buf);
  if (!ext) return json({ error: 'File không phải .glb, .mp3, .ogg hoặc .wav hợp lệ' }, 415);

  const id = newAssetId();
  await saveAsset(getStore().uploadsDir, id, ext, buf);
  return json({ assetId: id, ext, url: `/uploads/assets/${id}.${ext}` });
});
