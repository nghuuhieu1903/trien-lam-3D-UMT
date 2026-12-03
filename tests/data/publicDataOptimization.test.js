import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { GET } from '../../app/data/[name]/route.node.js';
import { getStore } from '../../lib/server/http.js';
import { fetchPublicData } from '../../lib/data/client.js';

let prevStorageDir;
let tmpDir;

beforeEach(async () => {
  prevStorageDir = process.env.STORAGE_DIR;
  tmpDir = await mkdtemp(path.join(os.tmpdir(), 'umt-pubdata-'));
  process.env.STORAGE_DIR = tmpDir;
});

afterEach(async () => {
  if (prevStorageDir === undefined) delete process.env.STORAGE_DIR;
  else process.env.STORAGE_DIR = prevStorageDir;
  if (tmpDir) await rm(tmpDir, { recursive: true, force: true });
});

describe('public data route ETag + 304 and client fetch deduplication + timeout', () => {
  it('returns ETag and 304 Not Modified on /data/[name] until file changes', async () => {
    const res1 = await GET(new Request('http://localhost/data/site.json'), {
      params: Promise.resolve({ name: 'site.json' }),
    });
    expect(res1.status).toBe(200);
    expect(res1.headers.get('cache-control')).toBe('public, max-age=60');
    const etag1 = res1.headers.get('etag');
    expect(etag1).toMatch(/^"[0-9a-f]{16,40}"$/);

    const res304 = await GET(
      new Request('http://localhost/data/site.json', {
        headers: { 'If-None-Match': etag1 },
      }),
      { params: Promise.resolve({ name: 'site.json' }) },
    );
    expect(res304.status).toBe(304);
    expect(res304.headers.get('etag')).toBe(etag1);
    expect(await res304.text()).toBe('');

    await getStore().writeJson('site', { startFloor: '2', floors: [] });

    const resUpdated = await GET(
      new Request('http://localhost/data/site.json', {
        headers: { 'If-None-Match': etag1 },
      }),
      { params: Promise.resolve({ name: 'site.json' }) },
    );
    expect(resUpdated.status).toBe(200);
    const etag2 = resUpdated.headers.get('etag');
    expect(etag2).toMatch(/^"[0-9a-f]{16,40}"$/);
    expect(etag2).not.toBe(etag1);
  });

  it('deduplicates concurrent fetchPublicData calls and falls back cleanly on timeout', async () => {
    let calls = 0;
    const slowFetch = async (url) => {
      calls++;
      await new Promise((r) => setTimeout(r, 40));
      const body =
        url.endsWith('/site.json')
          ? { revision: 1, startFloor: '1', floors: [] }
          : url.endsWith('/layout.json')
            ? { revision: 1, floors: {} }
            : url.endsWith('/exhibits.json')
              ? { revision: 1, frames: {} }
              : { revision: 1, items: {} };
      return { ok: true, json: async () => body };
    };

    const [r1, r2] = await Promise.all([
      fetchPublicData({ base: 'http://t', fetchImpl: slowFetch }),
      fetchPublicData({ base: 'http://t', fetchImpl: slowFetch }),
    ]);
    expect(calls).toBe(4);
    expect(r1.site).toEqual(r2.site);

    const hangingFetch = (_url, opts) =>
      new Promise((_resolve, reject) => {
        if (opts?.signal) {
          if (opts.signal.aborted) {
            reject(new Error('Aborted'));
            return;
          }
          opts.signal.addEventListener('abort', () => reject(new Error('Aborted')), { once: true });
        }
      });

    const t0 = Date.now();
    const fallback = await fetchPublicData({
      base: 'http://hang',
      fetchImpl: hangingFetch,
      timeoutMs: 50,
    });
    const elapsed = Date.now() - t0;
    expect(elapsed).toBeLessThan(500);
    expect(fallback.site.floors).toHaveLength(4);
  });
});
