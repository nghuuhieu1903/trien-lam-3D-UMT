import { access, readdir } from 'node:fs/promises';
import path from 'node:path';
import { json, requireAdmin, route } from '@/lib/server/http.js';

export const dynamic = 'force-dynamic';

const byNatural = (a, b) => a.localeCompare(b, 'en', { numeric: true });

async function entries(dir) {
  try {
    return await readdir(dir, { withFileTypes: true });
  } catch (e) {
    if (e.code === 'ENOENT') return [];
    throw e;
  }
}

async function hasFile(p) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

export const GET = route(async (request) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const publicDir = path.join(process.cwd(), 'public');
  const rooms = (await entries(path.join(publicDir, 'rooms')))
    .filter((e) => e.isFile() && e.name.endsWith('.js') && !e.name.startsWith('_'))
    .map((e) => ({ id: e.name.slice(0, -3), file: e.name }))
    .sort((a, b) => byNatural(a.id, b.id));

  const floorsDir = path.join(publicDir, 'floors');
  const shells = [];
  for (const e of await entries(floorsDir)) {
    if (e.isDirectory() && (await hasFile(path.join(floorsDir, e.name, 'shell.js')))) shells.push(e.name);
  }
  return json({ rooms, shells: shells.sort(byNatural) });
});
