import { json, requireAdmin, route } from '@/lib/server/http.js';
import { listPieces } from '@/lib/server/pieces.js';

export const dynamic = 'force-dynamic';

export const GET = route(async (request) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  return json(await listPieces());
});
