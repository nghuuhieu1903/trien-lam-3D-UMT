import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm, readdir, readFile, writeFile, mkdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createStore, ConflictError } from '../../lib/server/store.js';

let root;
let store;

beforeEach(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), 'umt-store-'));
  store = createStore(root);
});
afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

const backupFiles = async (prefix) =>
  (await readdir(path.join(store.dataDir, 'backups'))).filter((f) => f.startsWith(`${prefix}-`));

describe('createStore', () => {
  it('chép từ storage-seed khi thư mục trống', async () => {
    const site = await store.readJson('site');
    const seed = JSON.parse(await readFile(path.resolve('storage-seed/data/site.json'), 'utf8'));
    expect(site).toEqual(seed);
    expect((await readdir(store.dataDir)).filter((f) => f.endsWith('.json')).sort()).toEqual(['exhibits.json', 'images.json', 'layout.json', 'site.json']);
  });

  it('không chép đè file đã có', async () => {
    await mkdir(path.join(root, 'data'), { recursive: true });
    await writeFile(path.join(root, 'data', 'site.json'), '{"revision":7,"floors":[]}');
    const fresh = createStore(root);
    expect((await fresh.readJson('site')).revision).toBe(7);
    expect(await fresh.readJson('images')).not.toBeNull();
  });

  it('từ chối tên ngoài danh sách', async () => {
    await expect(store.readJson('../auth')).rejects.toThrow();
    await expect(store.writeJson('__proto__', {})).rejects.toThrow();
  });

  it('file chưa có thì đọc ra null', async () => {
    expect(await store.readJson('layout.draft')).toBeNull();
  });

  it('ghi xong đọc lại khớp, revision tăng', async () => {
    const before = await store.readJson('exhibits');
    const { revision } = await store.writeJson('exhibits', { frames: { a: {} } });
    expect(revision).toBe(before.revision + 1);
    expect(await store.readJson('exhibits')).toEqual({ frames: { a: {} }, revision });
  });

  it('không để lại file .tmp', async () => {
    await store.writeJson('exhibits', { frames: {} });
    expect((await readdir(store.dataDir)).filter((f) => f.endsWith('.tmp'))).toEqual([]);
  });

  it('ghi 12 lần thì còn đúng 10 bản sao lưu', async () => {
    for (let i = 0; i < 12; i++) await store.writeJson('exhibits', { frames: {}, i });
    const files = await backupFiles('exhibits');
    expect(files).toHaveLength(10);
    for (const f of files) expect(f).toMatch(/^exhibits-\d{14}\.json$/);
    // bản mới nhất là nội dung ngay trước lần ghi cuối
    const newest = files.sort().at(-1);
    expect(JSON.parse(await readFile(path.join(store.dataDir, 'backups', newest), 'utf8')).i).toBe(10);
  });

  it('layout và layout.draft không xoá nhầm bản sao lưu của nhau', async () => {
    for (let i = 0; i < 3; i++) await store.writeJson('layout.draft', { site: {}, layout: {} });
    for (let i = 0; i < 12; i++) await store.writeJson('layout', { floors: {} });
    expect(await backupFiles('layout')).toHaveLength(10);
    expect(await backupFiles('layout.draft')).toHaveLength(2);
  });

  it('expectedRevision cũ thì ném ConflictError và không ghi', async () => {
    const { revision } = await store.writeJson('exhibits', { frames: { a: {} } });
    await expect(store.writeJson('exhibits', { frames: {} }, { expectedRevision: revision - 1 })).rejects.toBeInstanceOf(ConflictError);
    await expect(store.writeJson('exhibits', { frames: {} }, { expectedRevision: revision - 1 })).rejects.toMatchObject({ status: 409 });
    expect((await store.readJson('exhibits')).frames).toEqual({ a: {} });
  });

  it('expectedRevision đúng thì ghi được', async () => {
    const { revision } = await store.writeJson('exhibits', { frames: {} });
    await expect(store.writeJson('exhibits', { frames: {} }, { expectedRevision: revision })).resolves.toEqual({ revision: revision + 1 });
  });

  it('restoreBackup đưa nội dung cũ về, sao lưu bản hiện tại và tăng revision', async () => {
    await store.writeJson('exhibits', { frames: { old: {} } });
    const { revision } = await store.writeJson('exhibits', { frames: { current: {} } });
    const list = await store.listBackups('exhibits');
    expect(list[0].name).toBe('exhibits');
    const res = await store.restoreBackup(list[0].file);
    expect(res).toEqual({ name: 'exhibits', revision: revision + 1 });
    const now = await store.readJson('exhibits');
    expect(now.frames).toEqual({ old: {} });
    expect(now.revision).toBe(revision + 1);
    expect(await store.listBackups('exhibits')).toHaveLength(list.length + 1);
  });

  it('khôi phục site thay phần site của bản nháp và tăng revision bản nháp', async () => {
    await store.writeJson('site', { floors: [{ id: 'a', status: 'open' }] });
    await store.writeJson('site', { floors: [{ id: 'a', status: 'soon' }] });
    const layout = await store.readJson('layout');
    const { revision } = await store.writeJson('layout.draft', { site: { floors: [{ id: 'a', status: 'soon' }] }, layout });
    const [latest] = await store.listBackups('site');
    await store.restoreBackup(latest.file);
    const draft = await store.readJson('layout.draft');
    expect(draft.site.floors[0].status).toBe('open');
    expect(draft.layout).toEqual(layout);
    expect(draft.revision).toBe(revision + 1);
    await expect(store.writeJson('layout.draft', draft, { expectedRevision: revision })).rejects.toBeInstanceOf(ConflictError);
  });

  it('khôi phục layout thay phần layout của bản nháp; không có bản nháp thì không tạo', async () => {
    await store.writeJson('layout', { floors: { 1: { rooms: [] } } });
    await store.writeJson('layout', { floors: { 1: { rooms: [{ id: 'r' }] } } });
    const [latest] = await store.listBackups('layout');
    await store.restoreBackup(latest.file);
    expect(await store.readJson('layout.draft')).toBeNull();
    const site = await store.readJson('site');
    await store.writeJson('layout.draft', { site, layout: { floors: { 1: { rooms: [{ id: 'x' }] } } } });
    const [again] = await store.listBackups('layout');
    await store.restoreBackup(again.file);
    const draft = await store.readJson('layout.draft');
    expect(draft.site).toEqual(site);
    expect(draft.layout.floors[1].rooms).toEqual([{ id: 'r' }]);
  });

  it('listBackups xếp mới nhất trước và lọc theo tên', async () => {
    await store.writeJson('exhibits', { frames: {} });
    await store.writeJson('exhibits', { frames: {} });
    await store.writeJson('site', { floors: [] });
    expect(await store.listBackups('site')).toHaveLength(1);
    const all = await store.listBackups();
    expect(all).toHaveLength(3);
    const stamps = all.filter((b) => b.name === 'exhibits').map((b) => b.time);
    expect(stamps[0] > stamps[1]).toBe(true);
  });

  it('bản sao lưu auth không được liệt kê và không khôi phục được', async () => {
    await store.writeJson('auth', { hash: 'a', secret: 'b' });
    await store.writeJson('auth', { hash: 'c', secret: 'd' });
    expect(await store.readJson('auth')).toEqual({ hash: 'c', secret: 'd' });
    expect(await store.listBackups()).toEqual([]);
    expect(await store.listBackups('auth')).toEqual([]);
    const [file] = await backupFiles('auth');
    await expect(store.restoreBackup(file)).rejects.toMatchObject({ status: 400 });
    expect(await store.readJson('auth')).toEqual({ hash: 'c', secret: 'd' });
  });

  it('restoreBackup từ chối tên có đường dẫn, báo 404 khi không có file', async () => {
    for (const bad of ['../auth.json', '..\\site-20260101000000.json', 'site-20260101000000.json/../../x', 'site.json', '', 'site-20260101000000.json\n']) {
      await expect(store.restoreBackup(bad)).rejects.toMatchObject({ status: 400 });
    }
    await expect(store.restoreBackup('site-20200101000000.json')).rejects.toMatchObject({ status: 404 });
  });

  it('khôi phục được cả bản cũ nhất dù lần ghi đó xoá nó khỏi danh sách', async () => {
    for (let i = 0; i < 11; i++) await store.writeJson('exhibits', { frames: {}, i });
    const list = await store.listBackups('exhibits');
    expect(list).toHaveLength(10);
    const oldest = list.at(-1);
    const content = JSON.parse(await readFile(path.join(store.dataDir, 'backups', oldest.file), 'utf8'));
    await store.restoreBackup(oldest.file);
    expect((await store.readJson('exhibits')).i).toBe(content.i);
  });

  it('update tuần tự: nhiều lần ghi đồng thời không mất dữ liệu', async () => {
    const start = (await store.readJson('images')).revision;
    await Promise.all(
      Array.from({ length: 25 }, (_, i) =>
        store.update('images', (cur) => ({ ...cur, items: { ...cur.items, [`k${i}`]: { title: String(i) } } })),
      ),
    );
    const now = await store.readJson('images');
    expect(Object.keys(now.items)).toHaveLength(25);
    expect(now.revision).toBe(start + 25);
  });

  it('update trả lại nguyên cur thì không ghi', async () => {
    const before = await store.readJson('images');
    const res = await store.update('images', (cur) => cur);
    expect(res.revision).toBe(before.revision);
    expect(await store.readJson('images')).toEqual(before);
  });

  it('một lần update lỗi không chặn các lần sau', async () => {
    await expect(store.update('images', () => { throw new Error('x'); })).rejects.toThrow('x');
    await expect(store.update('images', (cur) => ({ ...cur, ok: 1 }))).resolves.toBeDefined();
    expect((await store.readJson('images')).ok).toBe(1);
  });
});
