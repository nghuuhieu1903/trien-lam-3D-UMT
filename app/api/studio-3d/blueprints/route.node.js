import path from 'node:path';
import { getStore, json, requireAdmin, route } from '@/lib/server/http.js';
import { listBlueprintJobs } from '@/lib/server/studio3d.js';

export const dynamic = 'force-dynamic';

export const GET = route(async (request) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const store = getStore();
  const jobs = await listBlueprintJobs(path.dirname(store.dataDir));
  return json({ jobs });
});
