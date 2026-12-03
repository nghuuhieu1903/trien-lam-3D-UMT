// Kiểm tra mở rộng schema cho đạo cụ 3D (props) và vật liệu sàn/trần (surfaces).
import { describe, it, expect } from 'vitest';
import {
  EXTRA_OVERRIDE_LIMITS,
  FLOOR_SURFACE_KINDS,
  OVERRIDE_LIMITS,
  PROP_KINDS,
  PROP_MATERIALS,
  ROOM_OVERRIDE_KEYS,
  ROOM_SIZE_RANGE,
  SHELL_OVERRIDE_KEYS,
  findInvalidOverrides,
  normalizeLayout,
  normalizePieceOverride,
} from '../../lib/data/schema.js';

const base = (over) => ({ floors: { 1: { rooms: [{ id: 'studio', x: 0, z: 0 }] } }, ...over });
const room = (o) => normalizeLayout(base({ roomOverrides: { studio: o } })).roomOverrides?.studio;
const shell = (o) => normalizeLayout(base({ shellOverrides: { 1: o } })).shellOverrides?.[1];
const badRoom = (o) => findInvalidOverrides({ roomOverrides: { studio: o } });
const badShell = (o) => findInvalidOverrides({ shellOverrides: { 1: o } });

describe('hằng số và khoá override', () => {
  it('giữ nguyên OVERRIDE_LIMITS và mở rộng ROOM_OVERRIDE_KEYS / SHELL_OVERRIDE_KEYS / PROP_KINDS / PROP_MATERIALS / ROOM_SIZE_RANGE', () => {
    expect(OVERRIDE_LIMITS).toEqual({ doors: 12, frames: 80 });
    expect(EXTRA_OVERRIDE_LIMITS.props).toBe(60);
    expect(ROOM_OVERRIDE_KEYS).toContain('props');
    expect(ROOM_OVERRIDE_KEYS).toContain('surfaces');
    expect(ROOM_OVERRIDE_KEYS).toContain('size');
    expect(SHELL_OVERRIDE_KEYS).toContain('props');
    expect(SHELL_OVERRIDE_KEYS).not.toContain('surfaces');
    expect(SHELL_OVERRIDE_KEYS).not.toContain('size');
    expect(PROP_KINDS).toEqual([
      'pedestal',
      'glass-case',
      'info-desk',
      'bench',
      'planter',
      'divider',
      'glb-model',
      'block-box',
      'block-wall',
      'block-cylinder',
      'block-sphere',
      'block-arch',
    ]);
    expect(PROP_MATERIALS).toEqual(['wallPaint', 'wood', 'glass', 'metal']);
    expect(ROOM_SIZE_RANGE).toEqual({ min: 7, max: 40 });
    expect(FLOOR_SURFACE_KINDS).toEqual(['floorTile', 'floorPolished', 'floorWood', 'floorCarpet']);
  });
});

