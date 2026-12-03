// Chỉnh sửa phòng / sảnh tầng trong layout.json: layout.roomOverrides, layout.shellOverrides.
import { describe, it, expect } from 'vitest';
import { normalizeLayout, findInvalidOverrides, OVERRIDE_LIMITS } from '../../lib/data/schema.js';

const door = (id, extra = {}) => ({ id, wall: 'S', offset: 1, width: 2, height: 2.6, ...extra });
const frame = (id, extra = {}) => ({ id, wall: 'W', offset: 0, y: 1.8, w: 1.2, h: 0.9, ...extra });
const base = (over) => ({ floors: { 3: { rooms: [{ id: 'studio', x: 0, z: 0 }] } }, ...over });

describe('normalizeLayout – roomOverrides', () => {
  it('giữ chỉnh sửa hợp lệ (cửa, khung tường, khung đặt x/z, standee, tường)', () => {
    const l = normalizeLayout(base({
      roomOverrides: {
        studio: {
          doors: [door('main'), door('d2', { wall: 'W', offset: -2.5 })],
          frames: [frame('f1'), { id: 'st', kind: 'standee', x: 1, z: 2, rot: 45, w: 0.8, h: 2 }, { id: 'sc', wall: 'N', y: 2, w: 3, h: 1.5, standX: 0, standZ: 1 }],
          walls: { S: { kind: 'glass' }, E: { kind: 'solid', color: '#a1b2c3' } },
        },
      },
    }));
    expect(l.roomOverrides.studio.doors).toEqual([door('main'), door('d2', { wall: 'W', offset: -2.5 })]);
    expect(l.roomOverrides.studio.frames).toEqual([
      frame('f1'),
      { id: 'st', kind: 'standee', x: 1, z: 2, rot: 45, w: 0.8, h: 2 },
      { id: 'sc', wall: 'N', offset: 0, y: 2, w: 3, h: 1.5, standX: 0, standZ: 1 },
    ]);
    expect(l.roomOverrides.studio.walls).toEqual({ S: { kind: 'glass' }, E: { kind: 'solid', color: '#A1B2C3' } });
  });

  it('hỗ trợ tường mở (kind: "open") và đổi kích thước sàn phòng (size: { w, d }) hợp lệ trên room, từ chối trên shell', () => {
    const l = normalizeLayout(base({
      roomOverrides: {
        studio: {
          walls: { N: { kind: 'open' }, W: { kind: 'open', color: '#1e376c' } },
          size: { w: 20.1234, d: 18 },
        },
      },
      shellOverrides: {
        3: {
          size: { w: 20, d: 18 },
        },
      },
    }));
    expect(l.roomOverrides.studio.walls).toEqual({
      N: { kind: 'open' },
      W: { kind: 'open', color: '#1E376C' },
    });
    expect(l.roomOverrides.studio.size).toEqual({ w: 20.123, d: 18 });
    expect(l.shellOverrides).toBeUndefined();
    expect(findInvalidOverrides({
      roomOverrides: {
        studio: {
          walls: { N: { kind: 'open' }, W: { kind: 'open', color: '#1E376C' } },
          size: { w: 20.123, d: 18 },
        },
      },
    })).toBeNull();
    expect(findInvalidOverrides({ shellOverrides: { 3: { size: { w: 20, d: 18 } } } })).toContain('size');
  });

  it('loại bỏ size không hợp lệ (< 7m, > 40m, hoặc chứa khoá lạ như h) và báo lỗi ở findInvalidOverrides', () => {
    const badSizes = [
      { w: 6, d: 10 },
      { w: 45, d: 10 },
      { w: 12, d: 6.5 },
      { w: 12, d: 40.5 },
      { w: 12, d: 12, h: 5 },
      'invalid',
    ];
    for (const s of badSizes) {
      expect(normalizeLayout(base({ roomOverrides: { studio: { size: s } } })).roomOverrides).toBeUndefined();
      expect(typeof findInvalidOverrides({ roomOverrides: { studio: { size: s } } })).toBe('string');
    }
  });

  it('chỉ có khoá được gửi (danh sách rỗng vẫn là "thay bằng rỗng")', () => {
    const l = normalizeLayout(base({ roomOverrides: { studio: { frames: [] } } }));
    expect(l.roomOverrides).toEqual({ studio: { frames: [] } });
  });

  it('không có chỉnh sửa nào thì không thêm khoá (dữ liệu cũ giữ nguyên dạng)', () => {
    expect(normalizeLayout(base({})).roomOverrides).toBeUndefined();
    expect(normalizeLayout(base({ roomOverrides: { studio: {} } })).roomOverrides).toBeUndefined();
    expect(normalizeLayout(base({ shellOverrides: {} })).shellOverrides).toBeUndefined();
  });

  it('bỏ mục xấu: id xấu, trùng id, số không hữu hạn, tường lạ, màu không phải hex, trường lạ', () => {
    const l = normalizeLayout(base({
      roomOverrides: {
        studio: {
          doors: [door('ok', { junk: 1 }), door('../x'), door('ok'), door('nan', { width: NaN }), door('w', { wall: 'X' }), door('inf', { offset: Infinity })],
          frames: [frame('a'), frame('b', { y: undefined }), frame('c', { wall: 'Q' }), frame('d', { h: -1 }), { id: 'e', kind: 'weird', x: 0, z: 0, w: 1, h: 1 }],
          walls: { S: { kind: 'brick' }, N: { kind: 'glass', color: 'red' }, Q: { kind: 'solid' }, E: { kind: 'solid' } },
        },
        '../evil': { doors: [door('main')] },
        __proto__: { doors: [door('main')] },
      },
    }));
    expect(l.roomOverrides.studio.doors).toEqual([door('ok')]);
    expect(l.roomOverrides.studio.frames.map((f) => f.id)).toEqual(['a']);
    expect(l.roomOverrides.studio.walls).toEqual({ E: { kind: 'solid' } });
    expect(Object.keys(l.roomOverrides)).toEqual(['studio']);
  });

  it('giới hạn ≤ 12 cửa, ≤ 80 khung mỗi mảnh', () => {
    const doors = Array.from({ length: 20 }, (_, i) => door(`d${i}`));
    const frames = Array.from({ length: 100 }, (_, i) => frame(`f${i}`));
    const l = normalizeLayout(base({ roomOverrides: { studio: { doors, frames } } }));
    expect(l.roomOverrides.studio.doors).toHaveLength(OVERRIDE_LIMITS.doors);
    expect(l.roomOverrides.studio.frames).toHaveLength(OVERRIDE_LIMITS.frames);
    expect(OVERRIDE_LIMITS).toEqual({ doors: 12, frames: 80 });
  });

  it('opts.rooms: bỏ âm thầm chỉnh sửa của phòng không có file', () => {
    const raw = base({ roomOverrides: { studio: { doors: [door('main')] }, ghost: { doors: [door('main')] } } });
    expect(Object.keys(normalizeLayout(raw, { rooms: ['studio', 'imac'] }).roomOverrides)).toEqual(['studio']);
    expect(Object.keys(normalizeLayout(raw).roomOverrides)).toEqual(['studio', 'ghost']);
  });
});

