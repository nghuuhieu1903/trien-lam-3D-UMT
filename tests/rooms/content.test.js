// Nội dung sửa được (layout.roomOverrides[id].points / .texts) áp lên mảnh: meta hiệu lực gộp chữ điểm thông tin,
// bỏ điểm ẩn; build() đọc chữ vẽ qua ctx.text(key). Mọi phòng / sảnh khai báo đủ khoá chữ mình dùng.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadPiece, instantiatePiece, applyOverride, effectiveMeta, hasOverride } from '../../lib/rooms/loader.js';
import { validateMeta } from '../../lib/rooms/contract.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import * as sample from '../../public/rooms/_sample.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
const clone = (v) => JSON.parse(JSON.stringify(v));

// Mảnh giả: meta của phòng mẫu + 2 chữ khai báo; build ghi lại chữ đọc được qua ctx.text.
function fakePiece(seen) {
  const meta = {
    ...clone(sample.meta),
    points: [
      { id: 'p1', title: 'Điểm 1', tag: 'Nhãn 1', desc: 'Mô tả 1', specs: [{ label: 'A', value: 'B' }], x: 0, y: 1.2, z: 0 },
      { id: 'p2', title: 'Điểm 2', desc: 'Mô tả 2', x: 1, z: 1 },
    ],
    texts: {
      'sign.title': { label: 'Biển tên', default: 'PHÒNG MẪU' },
      'board.note': { label: 'Ghi chú bảng', default: 'Dòng 1\nDòng 2', multiline: true },
    },
  };
  const build = (T, ctx) => {
    seen.push({ title: ctx.text('sign.title'), note: ctx.text('board.note') });
    return sample.build(T, ctx);
  };
  return { ok: true, meta, build, errors: [], warnings: [] };
}

describe('effectiveMeta / applyOverride – nội dung', () => {
  it('points / texts là chỉnh sửa (hasOverride)', () => {
    expect(hasOverride({ points: {} })).toBe(true);
    expect(hasOverride({ texts: {} })).toBe(true);
  });

  it('gộp chữ điểm theo id, giữ vị trí của code, bỏ điểm ẩn; meta gốc không đổi', () => {
    const piece = fakePiece([]);
    const before = JSON.stringify(piece.meta);
    const eff = applyOverride(piece, { points: { p1: { title: 'Mới', specs: [{ label: 'X', value: 'Y' }] }, p2: { hidden: true }, la: { title: 'lạ' } } });
    expect(eff.overrideErrors).toBeUndefined();
    expect(eff.meta.points).toEqual([{ id: 'p1', title: 'Mới', tag: 'Nhãn 1', desc: 'Mô tả 1', specs: [{ label: 'X', value: 'Y' }], x: 0, y: 1.2, z: 0 }]);
    expect(eff.meta.doors).toBe(piece.meta.doors);
    expect(eff.baseMeta).toBe(piece.meta);
    expect(JSON.stringify(piece.meta)).toBe(before);
  });

  it('chữ vẽ: chỉ khoá đã khai báo, nối dòng khi không multiline', () => {
    const piece = fakePiece([]);
    const m = effectiveMeta(piece.meta, { texts: { 'sign.title': 'A\nB', la: 'x' } });
    expect(m.texts['sign.title']).toEqual({ label: 'Biển tên', default: 'PHÒNG MẪU', value: 'A B' });
    expect(m.texts.la).toBeUndefined();
    expect(piece.meta.texts['sign.title'].value).toBeUndefined();
  });

  it('ctx.text trả chữ đã sửa hoặc mặc định; hai lần dựng với chỉnh sửa khác nhau không lẫn', () => {
    const seen = [];
    const piece = fakePiece(seen);
    const ctx = createRoomCtx(THREE);
    const a = instantiatePiece(THREE, ctx, applyOverride(piece, { texts: { 'sign.title': 'PHÒNG A' } }), { id: '_sample' });
    const b = instantiatePiece(THREE, ctx, applyOverride(piece, { texts: { 'board.note': 'Ghi chú B' } }), { id: '_sample' });
    const c = instantiatePiece(THREE, ctx, piece, { id: '_sample' });
    expect([a, b, c].map((x) => x.isPlaceholder)).toEqual([false, false, false]);
    expect(seen).toEqual([
      { title: 'PHÒNG A', note: 'Dòng 1\nDòng 2' },
      { title: 'PHÒNG MẪU', note: 'Ghi chú B' },
      { title: 'PHÒNG MẪU', note: 'Dòng 1\nDòng 2' },
    ]);
    expect(ctx.text).toBeUndefined();
  });

  it('build gọi ctx.text với khoá chưa khai báo thì phòng thành hộp giữ chỗ, kèm lý do', () => {
    const piece = fakePiece([]);
    const bad = { ...piece, build: (T, ctx) => { ctx.text('khong.co'); return sample.build(T, ctx); } };
    const inst = instantiatePiece(THREE, createRoomCtx(THREE), bad, { id: '_sample' });
    expect(inst.isPlaceholder).toBe(true);
    expect(inst.errors.join(' ')).toContain('khong.co');
  });

  it('loadPiece: build gọi thẳng (không qua instantiatePiece) vẫn có ctx.text với chữ mặc định', async () => {
    const piece = await loadPiece(url('public', 'rooms', 'admissions.js'), { expectedId: 'admissions' });
    expect(piece.ok).toBe(true);
    expect(() => piece.build(THREE, createRoomCtx(THREE))).not.toThrow();
  });
});