describe('normalizeLayout – props', () => {
  it('giữ đạo cụ hợp lệ, làm tròn r3, viết hoa hex color, trim label', () => {
    const o = room({
      props: [
        {
          id: 'prop1',
          kind: 'pedestal',
          x: 1.23456,
          z: -2.5,
          rot: 45.1234,
          scale: 1.2555,
          color: '#1e376c',
          modelUrl: '/uploads/assets/abcdef012345.glb',
          label: '  Mô hình vệ tinh  ',
          junk: 123,
        },
        { id: 'prop2', kind: 'bench', x: 0, z: 2, label: '   ' },
      ],
    });
    expect(o.props).toEqual([
      {
        id: 'prop1',
        kind: 'pedestal',
        x: 1.235,
        z: -2.5,
        rot: 45.123,
        scale: 1.256,
        color: '#1E376C',
        modelUrl: '/uploads/assets/abcdef012345.glb',
        label: 'Mô hình vệ tinh',
      },
      { id: 'prop2', kind: 'bench', x: 0, z: 2 },
    ]);
    expect(badRoom({ props: o.props })).toBeNull();
  });

  it('sảnh tầng cũng hỗ trợ props', () => {
    const s = shell({
      props: [{ id: 'p1', kind: 'planter', x: 3.5, z: -4.2, rot: 90 }],
    });
    expect(s.props).toEqual([{ id: 'p1', kind: 'planter', x: 3.5, z: -4.2, rot: 90 }]);
    expect(badShell({ props: s.props })).toBeNull();
  });

  it('bỏ mục xấu và findInvalidOverrides báo lỗi tiếng Việt', () => {
    const badItems = [
      { id: '../bad', kind: 'pedestal', x: 0, z: 0 },
      { id: 'p1', kind: 'rocket', x: 0, z: 0 },
      { id: 'p2', kind: 'bench', x: 1001, z: 0 },
      { id: 'p3', kind: 'bench', x: 0, z: NaN },
      { id: 'p4', kind: 'bench', x: 0, z: 0, rot: 720 },
      { id: 'p5', kind: 'glb-model', x: 0, z: 0, scale: 0.2 },
      { id: 'p6', kind: 'glb-model', x: 0, z: 0, scale: 4.1 },
      { id: 'p7', kind: 'divider', x: 0, z: 0, color: 'red' },
      { id: 'p8', kind: 'glb-model', x: 0, z: 0, modelUrl: 'https://evil.com/a.glb' },
      { id: 'p9', kind: 'glb-model', x: 0, z: 0, modelUrl: '' },
      { id: 'p10', kind: 'bench', x: 0, z: 0, label: 'a'.repeat(81) },
      { id: 'p11', kind: 'bench', x: 0, z: 0, label: 123 },
      { id: 'p12', kind: 'block-box', x: 0, z: 0, y: -1 },
      { id: 'p13', kind: 'block-box', x: 0, z: 0, y: 7 },
      { id: 'p14', kind: 'block-box', x: 0, z: 0, w: 0.1 },
      { id: 'p15', kind: 'block-box', x: 0, z: 0, w: 25 },
      { id: 'p16', kind: 'block-box', x: 0, z: 0, d: 0.1 },
      { id: 'p17', kind: 'block-box', x: 0, z: 0, d: 25 },
      { id: 'p18', kind: 'block-box', x: 0, z: 0, h: 0.05 },
      { id: 'p19', kind: 'block-box', x: 0, z: 0, h: 9 },
      { id: 'p20', kind: 'block-box', x: 0, z: 0, material: 'lava' },
      { id: 'p21', kind: 'block-box', x: 0, z: 0, collidable: 'yes' },
    ];
    for (const item of badItems) {
      expect(room({ props: [item] })).toBeUndefined();
      expect(typeof badRoom({ props: [item] })).toBe('string');
    }
    expect(badRoom({ props: 'not-array' })).toContain('Đạo cụ 3D');
    expect(badRoom({ props: [{ id: 'a', kind: 'bench', x: 0, z: 0 }, { id: 'a', kind: 'bench', x: 1, z: 1 }] })).toContain('trùng id');
  });

  it('hỗ trợ khối 3D tự chọn (block-box, block-arch...) với y, w, d, h, material, collidable và làm tròn r3', () => {
    const o = room({
      props: [
        {
          id: 'blk1',
          kind: 'block-box',
          x: 2.1234,
          y: 0.4567,
          z: -1.9876,
          w: 3.4567,
          d: 1.2345,
          h: 0.6789,
          rot: 90,
          material: 'wood',
          color: '#d9a35e',
          collidable: true,
          junk: 123,
        },
        {
          id: 'arch1',
          kind: 'block-arch',
          x: 0,
          y: 0,
          z: 3,
          w: 2.4,
          d: 0.35,
          h: 2.8,
          material: 'glass',
          collidable: false,
        },
      ],
    });
    expect(o.props).toEqual([
      {
        id: 'blk1',
        kind: 'block-box',
        x: 2.123,
        y: 0.457,
        z: -1.988,
        w: 3.457,
        d: 1.235,
        h: 0.679,
        rot: 90,
        material: 'wood',
        color: '#D9A35E',
        collidable: true,
      },
      {
        id: 'arch1',
        kind: 'block-arch',
        x: 0,
        y: 0,
        z: 3,
        w: 2.4,
        d: 0.35,
        h: 2.8,
        material: 'glass',
        collidable: false,
      },
    ]);
    expect(badRoom({ props: o.props })).toBeNull();

    const s = shell({
      props: [{ id: 'sblk', kind: 'block-cylinder', x: 1, y: 1.8, z: -2, w: 1, d: 1, h: 2.5, material: 'metal', collidable: false }],
    });
    expect(s.props).toEqual([
      { id: 'sblk', kind: 'block-cylinder', x: 1, y: 1.8, z: -2, w: 1, d: 1, h: 2.5, material: 'metal', collidable: false },
    ]);
    expect(badShell({ props: s.props })).toBeNull();
  });

  it('giới hạn tối đa 60 đạo cụ 3D mỗi mảnh', () => {
    const many = Array.from({ length: 65 }, (_, i) => ({ id: `p${i}`, kind: 'pedestal', x: i, z: 0 }));
    expect(room({ props: many }).props).toHaveLength(60);
    expect(badRoom({ props: many })).toContain('60');
  });
});

describe('normalizeLayout – surfaces', () => {
  it('giữ surfaces hợp lệ cho phòng, viết hoa hex; bỏ khi rỗng', () => {
    const o = room({
      surfaces: { floorKind: 'floorWood', floorColor: '#d9a35e', ceilingColor: '#ffffff' },
    });
    expect(o.surfaces).toEqual({ floorKind: 'floorWood', floorColor: '#D9A35E', ceilingColor: '#FFFFFF' });
    expect(badRoom({ surfaces: o.surfaces })).toBeNull();
    expect(room({ surfaces: {} })).toBeUndefined();
    expect(normalizePieceOverride({ surfaces: {} })).toEqual({});
  });

  it('chặn surfaces trên sảnh tầng và báo lỗi khi giá trị sai', () => {
    expect(shell({ surfaces: { floorKind: 'floorTile' } })).toBeUndefined();
    expect(badShell({ surfaces: { floorKind: 'floorTile' } })).toContain('surfaces');
    expect(badRoom({ surfaces: 'bad' })).toContain('surfaces');
    expect(badRoom({ surfaces: { floorKind: 'lava' } })).toContain('không hợp lệ');
    expect(badRoom({ surfaces: { floorColor: '#123' } })).toContain('Màu sàn');
    expect(badRoom({ surfaces: { ceilingColor: 'white' } })).toContain('Màu trần');
    expect(badRoom({ surfaces: { unknownKey: 1 } })).toContain('unknownKey');
  });
});