describe('normalizeLayout – shellOverrides', () => {
  it('chỉ có frames, bỏ tầng không có trong bố cục', () => {
    const l = normalizeLayout(base({
      shellOverrides: {
        3: { frames: [{ id: 'w1', x: 1, z: 2, rot: 90, y: 1.7, w: 1, h: 1.4 }], doors: [door('x')] },
        99: { frames: [] },
      },
    }));
    expect(l.shellOverrides).toEqual({ 3: { frames: [{ id: 'w1', x: 1, z: 2, rot: 90, y: 1.7, w: 1, h: 1.4 }] } });
  });
});

describe('findInvalidOverrides (dữ liệu thô)', () => {
  it('hợp lệ hoặc không có thì null', () => {
    expect(findInvalidOverrides({ floors: {} })).toBeNull();
    expect(findInvalidOverrides({ roomOverrides: { studio: { doors: [door('main')], walls: { N: { kind: 'glass', color: '#FFFFFF' } } } } })).toBeNull();
  });
  it('báo lỗi tiếng Việt cho từng loại sai', () => {
    const bad = [
      { roomOverrides: 'x' },
      { roomOverrides: { '../x': {} } },
      { roomOverrides: { studio: { doors: [door('a'), door('a')] } } },
      { roomOverrides: { studio: { doors: [door('a', { width: 'x' })] } } },
      { roomOverrides: { studio: { doors: Array.from({ length: 13 }, (_, i) => door(`d${i}`)) } } },
      { roomOverrides: { studio: { frames: Array.from({ length: 81 }, (_, i) => frame(`f${i}`)) } } },
      { roomOverrides: { studio: { walls: { X: { kind: 'glass' } } } } },
      { roomOverrides: { studio: { walls: { N: { kind: 'glass', color: '#12345' } } } } },
      { roomOverrides: { studio: { size: { w: 1 } } } },
      { roomOverrides: { studio: { doors: 'x' } } },
      { shellOverrides: { 3: { doors: [door('a')] } } },
    ];
    for (const layout of bad) {
      const msg = findInvalidOverrides(layout);
      expect(typeof msg, JSON.stringify(layout).slice(0, 80)).toBe('string');
    }
    expect(findInvalidOverrides(bad[2])).toBe('Chỉnh sửa phòng studio: Cửa a bị trùng id');
  });
});

