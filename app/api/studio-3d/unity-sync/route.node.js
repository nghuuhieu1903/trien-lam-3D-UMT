import path from 'node:path';
import { ID_RE } from '@/lib/data/schema.js';
import { getStore, json, readBody, requireAdmin, route } from '@/lib/server/http.js';
import { markBlueprintUnitySynced, writeUnitySyncBundle } from '@/lib/server/studio3d.js';

export const dynamic = 'force-dynamic';

const MAX_BODY = 35 * 1024 * 1024;

export const POST = route(async (request) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const bytes = await readBody(request, MAX_BODY);
  let body;
  try {
    body = JSON.parse(bytes.toString('utf8'));
  } catch {
    return json({ error: 'Dữ liệu JSON không hợp lệ' }, 400);
  }

  const roomId = typeof body?.roomId === 'string' ? body.roomId.trim() : '';
  if (!roomId || !ID_RE.test(roomId)) return json({ error: 'Mã phòng không hợp lệ' }, 400);

  const floorId = typeof body?.floorId === 'string' && ID_RE.test(body.floorId.trim()) ? body.floorId.trim() : '1';
  const glbBase64 = typeof body?.glbBase64 === 'string' ? body.glbBase64 : '';
  if (!glbBase64) return json({ error: 'Thiếu dữ liệu file .glb' }, 400);

  const glbBuffer = Buffer.from(glbBase64, 'base64');
  const res = await writeUnitySyncBundle({
    projectRoot: process.cwd(),
    roomId,
    floorId,
    glbBuffer,
    manifest: body?.manifest && typeof body.manifest === 'object' ? body.manifest : { id: roomId },
    placement: body?.placement && typeof body.placement === 'object' ? body.placement : { x: 0, z: 0, rot: 0 },
    unityProjectPath: typeof body?.unityProjectPath === 'string' ? body.unityProjectPath : '',
    triggerFilename: 'umt-auto-sync-trigger.json',
    projectSlug: 'umt-virtual-tour',
  });

  const store = getStore();
  await markBlueprintUnitySynced(path.dirname(store.dataDir), roomId);
  return json(res);
});
