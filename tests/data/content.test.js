// Nội dung sửa được trong layout.roomOverrides / shellOverrides: points (chữ điểm thông tin) và texts (chữ vẽ trong phòng).
import { describe, it, expect } from 'vitest';
import {
  EXTRA_OVERRIDE_LIMITS,
  OVERRIDE_LIMITS,
  findInvalidOverrides,
  normalizeLayout,
  normalizePieceOverride,
} from '../../lib/data/schema.js';
import { CONTENT_LIMITS } from '../../lib/rooms/text.js';

const base = (over) => ({ floors: { 1: { rooms: [{ id: 'admissions', x: 0, z: 0 }] } }, ...over });
const room = (o) => normalizeLayout(base({ roomOverrides: { admissions: o } })).roomOverrides?.admissions;
const bad = (o) => findInvalidOverrides({ roomOverrides: { admissions: o } });

describe('normalizeLayout – points', () => {
  it('giữ title / tag / desc / specs / hidden, cắt khoảng trắng hai đầu, giữ dòng mới trong desc', () => {
    const o = room({
      points: {
        'adm-consult-table': {
          title: '  Bàn tư vấn 2027 ',
          tag: ' Khu tư vấn ',
          desc: ' Dòng 1\r\nDòng 2 ',
          specs: [{ label: ' Quà ', value: ' Gấu UMT ' }, { label: '', value: '' }],
          hidden: false,
        },
        'adm-bear-tree': { hidden: true },
      },
    });
    expect(o.points).toEqual({
      'adm-consult-table': { title: 'Bàn tư vấn 2027', tag: 'Khu tư vấn', desc: 'Dòng 1\nDòng 2', specs: [{ label: 'Quà', value: 'Gấu UMT' }] },
      'adm-bear-tree': { hidden: true },
    });
    expect(bad({ points: { a: { title: 'x', hidden: true } } })).toBeNull();
  });

  it('tag / desc rỗng được giữ (xoá chữ), danh sách specs rỗng = bỏ hết thông số', () => {
    expect(room({ points: { a: { tag: '', desc: '', specs: [] } } }).points).toEqual({ a: { tag: '', desc: '', specs: [] } });
  });

  it('cắt theo giới hạn độ dài và ≤ 8 dòng thông số; findInvalidOverrides báo vượt giới hạn', () => {
    const long = (n) => 'x'.repeat(n + 5);
    const o = room({
      points: {
        a: {
          title: long(CONTENT_LIMITS.title),
          tag: long(CONTENT_LIMITS.tag),
          desc: long(CONTENT_LIMITS.desc),
          specs: Array.from({ length: 12 }, (_, i) => ({ label: long(CONTENT_LIMITS.spec), value: `v${i}` })),
        },
      },
    }).points.a;
    expect(o.title).toHaveLength(120);
    expect(o.tag).toHaveLength(60);
    expect(o.desc).toHaveLength(2000);
    expect(o.specs).toHaveLength(8);
    expect(o.specs[0].label).toHaveLength(80);
    expect(bad({ points: { a: { title: long(120) } } })).toContain('quá 120 ký tự');
    expect(bad({ points: { a: { specs: Array.from({ length: 9 }, () => ({ label: 'a', value: 'b' })) } } })).toContain('8');
  });

  it('bỏ mục xấu: mã điểm xấu, kiểu sai, trường lạ, tiêu đề rỗng; báo lỗi cho admin', () => {
    const o = room({
      points: {
        '../x': { title: 'a' },
        ok: { title: 'Tốt', junk: 1 },
        n: { title: 5 },
        e: { title: '   ' },
        s: { specs: 'abc' },
        h: { hidden: 'yes' },
        __proto__: { title: 'p' },
      },
    });
    expect(o.points).toEqual({ ok: { title: 'Tốt' } });
    expect(bad({ points: { ok: { title: 'Tốt', junk: 1 } } })).toContain('junk');
    expect(bad({ points: { e: { title: '  ' } } })).toContain('Tiêu đề');
    expect(bad({ points: { n: { title: 5 } } })).toBeTruthy();
    expect(bad({ points: { '../x': { title: 'a' } } })).toBeTruthy();
    expect(bad({ points: [] })).toBeTruthy();
  });

  it('điểm không còn gì để sửa thì không lưu', () => {
    expect(room({ points: { a: {}, b: { hidden: false } } })).toBeUndefined();
  });
});

