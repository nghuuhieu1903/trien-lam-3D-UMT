// Lưu dữ liệu bằng file JSON: ghi nguyên tử, sao lưu 10 bản, kiểm tra revision, ghi tuần tự theo từng file.
import { copyFile, mkdir, readFile, readdir, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const NAMES = new Set(['site', 'layout', 'layout.draft', 'exhibits', 'images', 'auth', 'analytics', 'engagement']);
const SEED_NAMES = ['site', 'layout', 'exhibits', 'images'];
const COMPACT_NAMES = new Set(['analytics', 'engagement']);
const KEEP_BACKUPS = 10;

// Tên bản sao lưu được phép liệt kê và khôi phục: không có auth, không có ký tự đường dẫn.
const BACKUP_RE = /^(site|layout\.draft|layout|exhibits|images)-(\d{14})\.json$/;
const ANY_BACKUP_RE = /^(site|layout\.draft|layout|exhibits|images|auth)-(\d{14})\.json$/;

export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export class ConflictError extends HttpError {
  constructor() {
    super(409, 'Có người vừa sửa, tải lại để xem');
  }
}

const isBusy = (e) => e?.code === 'EPERM' || e?.code === 'EBUSY' || e?.code === 'EACCES';

// Trên Windows, đổi tên hoặc đọc file có thể lỗi tạm thời khi tiến trình khác đang mở file đó.
async function retryBusy(fn) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn();
    } catch (e) {
      if (!isBusy(e) || attempt >= 8) throw e;
      await new Promise((r) => setTimeout(r, 15 * (attempt + 1)));
    }
  }
}

function assertName(name) {
  if (!NAMES.has(name)) throw new HttpError(400, 'Tên dữ liệu không hợp lệ');
}

const pad = (n, len = 2) => String(n).padStart(len, '0');

// yyyyMMddHHmmss theo giờ UTC, kể cả khi cộng thêm giây để không trùng tên.
function formatStamp(ms) {
  const d = new Date(ms);
  return `${pad(d.getUTCFullYear(), 4)}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}`;
}

function parseStamp(stamp) {
  return Date.UTC(+stamp.slice(0, 4), +stamp.slice(4, 6) - 1, +stamp.slice(6, 8), +stamp.slice(8, 10), +stamp.slice(10, 12), +stamp.slice(12, 14));
}

