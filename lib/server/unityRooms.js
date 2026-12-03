// Quét thư mục public/models/rooms/*.glb, shells/*.glb và exterior/*.glb để biết mảnh nào đang có mô hình chỉnh tay từ Unity.
import { access, readdir, stat } from 'node:fs/promises';
import path from 'node:path';

const ID_RE = /^[A-Za-z0-9_-]+$/;
const byNatural = (a, b) => a.localeCompare(b, 'en', { numeric: true });

async function readValidRoomIds(publicDir) {
  let entries;
  try {
    entries = await readdir(path.join(publicDir, 'rooms'), { withFileTypes: true });
  } catch (e) {
    if (e.code === 'ENOENT') return null;
    throw e;
  }
  const set = new Set();
  for (const entry of entries) {
    if (entry.isFile() && entry.name.endsWith('.js')) {
      set.add(entry.name.slice(0, -3));
    }
  }
  return set;
}

async function readValidShellIds(publicDir) {
  const floorsDir = path.join(publicDir, 'floors');
  let entries;
  try {
    entries = await readdir(floorsDir, { withFileTypes: true });
  } catch (e) {
    if (e.code === 'ENOENT') return null;
    throw e;
  }
  const set = new Set();
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith('_')) continue;
    try {
      await access(path.join(floorsDir, entry.name, 'shell.js'));
      set.add(entry.name);
    } catch {
      // thư mục không có shell.js
    }
  }
  return set;
}

async function scanGlbDir(dir, urlPrefix, relPrefix, { kind, validIds = null, normalizeId = (id) => id, ignoredOut = [] } = {}) {
  let entries;
  try {
    entries = await readdir(dir, { withFileTypes: true });
  } catch (e) {
    if (e.code === 'ENOENT') return {};
    throw e;
  }

  const out = {};
  const glbFiles = entries
    .filter((e) => e.isFile() && e.name.toLowerCase().endsWith('.glb'))
    .sort((a, b) => byNatural(a.name, b.name));

  for (const entry of glbFiles) {
    const rawId = entry.name.slice(0, -4);
    if (!ID_RE.test(rawId)) continue;
    const id = normalizeId(rawId);
    if (!ID_RE.test(id)) continue;
    const fullPath = path.join(dir, entry.name);
    const st = await stat(fullPath);

    if (validIds && !validIds.has(id)) {
      ignoredOut.push({
        kind,
        id,
        file: `${relPrefix}/${entry.name}`,
        bytes: st.size,
        reason: `Không khớp mã ${kind === 'shell' ? 'tầng' : 'phòng'} nào trong dự án`,
      });
      continue;
    }

    out[id] = {
      id,
      url: `${urlPrefix}/${encodeURIComponent(rawId)}.glb?v=${Math.floor(st.mtimeMs)}`,
      file: `${relPrefix}/${entry.name}`,
      bytes: st.size,
      updatedAt: st.mtime.toISOString(),
    };
  }
  return out;
}

export async function listUnityRoomOverrides(publicDir = path.join(process.cwd(), 'public')) {
  const [validRoomIds, validShellIds] = await Promise.all([
    readValidRoomIds(publicDir),
    readValidShellIds(publicDir),
  ]);
  const ignored = [];

  const [overrides, shellOverrides, exteriorOverrides] = await Promise.all([
    scanGlbDir(path.join(publicDir, 'models', 'rooms'), '/models/rooms', 'public/models/rooms', {
      kind: 'room',
      validIds: validRoomIds,
      ignoredOut: ignored,
    }),
    scanGlbDir(path.join(publicDir, 'models', 'shells'), '/models/shells', 'public/models/shells', {
      kind: 'shell',
      validIds: validShellIds,
      normalizeId: (rawId) => rawId.replace(/^floor-/, '').replace(/-shell$/, ''),
      ignoredOut: ignored,
    }),
    scanGlbDir(path.join(publicDir, 'models', 'exterior'), '/models/exterior', 'public/models/exterior', {
      kind: 'exterior',
      ignoredOut: ignored,
    }),
  ]);

  return { overrides, shellOverrides, exteriorOverrides, ignored };
}
