import { describe, it, expect, vi, afterEach } from 'vitest';
import { readFileSync } from 'node:fs';
import {
  normalizeSite,
  normalizeLayout,
  normalizeExhibits,
  normalizeImages,
  findInvalidId,
  safeExternalUrl,
  TEXT_LIMITS,
  REMOVED_ROOM_IDS,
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
  it('truncates tag, caption, description, credit, achievement, author, year and sanitizes link', () => {
    const r = normalizeImages({
      items: {
        a: {
          title: 't',
          tag: 't'.repeat(100),
          caption: 'x'.repeat(400),
          description: 'd'.repeat(3500),
          credit: 'c'.repeat(300),
          achievement: 'l1\nl2' + 'y'.repeat(2500),
          author: 'a'.repeat(200),
          year: 'y'.repeat(100),
          link: '  https://umt.edu.vn/du-an/1  ',
        },
        bad: {
          title: 'bad',
          link: 'javascript:alert(1)',
        },
      },
    });
    expect(r.items.a.tag).toHaveLength(TEXT_LIMITS.tag);
    expect(r.items.a.caption).toHaveLength(TEXT_LIMITS.caption);
    expect(r.items.a.description).toHaveLength(TEXT_LIMITS.description);
    expect(r.items.a.credit).toHaveLength(TEXT_LIMITS.credit);
    expect(r.items.a.achievement).toHaveLength(TEXT_LIMITS.achievement);
    expect(r.items.a.achievement.startsWith('l1\nl2')).toBe(true);
    expect(r.items.a.author).toHaveLength(TEXT_LIMITS.author);
    expect(r.items.a.year).toHaveLength(TEXT_LIMITS.year);
    expect(r.items.a.link).toBe('https://umt.edu.vn/du-an/1');
    expect(r.items.bad.tag).toBe('');
    expect(r.items.bad.description).toBe('');
    expect(r.items.bad.credit).toBe('');
    expect(r.items.bad.link).toBe('');
    expect(safeExternalUrl('http://example.com')).toBe('http://example.com');
    expect(safeExternalUrl('data:text/html,hi')).toBe('');
    expect(safeExternalUrl('not a url')).toBe('');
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
    expect(l['1'].rooms).toHaveLength(6);
    expect(l['2'].rooms).toEqual([]);
    expect(l['3'].rooms).toHaveLength(4);
    expect(l['9'].rooms[0].id).toBe('auditorium');
  });
});

describe('fetchPublicData', () => {
  afterEach(() => vi.unstubAllGlobals());
  it('falls back to seeds on failure without throwing and uses cache no-cache with AbortSignal', async () => {
    const fetchMock = vi.fn(async (url) => {
      if (url.endsWith('site.json')) return { ok: true, json: async () => ({ revision: 7, startFloor: '3', floors: [] }) };
      if (url.endsWith('layout.json')) return { ok: false };
      throw new Error('net');
    });
    vi.stubGlobal('fetch', fetchMock);
    const d = await fetchPublicData({ base: 'http://x' });
    expect(fetchMock).toHaveBeenCalledWith(
      'http://x/data/images.json',
      expect.objectContaining({ cache: 'no-cache', signal: expect.any(AbortSignal) }),
    );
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

describe('REMOVED_ROOM_IDS (lọc bỏ sanh3)', () => {
  it('chứa sanh3', () => {
    expect(REMOVED_ROOM_IDS.has('sanh3')).toBe(true);
  });

  it('normalizeLayout tự động loại bỏ sanh3 khỏi rooms, connections và roomOverrides nhưng giữ nguyên các phòng hợp lệ', () => {
    const raw = {
      revision: 2,
      floors: {
        '1': {
          rooms: [
            { id: 'atrium', x: 0, z: 0, rot: 0 },
            { id: 'sanh3', x: 10, z: 20, rot: 90 },
            { id: 'lobby1', x: 5, z: 5, rot: 180 },
          ],
          connections: [
            { a: 'atrium.d1', b: 'lobby1.d1' },
            { a: 'sanh3.d1', b: 'atrium.d2' },
            { a: 'lobby1.d2', b: 'sanh3.d2' },
          ],
        },
      },
      roomOverrides: {
        atrium: { doors: [] },
        sanh3: { doors: [] },
      },
    };

    const out = normalizeLayout(raw);
    expect(out.floors['1'].rooms).toEqual([
      { id: 'atrium', x: 0, z: 0, rot: 0 },
      { id: 'lobby1', x: 5, z: 5, rot: 180 },
    ]);
    expect(out.floors['1'].connections).toEqual([
      { a: 'atrium.d1', b: 'lobby1.d1' },
    ]);
    expect(out.roomOverrides?.atrium).toBeDefined();
    expect(out.roomOverrides?.sanh3).toBeUndefined();
  });

  it('normalizeSite tự động loại bỏ node/hotspot sanh3 khỏi tour360 và xoá roomId: sanh3 trong settings.spawn / settings.waypoints', () => {
    const rawSite = {
      revision: 1,
      floors: [{ id: '1', shell: '1' }],
      tour360: {
        startNodeId: 'sanh3',
        nodes: [
          {
            id: 'node_atrium',
            name: 'Atrium',
            roomId: 'atrium',
            hotspots: [
              { targetId: 'node_lobby', label: 'Đi tới Sảnh' },
              { targetId: 'sanh3', label: 'Đi tới Sảnh 3' },
            ],
          },
          {
            id: 'sanh3',
            name: 'Sảnh 3',
            roomId: 'sanh3',
            hotspots: [{ targetId: 'node_atrium', label: 'Đi tới Atrium' }],
          },
          {
            id: 'node_sanh3_room',
            name: 'Điểm thuộc phòng sanh3',
            roomId: 'sanh3',
            hotspots: [],
          },
          {
            id: 'node_lobby',
            name: 'Lobby',
            roomId: 'lobby1',
            hotspots: [],
          },
        ],
      },
      settings: {
        spawn: {
          floorId: '1',
          roomId: 'sanh3',
          yawDeg: 90,
          defaultViewMode: 'third',
        },
        waypoints: [
          {
            id: 'wp1',
            label: 'Atrium Tour',
            floorId: '1',
            roomId: 'atrium',
          },
          {
            id: 'wp2',
            label: 'Sanh 3 Tour',
            floorId: '1',
            roomId: 'sanh3',
          },
        ],
      },
    };

    const out = normalizeSite(rawSite);
    // tour360: node sanh3 và node có roomId 'sanh3' bị loại bỏ
    expect(out.tour360.nodes.map((n) => n.id)).toEqual(['node_atrium', 'node_lobby']);
    // startNodeId sanh3 tự đổi về node đầu tiên còn lại
    expect(out.tour360.startNodeId).toBe('node_atrium');
    // hotspot trỏ tới sanh3 bị lọc
    expect(out.tour360.nodes[0].hotspots).toEqual([
      { targetId: 'node_lobby', label: 'Đi tới Sảnh', yaw: null, pitch: null },
    ]);
    // settings.spawn.roomId bị xoá về rỗng
    expect(out.settings.spawn.roomId).toBe('');
    expect(out.settings.spawn.floorId).toBe('1');
    // settings.waypoints: waypoint thuộc sanh3 bị bỏ
    expect(out.settings.waypoints.map((w) => w.id)).toEqual(['wp1']);
  });
});