export function createStore(rootDir, { seedDir = path.resolve(process.cwd(), 'storage-seed') } = {}) {
  const root = path.resolve(rootDir);
  const dataDir = path.join(root, 'data');
  const uploadsDir = path.join(root, 'uploads');
  const backupsDir = path.join(dataDir, 'backups');
  const fileOf = (name) => path.join(dataDir, `${name}.json`);

  let tmpCounter = 0;
  let seeded = null;
  const locks = new Map();
  const cache = new Map();

  function ensureSeeded() {
    if (!seeded) {
      seeded = seed().catch((e) => {
        seeded = null;
        throw e;
      });
    }
    return seeded;
  }

  async function seed() {
    await mkdir(backupsDir, { recursive: true });
    await mkdir(uploadsDir, { recursive: true });
    for (const name of SEED_NAMES) {
      try {
        await copyFile(path.join(seedDir, 'data', `${name}.json`), fileOf(name), 1 /* COPYFILE_EXCL */);
      } catch (e) {
        if (e.code !== 'EEXIST' && e.code !== 'ENOENT') throw e;
      }
    }
  }

  function withLock(name, fn) {
    assertName(name);
    const prev = locks.get(name) ?? Promise.resolve();
    const run = prev.then(fn, fn);
    const tail = run.catch(() => {});
    locks.set(name, tail);
    tail.then(() => {
      if (locks.get(name) === tail) locks.delete(name);
    });
    return run;
  }

  async function readRaw(name) {
    try {
      const target = fileOf(name);
      const st = await retryBusy(() => stat(target));
      const hit = cache.get(name);
      if (hit && hit.mtimeMs === st.mtimeMs && hit.ctimeMs === st.ctimeMs && hit.size === st.size) {
        return structuredClone(hit.data);
      }
      const parsed = JSON.parse(await retryBusy(() => readFile(target, 'utf8')));
      cache.set(name, { mtimeMs: st.mtimeMs, ctimeMs: st.ctimeMs, size: st.size, data: parsed });
      return structuredClone(parsed);
    } catch (e) {
      if (e.code === 'ENOENT') {
        cache.delete(name);
        return null;
      }
      throw e;
    }
  }

  async function backupFilesOf(name) {
    const entries = await readdir(backupsDir);
    return entries.filter((f) => ANY_BACKUP_RE.exec(f)?.[1] === name).sort();
  }

  // Lấy thời gian hiện tại, nhưng luôn sau bản mới nhất: nhiều lần ghi trong một giây vẫn có tên riêng, đúng thứ tự.
  function nextStamp(files) {
    const last = files.at(-1);
    const after = last ? parseStamp(ANY_BACKUP_RE.exec(last)[2]) + 1000 : 0;
    return formatStamp(Math.max(Date.now(), after));
  }

  async function backupCurrent(name) {
    const files = await backupFilesOf(name);
    const file = `${name}-${nextStamp(files)}.json`;
    await retryBusy(() => copyFile(fileOf(name), path.join(backupsDir, file)));
    const all = [...files, file];
    for (const old of all.slice(0, Math.max(0, all.length - KEEP_BACKUPS))) {
      await rm(path.join(backupsDir, old), { force: true });
    }
  }

  async function atomicWrite(target, text) {
    const tmp = `${target}.${process.pid}.${++tmpCounter}.tmp`;
    try {
      await writeFile(tmp, text, 'utf8');
      await retryBusy(() => rename(tmp, target));
    } catch (e) {
      await rm(tmp, { force: true }).catch(() => {});
      throw e;
    }
  }

  // Gọi khi đã giữ khoá của name.
  async function writeLocked(name, data, current) {
    const versioned = name !== 'auth';
    const revision = versioned ? (current?.revision ?? 0) + 1 : 0;
    const out = versioned ? { ...data, revision } : data;
    const shouldBackup = current !== null && name !== 'analytics' && name !== 'engagement' && name !== 'auth';
    if (shouldBackup) await backupCurrent(name);
    const target = fileOf(name);
    const text = COMPACT_NAMES.has(name) ? JSON.stringify(out) : JSON.stringify(out, null, 2);
    await atomicWrite(target, text);
    const st = await retryBusy(() => stat(target));
    cache.set(name, { mtimeMs: st.mtimeMs, ctimeMs: st.ctimeMs, size: st.size, data: structuredClone(out) });
    return { revision, data: structuredClone(out) };
  }

  async function readJson(name) {
    assertName(name);
    await ensureSeeded();
    return readRaw(name);
  }

  async function writeJson(name, data, { expectedRevision } = {}) {
    assertName(name);
    await ensureSeeded();
    return withLock(name, async () => {
      const current = await readRaw(name);
      if (expectedRevision !== undefined && expectedRevision !== (current?.revision ?? 0)) throw new ConflictError();
      const { revision } = await writeLocked(name, data, current);
      return { revision };
    });
  }

  // Đọc - sửa - ghi trong khoá. fn trả lại nguyên `current` thì không ghi.
  async function update(name, fn) {
    assertName(name);
    await ensureSeeded();
    return withLock(name, async () => {
      const current = await readRaw(name);
      const next = await fn(current);
      if (next === current) return { revision: current?.revision ?? 0, data: current };
      return writeLocked(name, next, current);
    });
  }

  async function listBackups(name) {
    await ensureSeeded();
    const entries = await readdir(backupsDir);
    return entries
      .map((file) => {
        const m = BACKUP_RE.exec(file);
        return m && { file, name: m[1], time: m[2] };
      })
      .filter((b) => b && (name === undefined || b.name === name))
      .sort((a, b) => (a.time === b.time ? 0 : a.time < b.time ? 1 : -1));
  }

  async function restoreBackup(fileName) {
    const m = typeof fileName === 'string' ? BACKUP_RE.exec(fileName) : null;
    if (!m) throw new HttpError(400, 'Tên bản sao lưu không hợp lệ');
    const name = m[1];
    await ensureSeeded();
    const restored = await withLock(name, async () => {
      let content;
      try {
        content = JSON.parse(await retryBusy(() => readFile(path.join(backupsDir, fileName), 'utf8')));
      } catch (e) {
        if (e.code === 'ENOENT') throw new HttpError(404, 'Không tìm thấy bản sao lưu');
        throw e;
      }
      const { revision } = await writeLocked(name, content, await readRaw(name));
      return { revision, content };
    });
    // Bản nháp được xuất bản từ chính nó, nên khôi phục site/layout cũng phải thay phần tương ứng của bản nháp,
    // nếu không lần xuất bản sau sẽ ghi đè bản vừa khôi phục. Làm sau khi nhả khoá để không đảo thứ tự khoá với publish.
    if (name === 'site' || name === 'layout') {
      await update('layout.draft', (draft) => (draft ? { ...draft, [name]: restored.content } : draft));
    }
    return { name, revision: restored.revision };
  }

  return { readJson, writeJson, update, withLock, listBackups, restoreBackup, dataDir, uploadsDir };
}
