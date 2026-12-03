import { readdir, stat } from 'node:fs/promises';
import path from 'node:path';
import { buildDashboardSummary, moderateImageComment } from '../../../../lib/data/engagement.js';
import { getStore, json, readObjectBody, requireAdmin, route } from '../../../../lib/server/http.js';

export const dynamic = 'force-dynamic';

async function getDirSize(dirPath, recursive = true) {
  let total = 0;
  try {
    const entries = await readdir(dirPath, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dirPath, entry.name);
      if (entry.isFile()) {
        const s = await stat(fullPath).catch(() => null);
        if (s) total += s.size;
      } else if (entry.isDirectory() && recursive) {
        total += await getDirSize(fullPath, true);
      }
    }
  } catch {
    // Bỏ qua nếu thư mục chưa được tạo hoặc không truy cập được
  }
  return total;
}

export const GET = route(async (request) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const store = getStore();
  const [analytics, engagement, images, exhibits, layout] = await Promise.all([
    store.readJson('analytics'),
    store.readJson('engagement'),
    store.readJson('images'),
    store.readJson('exhibits'),
    store.readJson('layout'),
  ]);

  const [uploadsBytes, backupsBytes, dataBytes] = await Promise.all([
    getDirSize(store.uploadsDir, true),
    getDirSize(path.join(store.dataDir, 'backups'), true),
    getDirSize(store.dataDir, false),
  ]);

  const totalBytes = uploadsBytes + backupsBytes + dataBytes;
  const storageBytes = { totalBytes, uploadsBytes, dataBytes, backupsBytes };

  const summary = buildDashboardSummary({
    analytics,
    engagement,
    images,
    exhibits,
    layout,
    storageBytes,
  });

  return json(summary);
});

export const PATCH = route(async (request) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const body = await readObjectBody(request, 16 * 1024);
  const { action, imageId, commentId } = body;

  const store = getStore();
  await store.update('engagement', (cur) => {
    const { next } = moderateImageComment(cur, { action, imageId, commentId });
    return next;
  });

  return json({ ok: true });
});