describe('normalizeLayout – texts', () => {
  it('giữ chữ theo khoá, cắt khoảng trắng, giữ dòng mới, cho phép chuỗi rỗng, cắt ở 200 ký tự', () => {
    const o = room({ texts: { 'board.title': '  MÙA TUYỂN SINH 2027 ', 'board.note': 'a\r\nb', 'wheel.1': '', 'x.long': 'y'.repeat(300) } });
    expect(o.texts).toEqual({ 'board.title': 'MÙA TUYỂN SINH 2027', 'board.note': 'a\nb', 'wheel.1': '', 'x.long': 'y'.repeat(200) });
    expect(bad({ texts: { k: 'y'.repeat(201) } })).toContain('quá 200 ký tự');
  });

  it('bỏ khoá xấu / giá trị không phải chuỗi, báo lỗi', () => {
    const o = room({ texts: { 'bad key': 'a', ok: 'b', n: 5, __proto__: 'x' } });
    expect(o.texts).toEqual({ ok: 'b' });
    expect(bad({ texts: { 'bad key': 'a' } })).toBeTruthy();
    expect(bad({ texts: { n: 5 } })).toBeTruthy();
    expect(bad({ texts: 'abc' })).toBeTruthy();
  });

  it('sảnh tầng cũng sửa được nội dung; chỉnh sửa cũ (cửa, khung, tường) giữ nguyên', () => {
    const l = normalizeLayout(base({
      shellOverrides: { 1: { texts: { 'entrance.sign': 'CỔNG CHÍNH ➜' }, points: { p: { title: 'T' } } } },
      roomOverrides: { admissions: { walls: { N: { kind: 'glass' } }, texts: { a: 'b' } } },
    }));
    expect(l.shellOverrides[1]).toEqual({ points: { p: { title: 'T' } }, texts: { 'entrance.sign': 'CỔNG CHÍNH ➜' } });
    expect(l.roomOverrides.admissions).toEqual({ walls: { N: { kind: 'glass' } }, texts: { a: 'b' } });
    expect(findInvalidOverrides({ shellOverrides: { 1: { texts: { a: 'b' } } } })).toBeNull();
  });

  it('normalizePieceOverride cho trang quản trị cho cùng kết quả', () => {
    expect(normalizePieceOverride({ texts: { a: ' b ' }, points: { p: { title: ' T ' } } })).toEqual({ points: { p: { title: 'T' } }, texts: { a: 'b' } });
    expect(normalizePieceOverride({ texts: { a: 'b' } }, { shell: true })).toEqual({ texts: { a: 'b' } });
  });
});

describe('normalizeLayout – toạ độ points & customPoints', () => {
  it('OVERRIDE_LIMITS giữ nguyên và EXTRA_OVERRIDE_LIMITS có customPoints/props/items', () => {
    expect(OVERRIDE_LIMITS).toEqual({ doors: 12, frames: 80 });
    expect(EXTRA_OVERRIDE_LIMITS).toEqual({ customPoints: 40, props: 60, items: 120 });
  });

  it('points hỗ trợ x, y, z, standX/standZ đi đôi và làm tròn r3', () => {
    const o = room({
      points: {
        p1: { x: 1.23456, y: 1.4, z: -2.5, standX: 0.5, standZ: -1.5 },
      },
    });
    expect(o.points.p1).toEqual({ x: 1.235, y: 1.4, z: -2.5, standX: 0.5, standZ: -1.5 });
    expect(bad({ points: { p1: { standX: 1 } } })).toMatch(/standX/);
    expect(bad({ points: { p1: { x: 5000 } } })).toMatch(/x/);
  });

  it('customPoints hợp lệ được giữ cho cả phòng và sảnh, từ chối mục lỗi hoặc quá giới hạn', () => {
    const cp = {
      id: 'diem1',
      title: '  Điểm mới ',
      tag: ' Khu mới ',
      desc: ' Chi tiết ',
      specs: [{ label: 'Kính', value: 2 }],
      x: 1.5,
      y: 1.4,
      z: -1.25,
      standX: 0,
      standZ: 0,
    };
    const o = room({ customPoints: [cp] });
    expect(o.customPoints).toEqual([
      {
        id: 'diem1',
        title: 'Điểm mới',
        tag: 'Khu mới',
        desc: 'Chi tiết',
        specs: [{ label: 'Kính', value: '2' }],
        x: 1.5,
        y: 1.4,
        z: -1.25,
        standX: 0,
        standZ: 0,
      },
    ]);
    const shell = normalizeLayout(base({ shellOverrides: { 1: { customPoints: [{ id: 's1', title: 'Sảnh', x: 0, z: 1 }] } } }));
    expect(shell.shellOverrides[1].customPoints).toEqual([{ id: 's1', title: 'Sảnh', desc: '', x: 0, z: 1 }]);
    expect(bad({ customPoints: [{ id: '../bad', title: 'x', x: 0, z: 0 }] })).toBeTruthy();
    expect(bad({ customPoints: [{ id: 'd1', title: '   ', x: 0, z: 0 }] })).toContain('Tiêu đề');
    expect(bad({ customPoints: [{ id: 'd1', title: 'x', x: 0 }] })).toBeTruthy();
    expect(bad({ customPoints: [{ id: 'd1', title: 'x', x: 0, z: 0, standX: 1 }] })).toBeTruthy();
    const many = Array.from({ length: 41 }, (_, i) => ({ id: `d${i}`, title: `T${i}`, x: 0, z: 0 }));
    expect(bad({ customPoints: many })).toContain('40');
    expect(room({ customPoints: many }).customPoints).toHaveLength(40);
  });
});
