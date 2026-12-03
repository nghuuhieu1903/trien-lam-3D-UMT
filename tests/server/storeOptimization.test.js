import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm, readFile, writeFile, stat, utimes } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createStore } from '../../lib/server/store.js';

let root;
let store;

beforeEach(async () => {
  root = await mkdtemp(path.join(os.tmpdir(), 'umt-store-opt-'));
  store = createStore(root);
});

afterEach(async () => {
  await rm(root, { recursive: true, force: true });
});

describe('store optimization: clone isolation, mtime cache, compact machine JSON', () => {
  it('isolates cached reads via deep clone so caller mutations do not leak into subsequent reads', async () => {
    const a = await store.readJson('site');
    a.floors.push({ id: 'mutated', label: 'X', name: 'Mutated', status: 'open', shell: '1' });

    const b = await store.readJson('site');
    expect(b.floors.some((f) => f.id === 'mutated')).toBe(false);
  });

  it('serves consistent data and invalidates cache immediately when disk file changes externally', async () => {
    await store.writeJson('exhibits', { frames: { r1: { f1: { imageId: 'img1' } } } });
    const first = await store.readJson('exhibits');
    const second = await store.readJson('exhibits');
    expect(first).toEqual(second);
    expect(second.frames.r1.f1.imageId).toBe('img1');

    const exhibitsPath = path.join(store.dataDir, 'exhibits.json');
    const prevStat = await stat(exhibitsPath);
    const nextPayload = JSON.stringify({
      revision: 99,
      frames: { ext: { f1: { imageId: 'abc' } } },
    });
    await writeFile(exhibitsPath, nextPayload, 'utf8');
    // Ensure mtime advances even on filesystems with coarse timestamp resolution
    const future = new Date(prevStat.mtimeMs + 2000);
    await utimes(exhibitsPath, future, future);

    const refreshed = await store.readJson('exhibits');
    expect(refreshed.revision).toBe(99);
    expect(refreshed.frames.ext.f1.imageId).toBe('abc');
  });

  it('writes compact single-line JSON for analytics and engagement while keeping site pretty-printed', async () => {
    await store.writeJson('analytics', { days: { '2026-12-03': { pageViews: 5 } } });
    await store.writeJson('engagement', {
      items: { img1: { likes: ['v1'], views: 2, comments: [] } },
      recent: [],
    });
    await store.writeJson('site', { floors: [] });

    const rawAnalytics = await readFile(path.join(store.dataDir, 'analytics.json'), 'utf8');
    const rawEngagement = await readFile(path.join(store.dataDir, 'engagement.json'), 'utf8');
    const rawSite = await readFile(path.join(store.dataDir, 'site.json'), 'utf8');

    expect(rawAnalytics.includes('\n')).toBe(false);
    expect(rawEngagement.includes('\n')).toBe(false);
    expect(rawSite.includes('\n')).toBe(true);
  });
});