describe('giới hạn số (vòng sửa 1)', () => {
  it('toạ độ |v| ≤ 1000, kích thước 0 < v ≤ 100, |rot| ≤ 360: vượt thì bỏ mục và findInvalidOverrides báo lỗi', () => {
    const bad = [
      { doors: [door('d', { offset: 1001 })] },
      { doors: [door('d', { width: 101 })] },
      { doors: [door('d', { height: 0 })] },
      { frames: [frame('f', { y: -5000 })] },
      { frames: [frame('f', { w: 150 })] },
      { frames: [{ id: 's', kind: 'standee', x: 2000, z: 0, w: 1, h: 2 }] },
      { frames: [{ id: 's', kind: 'standee', x: 0, z: 0, rot: 720, w: 1, h: 2 }] },
      { frames: [{ id: 's', kind: 'standee', x: 0, z: 0, w: 1, h: 2, standX: 1e6, standZ: 0 }] },
      { frames: [{ id: 's', x: 0, w: 1, h: 2 }] }, // x mà thiếu z
    ];
    for (const o of bad) {
      expect(findInvalidOverrides({ roomOverrides: { studio: o } }), JSON.stringify(o)).toMatch(/không hợp lệ/);
      expect(normalizeLayout(base({ roomOverrides: { studio: o } })).roomOverrides?.studio?.doors ?? []).toEqual([]);
    }
    const edge = { doors: [door('d', { offset: -1000, width: 100, height: 100 })], frames: [{ id: 's', kind: 'standee', x: 1000, z: -1000, rot: -360, w: 100, h: 100 }] };
    expect(findInvalidOverrides({ roomOverrides: { studio: edge } })).toBeNull();
  });

  it('khung đặt bằng x, z giữ cả wall / offset (màn LED hội trường)', () => {
    const screen = { id: 'screen', wall: 'E', offset: 0, x: 11.5, z: 0, rot: 90, y: 3, w: 8, h: 4, standX: 1.2, standZ: 0 };
    expect(normalizeLayout(base({ roomOverrides: { studio: { frames: [screen] } } })).roomOverrides.studio.frames).toEqual([screen]);
  });
});
