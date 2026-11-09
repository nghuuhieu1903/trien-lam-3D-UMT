import { getStore, json, requireAdmin, route } from '@/lib/server/http.js';

export const POST = route(async (request, context) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const { name } = await context.params;
  return json(await getStore().restoreBackup(name));
});
