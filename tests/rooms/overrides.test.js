// Chỉnh sửa phòng (layout.roomOverrides) áp lên mảnh: meta hiệu lực = meta trong file với danh sách bị thay,
// dựng phòng bằng meta đó mà không sửa vĩnh viễn module đã import (module dùng lại giữa các lần nạp tầng / xem thử).
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadPiece, instantiatePiece, applyOverride } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
const STUDIO = url('public', 'rooms', 'studio.js');
const SHELL2 = url('public', 'floors', '2', 'shell.js');
const SHELL9 = url('public', 'floors', '9', 'shell.js');

const loadStudio = () => loadPiece(STUDIO, { expectedId: 'studio' });
const frameMeshes = (group) => {
  const out = {};
  group.updateMatrixWorld(true);
  group.traverse((o) => { if (o.name.startsWith('frame:')) out[o.name.slice(6)] = o.getWorldPosition(new THREE.Vector3()); });
  return out;
};

describe('applyOverride – meta hiệu lực', () => {
  it('không có chỉnh sửa thì trả lại đúng mảnh cũ', async () => {
    const piece = await loadStudio();
    expect(applyOverride(piece, undefined)).toBe(piece);
    expect(applyOverride(piece, {})).toBe(piece);
  });

  it('danh sách có trong chỉnh sửa thay hẳn danh sách của file (trừ displayZones được tự giữ), danh sách khác giữ nguyên', async () => {
    const piece = await loadStudio();
    const frames = [{ id: 'n1', wall: 'N', offset: 2, y: 2, w: 1, h: 1 }];
    const eff = applyOverride(piece, { frames, walls: { S: { kind: 'glass' } } });
    expect(eff.ok).toBe(true);
    expect(eff.meta.frames.map((f) => f.id).sort()).toEqual(['backdrop-cyc', 'n1', 'sign-studio']);
    expect(eff.meta.frames[0]).toEqual(frames[0]);
    expect(eff.meta.walls).toEqual({ S: { kind: 'glass' } });
    expect(eff.meta.doors).toBe(piece.meta.doors);
    expect(eff.meta.points).toBe(piece.meta.points);
    expect(eff.baseMeta).toBe(piece.meta);
    expect(piece.meta.frames.map((f) => f.id)).toEqual(['f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'backdrop-cyc', 'sign-studio']);
    expect(piece.meta.walls).toBeUndefined();
  });

  it('chỉnh sửa làm meta sai luật thì bỏ qua chỉnh sửa (tour không hỏng), kèm cảnh báo', async () => {
    const piece = await loadStudio();
    const eff = applyOverride(piece, { doors: [] });
    expect(eff.meta).toBe(piece.meta);
    expect(eff.ok).toBe(true);
    expect(eff.warnings.some((w) => w.includes('Phòng cần ít nhất một cửa'))).toBe(true);
    expect(eff.overrideErrors).toContain('Phòng cần ít nhất một cửa');
  });

  it('size override chỉ đổi w, d và luôn giữ h gốc; walls open cho phép doors: []', async () => {
    const piece = await loadStudio();
    const eff = applyOverride(piece, {
      size: { w: 22, d: 20, h: 99 },
      doors: [],
      walls: { N: { kind: 'open' } },
    });
    expect(eff.overrideErrors).toBeUndefined();
    expect(eff.meta.size).toEqual({ w: 22, d: 20, h: piece.meta.size.h });
    expect(piece.meta.size).toEqual({ w: 13.6, d: 15.2, h: 5.0 });
  });
});

describe('instantiatePiece với meta hiệu lực', () => {
  it('dựng theo danh sách mới, module meta giữ nguyên sau khi dựng', async () => {
    const piece = await loadStudio();
    const pristine = JSON.stringify(piece.meta);
    const keys = Object.keys(piece.meta);
    const eff = applyOverride(piece, { frames: [{ id: 'n1', wall: 'N', offset: 2, y: 2, w: 1, h: 1 }] });
    const inst = instantiatePiece(THREE, createRoomCtx(THREE), eff, { id: 'studio' });
    expect(inst.errors).toEqual([]);
    expect(inst.isPlaceholder).toBe(false);
    expect(inst.meta).toBe(eff.meta);
    expect(Object.keys(frameMeshes(inst.group)).sort()).toEqual(['backdrop-cyc', 'n1', 'sign-studio']);
    expect(JSON.stringify(piece.meta)).toBe(pristine);
    expect(Object.keys(piece.meta)).toEqual(keys);
    // module đã import (cùng một đối tượng do import() lưu đệm) cũng không đổi
    const again = await loadStudio();
    expect(again.meta).toBe(piece.meta);
    expect(again.meta.frames).toHaveLength(8);
  });

  it('hai lần dựng với hai chỉnh sửa khác nhau không lẫn sang nhau, kể cả khi build ném lỗi', async () => {
    const piece = await loadStudio();
    const a = applyOverride(piece, { frames: [{ id: 'a', wall: 'N', offset: -3, y: 2, w: 1, h: 1 }] });
    const b = applyOverride(piece, { frames: [{ id: 'b', wall: 'E', offset: 3, y: 1.5, w: 1, h: 1 }] });
    const ia = instantiatePiece(THREE, createRoomCtx(THREE), a, { id: 'studio' });
    const ib = instantiatePiece(THREE, createRoomCtx(THREE), b, { id: 'studio' });
    const plain = instantiatePiece(THREE, createRoomCtx(THREE), piece, { id: 'studio' });
    expect(Object.keys(frameMeshes(ia.group)).sort()).toEqual(['a', 'backdrop-cyc', 'sign-studio']);
    expect(Object.keys(frameMeshes(ib.group)).sort()).toEqual(['b', 'backdrop-cyc', 'sign-studio']);
    expect(Object.keys(frameMeshes(plain.group)).sort()).toEqual(['backdrop-cyc', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'sign-studio']);
    expect(frameMeshes(ia.group).a.x).toBeCloseTo(-3, 5);
    expect(frameMeshes(ib.group).b.z).toBeCloseTo(3, 5);

    const boom = { ...a, build: () => { throw new Error('boom'); } };
    const ibad = instantiatePiece(THREE, createRoomCtx(THREE), boom, { id: 'studio' });
    expect(ibad.isPlaceholder).toBe(true);
    expect(piece.meta.frames).toHaveLength(8);
  });

  it('khung tầng 2 và 9 dựng khung ảnh theo meta.frames hiệu lực (tường + standee)', async () => {
    for (const [u, sample] of [[SHELL2, 'w1'], [SHELL9, 'w1']]) {
      const piece = await loadPiece(u, { isShell: true });
      expect(piece.ok).toBe(true);
      const keep = piece.meta.frames.find((f) => f.id === sample);
      const moved = { ...keep, x: keep.x + 0.5 };
      const extra = piece.meta.frames.filter((f) => f.kind === 'standee').slice(0, 1);
      const eff = applyOverride(piece, { frames: [moved, ...extra] }, { isShell: true });
      expect(eff.overrideErrors ?? []).toEqual([]);
      const inst = instantiatePiece(THREE, { ...createRoomCtx(THREE), shellScale: 1 }, eff, { id: 'shell' });
      expect(inst.errors).toEqual([]);
      const meshes = frameMeshes(inst.group);
      expect(Object.keys(meshes).sort()).toEqual([sample, ...extra.map((f) => f.id)].sort());
      expect(meshes[sample].x).toBeCloseTo(moved.x, 1);
      expect(piece.meta.frames.length).toBeGreaterThan(20);
    }
  });
});

// Chỉnh sửa lưu qua máy chủ phải giữ nguyên được danh sách cửa / khung của chính file phòng: chuẩn hoá xong không mất
// trường nào và meta hiệu lực vẫn hợp luật (nếu không, tour bỏ cả chỉnh sửa của phòng đó).
describe('mọi phòng / khung tầng: danh sách của file đi qua normalizeLayout không mất gì', async () => {
  const fs = await import('node:fs');
  const { normalizeLayout } = await import('../../lib/data/schema.js');
  const { validateMeta } = await import('../../lib/rooms/contract.js');
  const { effectiveMeta } = await import('../../lib/rooms/loader.js');
  const rooms = fs.readdirSync(path.resolve('public', 'rooms')).filter((f) => f.endsWith('.js') && !f.startsWith('_')).map((f) => f.slice(0, -3));
  const shells = fs.readdirSync(path.resolve('public', 'floors')).filter((d) => fs.existsSync(path.resolve('public', 'floors', d, 'shell.js')));
  const cases = [
    ...rooms.map((id) => ({ label: `phòng ${id}`, id, u: url('public', 'rooms', `${id}.js`), opts: { expectedId: id } })),
    ...shells.map((id) => ({ label: `khung tầng ${id}`, id, u: url('public', 'floors', id, 'shell.js'), opts: { isShell: true }, shell: true })),
  ];
  const sameItems = (orig, norm) => {
    expect(norm.map((x) => x.id)).toEqual(orig.map((x) => x.id));
    orig.forEach((o, i) => {
      for (const [k, v] of Object.entries(o)) {
        if (typeof v === 'number') expect(norm[i][k], `${o.id}.${k}`).toBeCloseTo(v, 3);
        else expect(norm[i][k], `${o.id}.${k}`).toEqual(v);
      }
    });
  };
  it.each(cases)('$label', async ({ id, u, opts, shell }) => {
    const piece = await loadPiece(u, opts);
    expect(piece.ok).toBe(true);
    const raw = shell
      ? { floors: { [id]: { rooms: [] } }, shellOverrides: { [id]: { frames: piece.meta.frames } } }
      : { floors: {}, roomOverrides: { [id]: { doors: piece.meta.doors, frames: piece.meta.frames } } };
    const l = normalizeLayout(raw);
    const o = shell ? l.shellOverrides[id] : l.roomOverrides[id];
    sameItems(piece.meta.frames, o.frames);
    if (!shell) sameItems(piece.meta.doors, o.doors);
    expect(validateMeta(effectiveMeta(piece.meta, o), opts).errors).toEqual([]);
    expect(applyOverride(piece, o, opts).overrideErrors).toBeUndefined();
  });
});
