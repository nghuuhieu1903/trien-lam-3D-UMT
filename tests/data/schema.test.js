import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  normalizeSite,
  normalizeLayout,
  normalizeExhibits,
  normalizeImages,
  TEXT_LIMITS,
} from '../../lib/data/schema.js';
import { fetchPublicData } from '../../lib/data/client.js';

const seed = (n) => JSON.parse(readFileSync(new URL(`../../storage-seed/data/${n}.json`, import.meta.url), 'utf8'));

describe('normalizeLayout', () => {
  it('wraps rot, defaults shellScale and connections', () => {
    const l = normalizeLayout({ floors: { 1: { rooms: [{ id: 'a', x: 1, z: 2, rot: -45 }] } } });
    expect(l.floors['1'].rooms[0].rot).toBe(315);
    expect(l.floors['1'].shellScale).toBe(1);
    expect(l.floors['1'].connections).toEqual([]);
  });
  it('drops invalid rooms and unknown fields', () => {
    const l = normalizeLayout({ junk: 1, floors: { 2: { foo: 1, rooms: [{ id: 5, x: 1, z: 1 }, { id: 'b', x: NaN, z: 1 }, { id: 'c', x: 1, z: 2, extra: 1 }] } } });
    expect(l.junk).toBeUndefined();
    expect(l.floors['2'].foo).toBeUndefined();
    expect(l.floors['2'].rooms).toEqual([{ id: 'c', x: 1, z: 2, rot: 0 }]);
  });
  it('tolerates garbage', () => {
    expect(normalizeLayout(null)).toEqual({ revision: 0, floors: {} });
    expect(normalizeLayout('x').floors).toEqual({});
  });
});

describe('normalizeSite', () => {
  it('null gives empty valid structure', () => {
    expect(normalizeSite(null)).toEqual({ revision: 0, startFloor: '1', floors: [] });
  });
  it('coerces status to soon', () => {
    const s = normalizeSite({ floors: [{ id: 1, label: 'x', name: 'y', status: 'weird' }] });
    expect(s.floors[0]).toEqual({ id: '1', label: 'x', name: 'y', status: 'soon', shell: '1' });
  });
});

describe('normalizeImages / exhibits', () => {
  it('truncates caption and achievement', () => {
    const r = normalizeImages({ items: { a: { title: 't', caption: 'x'.repeat(400), achievement: 'l1\nl2' + 'y'.repeat(2500) } } });
    expect(r.items.a.caption).toHaveLength(TEXT_LIMITS.caption);
    expect(r.items.a.achievement).toHaveLength(TEXT_LIMITS.achievement);
    expect(r.items.a.achievement.startsWith('l1\nl2')).toBe(true);
  });
  it('normalizes exhibits frames', () => {
    const e = normalizeExhibits({ frames: { atrium: { f1: { imageId: 'i', bad: 1 } } } });
    expect(e.frames.atrium.f1).toEqual({ imageId: 'i', focusX: 0.5, focusY: 0.5 });
    expect(normalizeExhibits(null)).toEqual({ revision: 0, frames: {} });
  });
});

describe('seed files', () => {
  it.each([
    ['site', normalizeSite],
    ['layout', normalizeLayout],
    ['exhibits', normalizeExhibits],
    ['images', normalizeImages],
  ])('%s is idempotent under normalize', (n, fn) => {
    expect(fn(seed(n))).toEqual(seed(n));
  });
  it('has expected floors and rooms', () => {
    expect(seed('site').floors.map((f) => f.id)).toEqual(['1', '2', '3', '9']);
    const l = seed('layout').floors;
    expect(l['1'].rooms).toHaveLength(7);
    expect(l['2'].rooms).toEqual([]);
    expect(l['3'].rooms).toHaveLength(4);
    expect(l['9'].rooms[0].id).toBe('auditorium');
  });
});

describe('fetchPublicData', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('falls back to seeds on failure without throwing', async () => {
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      if (url.endsWith('site.json')) return { ok: true, json: async () => ({ revision: 7, startFloor: '3', floors: [] }) };
      if (url.endsWith('layout.json')) return { ok: false };
      throw new Error('net');
    }));
    const d = await fetchPublicData({ base: 'http://x' });
    expect(d.site.revision).toBe(7);
    expect(d.layout).toEqual(seed('layout'));
    expect(d.exhibits).toEqual(seed('exhibits'));
    expect(d.images).toEqual(seed('images'));
  });
});

describe('fix round 1', () => {
  it('skips __proto__ keys', () => {
    const im = normalizeImages(JSON.parse('{"items":{"__proto__":{"title":"x"},"a1":{"title":"y"}}}')).items;
    expect(Object.keys(im)).toEqual(['a1']);
    expect(Object.getPrototypeOf(im)).toBe(Object.prototype);
    expect(im.title).toBeUndefined();
    const lf = normalizeLayout(JSON.parse('{"floors":{"__proto__":{"rooms":[]},"1":{}}}')).floors;
    expect(Object.keys(lf)).toEqual(['1']);
    expect(Object.getPrototypeOf(lf)).toBe(Object.prototype);
    const fr = normalizeExhibits(JSON.parse('{"frames":{"__proto__":{"f":{"imageId":"i"}},"p":{"__proto__":{"imageId":"i"},"f":{"imageId":"i"}}}}')).frames;
    expect(Object.keys(fr)).toEqual(['p']);
    expect(Object.keys(fr.p)).toEqual(['f']);
    expect(Object.getPrototypeOf(fr.p)).toBe(Object.prototype);
  });
  it('does not leave a lone surrogate on truncation', () => {
    const c = normalizeImages({ items: { a: { caption: 'a'.repeat(299) + '🏆' } } }).items.a.caption;
    expect(c).toHaveLength(299);
    expect(/[\uD800-\uDBFF]$/.test(c)).toBe(false);
    const whole = 'a'.repeat(298) + '🏆';
    expect(normalizeImages({ items: { a: { caption: whole } } }).items.a.caption).toBe(whole);
  });
});
