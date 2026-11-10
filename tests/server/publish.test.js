import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createStore, ConflictError } from '../../lib/server/store.js';
import { publishDraft } from '../../lib/server/publish.js';

let root;
let store;

const SITE = { startFloor: '1', floors: [{ id: '1', label: 'Mới', name: 'Mới', status: 'open', shell: '1' }] };
const LAYOUT = { floors: { 1: { shellScale: 9, plan: {}, rooms: [{ id: 'moi', x: 1, z: 2, rot: 0 }], connections: [] } } };

// Bọc kho thật: lần ghi nào bị fail(name, lần-thứ-mấy-của-name) trả true thì ném lỗi.
function failing(fail) {
  const counts = new Map();
  return {
    ...store,
    writeJson(name, data, opts) {
      counts.set(name, (counts.get(name) ?? 0) + 1);
      if (fail(name, counts.get(name))) return Promise.reject(new Error(`hỏng ghi ${name}`));
      return store.writeJson(name, data, opts);
    },
  };
}

beforeEach(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), 'umt-publish-'));
  store = createStore(root);
  vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(async () => {
  vi.restoreAllMocks();
  await rm(root, { recursive: true, force: true });
});

const saveDraft = () => store.writeJson('layout.draft', { site: SITE, layout: LAYOUT });

describe('publishDraft', () => {
  it('ghi layout và site từ bản nháp', async () => {
    await saveDraft();
    const res = await publishDraft(store);
    expect((await store.readJson('layout')).floors['1'].shellScale).toBe(9);
    expect((await store.readJson('site')).floors[0].label).toBe('Mới');
    expect(res).toEqual({
      siteRevision: (await store.readJson('site')).revision,
      layoutRevision: (await store.readJson('layout')).revision,
    });
  });

  it('chưa có nháp: 400', async () => {
    await expect(publishDraft(store)).rejects.toMatchObject({ status: 400 });
  });

  it('revision đúng thì xuất bản', async () => {
    const { revision } = await saveDraft();
    await expect(publishDraft(store, { revision })).resolves.toBeDefined();
  });

  it('revision lệch: 409 và không ghi gì', async () => {
    const { revision } = await saveDraft();
    const [site, layout] = [await store.readJson('site'), await store.readJson('layout')];
    await expect(publishDraft(store, { revision: revision - 1 })).rejects.toBeInstanceOf(ConflictError);
    expect(await store.readJson('site')).toEqual(site);
    expect(await store.readJson('layout')).toEqual(layout);
  });

  it('ghi site lỗi: layout về nội dung cũ, báo 500', async () => {
    await saveDraft();
    const [site, layout] = [await store.readJson('site'), await store.readJson('layout')];
    await expect(publishDraft(failing((name) => name === 'site'))).rejects.toMatchObject({ status: 500 });
    const after = await store.readJson('layout');
    expect(after.floors).toEqual(layout.floors);
    expect(after.revision).toBeGreaterThan(layout.revision);
    expect(await store.readJson('site')).toEqual(site);
  });

  it('ghi layout lỗi: không đụng tới site', async () => {
    await saveDraft();
    const [site, layout] = [await store.readJson('site'), await store.readJson('layout')];
    await expect(publishDraft(failing((name) => name === 'layout'))).rejects.toThrow();
    expect(await store.readJson('site')).toEqual(site);
    expect(await store.readJson('layout')).toEqual(layout);
  });

  it('khôi phục layout cũng lỗi: vẫn báo 500', async () => {
    await saveDraft();
    const broken = failing((name, n) => name === 'site' || (name === 'layout' && n === 2));
    await expect(publishDraft(broken)).rejects.toMatchObject({ status: 500 });
  });

  it('thiếu layout.json hiện tại: 500 và không ghi gì', async () => {
    await saveDraft();
    const site = await store.readJson('site');
    await rm(path.join(store.dataDir, 'layout.json'));
    await expect(publishDraft(store)).rejects.toMatchObject({ status: 500 });
    expect(await store.readJson('layout')).toBeNull();
    expect(await store.readJson('site')).toEqual(site);
  });

  it('hai lần xuất bản đồng thời không kẹt', async () => {
    await saveDraft();
    await Promise.all([publishDraft(store), publishDraft(store), store.writeJson('layout.draft', { site: SITE, layout: LAYOUT })]);
    expect((await store.readJson('layout')).floors['1'].shellScale).toBe(9);
  });
});