describe('validateMeta – khai báo texts', () => {
  const m = (texts) => ({ ...clone(sample.meta), texts });
  it('khai báo đúng thì không lỗi', () => {
    expect(validateMeta(m({ a: { label: 'A', default: 'x' }, 'b.c': { label: 'B', default: 'y', multiline: true, maxLength: 40 } }), { expectedId: '_sample' }).errors).toEqual([]);
  });
  it('báo lỗi: không phải đối tượng, khoá xấu, thiếu label / default, default rỗng hoặc dài quá maxLength', () => {
    const errs = (texts) => validateMeta(m(texts), { expectedId: '_sample' }).errors.join(' | ');
    expect(errs([])).toContain('texts');
    expect(errs({ 'a b': { label: 'A', default: 'x' } })).toContain('a b');
    expect(errs({ a: { default: 'x' } })).toContain('label');
    expect(errs({ a: { label: 'A', default: '' } })).toContain('default');
    expect(errs({ a: { label: 'A', default: 'xxxx', maxLength: 3 } })).toContain('maxLength');
    expect(errs({ a: { label: 'A', default: 'x', multiline: 'yes' } })).toContain('multiline');
  });
});

// ------------------------------------------------------------------ mọi phòng / sảnh thật

const ROOM_IDS = fs.readdirSync(path.resolve('public', 'rooms')).filter((f) => f.endsWith('.js') && !f.startsWith('_')).map((f) => f.slice(0, -3));
const SHELL_IDS = fs.readdirSync(path.resolve('public', 'floors')).filter((d) => fs.existsSync(path.resolve('public', 'floors', d, 'shell.js')));
const PIECES = [
  ...ROOM_IDS.map((id) => ({ name: `phòng ${id}`, url: url('public', 'rooms', `${id}.js`), opts: { expectedId: id } })),
  ...SHELL_IDS.map((id) => ({ name: `sảnh tầng ${id}`, url: url('public', 'floors', id, 'shell.js'), opts: { isShell: true } })),
];

// Dựng mảnh với ctx ghi lại mọi khoá ctx.text đã đọc và mọi chuỗi đã vẽ qua ctx.fitText.
function recordBuild(piece, values = {}) {
  const used = new Set();
  const drawn = [];
  const base = { ...createRoomCtx(THREE), shellScale: 1 };
  const ctx = {
    ...base,
    text: (key) => {
      used.add(key);
      if (!Object.prototype.hasOwnProperty.call(piece.meta.texts ?? {}, key)) throw new Error(`khoá chưa khai báo: ${key}`);
      return values[key] ?? piece.meta.texts[key].default;
    },
    fitText: (g, text, x, y, opts) => {
      drawn.push(String(text));
      return base.fitText(g, text, x, y, opts);
    },
  };
  piece.build(THREE, ctx);
  return { used, drawn };
}

describe.each(PIECES)('nội dung sửa được của $name', ({ url: u, opts }) => {
  it('chữ mặc định là chuỗi khác rỗng, có tên hiển thị; khoá dùng trong build = khoá khai báo', async () => {
    const piece = await loadPiece(u, opts);
    expect(piece.errors).toEqual([]);
    const texts = piece.meta.texts ?? {};
    for (const [k, d] of Object.entries(texts)) {
      expect(typeof d.default, k).toBe('string');
      expect(d.default.trim().length, k).toBeGreaterThan(0);
      expect(typeof d.label, k).toBe('string');
      expect(d.label.length, k).toBeGreaterThan(0);
    }
    const { used } = recordBuild(piece);
    expect([...used].sort()).toEqual(Object.keys(texts).sort());
  });

  it('chữ đã sửa đi tới chỗ vẽ (ctx.fitText) cho từng khoá', async () => {
    const piece = await loadPiece(u, opts);
    const keys = Object.keys(piece.meta.texts ?? {});
    const values = Object.fromEntries(keys.map((k) => [k, `«${k}»`]));
    const { drawn } = recordBuild(piece, values);
    const missing = keys.filter((k) => !drawn.some((s) => s.includes(`«${k}»`)));
    expect(missing).toEqual([]);
  });

  it('mọi điểm thông tin ẩn được; ẩn hết vẫn hợp lệ', async () => {
    const piece = await loadPiece(u, opts);
    const points = Object.fromEntries((piece.meta.points ?? []).map((p) => [p.id, { hidden: true }]));
    const eff = applyOverride(piece, { points }, opts);
    expect(eff.overrideErrors).toBeUndefined();
    expect(eff.meta.points ?? []).toEqual([]);
  });
});

describe('chữ đã chuyển sang ctx.text', () => {
  it('phòng tuyển sinh: tiêu đề bảng hành trình, 3 bước, 8 ô vòng quay; mặc định như cũ', async () => {
    const { meta } = await loadPiece(url('public', 'rooms', 'admissions.js'), { expectedId: 'admissions' });
    expect(meta.texts['board.title'].default).toBe('HÀNH TRÌNH TÂN SINH VIÊN UMT');
    expect([1, 2, 3, 4, 5, 6, 7, 8].map((n) => meta.texts[`wheel.${n}`].default)).toEqual(['GẤU UMT', 'BALO', 'BÌNH NƯỚC', 'ÁO THUN', 'SỔ TAY', 'MÓC KHÓA', 'VOUCHER', 'QUÀ VIP']);
  });
});
