import { getStore, json, requireAdmin, route } from '@/lib/server/http.js';

export const dynamic = 'force-dynamic';

export const GET = route(async (request) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const name = new URL(request.url).searchParams.get('name') ?? undefined;
  return json({ backups: await getStore().listBackups(name) });
});
