import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  normalizeSite,
  normalizeLayout,
  normalizeExhibits,
  normalizeImages,
  findInvalidId,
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

describe('kiểm tra id phòng / tầng', () => {
  const BAD = ['../uploads/abc-1600.webp?', 'a/b', 'a b', 'a.b', '', 'a\n'];
  const site = (over = {}) => ({ floors: [{ id: '1', shell: '1' }], startFloor: '1', ...over });
  const layout = (floor = {}, key = '1') => ({ floors: { [key]: { rooms: [{ id: 'a', x: 0, z: 0 }], connections: [{ a: 'a.d1', b: 'b-2.d_2' }], ...floor } } });

  it('normalizeLayout bỏ phòng, tầng và điểm nối có id xấu', () => {
    for (const id of BAD) {
      expect(normalizeLayout(layout({ rooms: [{ id, x: 0, z: 0 }, { id: 'ok', x: 0, z: 0 }] })).floors['1'].rooms.map((r) => r.id)).toEqual(['ok']);
    }
    expect(Object.keys(normalizeLayout(layout({}, '../x')).floors)).toEqual([]);
    const c = normalizeLayout(layout({ connections: [{ a: '../x.d', b: 'a.d' }, { a: 'a.d', b: 'a' }, { a: 'a.d.e', b: 'a.d' }, { a: 'a.d', b: 'b.d' }] })).floors['1'].connections;
    expect(c).toEqual([{ a: 'a.d', b: 'b.d' }]);
  });

  it('normalizeSite bỏ tầng có id hoặc shell xấu, startFloor xấu về mặc định', () => {
    for (const bad of BAD.filter(Boolean)) {
      expect(normalizeSite({ floors: [{ id: bad }, { id: '2' }] }).floors.map((f) => f.id)).toEqual(['2']);
      expect(normalizeSite({ floors: [{ id: '1', shell: bad }, { id: '2' }] }).floors.map((f) => f.id)).toEqual(['2']);
      expect(normalizeSite({ startFloor: bad }).startFloor).toBe('1');
    }
    expect(normalizeSite({ floors: [{ id: 3 }] }).floors[0].shell).toBe('3');
  });

  it('findInvalidId: dữ liệu hợp lệ trả null, kể cả id tầng dạng số và thiếu shell', () => {
    expect(findInvalidId(site(), layout())).toBeNull();
    expect(findInvalidId({ floors: [{ id: 1 }] }, { floors: {} })).toBeNull();
    expect(findInvalidId(seed('site'), seed('layout'))).toBeNull();
  });

  it('findInvalidId: báo lỗi với mọi id xấu ở dữ liệu thô', () => {
    for (const id of [...BAD, 5, null, undefined]) {
      expect(findInvalidId(site(), layout({ rooms: [{ id, x: 0, z: 0 }] }))).toMatch(/phòng/);
    }
    expect(findInvalidId(site(), layout({ rooms: ['x'] }))).toMatch(/phòng/);
    expect(findInvalidId(site(), layout({}, '../x'))).toMatch(/tầng/);
    for (const id of [...BAD, null, undefined, {}]) {
      expect(findInvalidId(site({ floors: [{ id }] }), layout())).toMatch(/tầng/);
    }
    for (const shell of [...BAD, null, 5]) {
      expect(findInvalidId(site({ floors: [{ id: '1', shell }] }), layout())).toMatch(/khung tầng/);
    }
    expect(findInvalidId(site({ floors: ['x'] }), layout())).toMatch(/tầng/);
    expect(findInvalidId(site({ startFloor: '../x' }), layout())).toMatch(/tầng/);
    for (const [a, b] of [['../x.d', 'a.d'], ['a.d', 'a'], ['a.d.e', 'a.d'], ['a.d', 5], ['a.d\n', 'b.d']]) {
      expect(findInvalidId(site(), layout({ connections: [{ a, b }] }))).toMatch(/nối/);
    }
    expect(findInvalidId(site(), layout({ connections: ['x'] }))).toMatch(/nối/);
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
