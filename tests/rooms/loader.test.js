import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadPiece, instantiatePiece, roomUrl, shellUrl, fetchUnityOverrides } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';

// vite-node strips file:// but keeps %20, so decode (project path contains a space).
const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
const SAMPLE = url('public', 'rooms', '_sample.js');
const THROWS = url('tests', 'fixtures', 'rooms', 'broken-throws.js');
const BADMETA = url('tests', 'fixtures', 'rooms', 'broken-meta.js');

describe('loader', () => {
  it('builds urls', () => {
    expect(roomUrl('atrium')).toBe('/rooms/atrium.js');
    expect(shellUrl('f1')).toBe('/floors/f1/shell.js');
  });

  it('loads valid sample and instantiates it', async () => {
    const piece = await loadPiece(SAMPLE, { expectedId: '_sample' });
    expect(piece.errors).toEqual([]);
    expect(piece.ok).toBe(true);
    const ctx = createRoomCtx(THREE);
    const r = instantiatePiece(THREE, ctx, piece, { id: '_sample', name: 'Mẫu' });
    expect(r.isPlaceholder).toBe(false);
    expect(r.errors).toEqual([]);
    expect(r.group.userData.pieceId).toBe('_sample');
  });

  it('replaces a throwing build with placeholder', async () => {
    const piece = await loadPiece(THROWS, { expectedId: 'broken-throws' });
    expect(piece.errors).toEqual([]);
    expect(piece.ok).toBe(true);
    const r = instantiatePiece(THREE, createRoomCtx(THREE), piece, { id: 'broken-throws', name: 'X' });
    expect(r.isPlaceholder).toBe(true);
    expect(r.errors[0]).toContain('boom từ build');
    expect(r.group.userData.pieceId).toBe('broken-throws');
    expect(r.meta.id).toBe('broken-throws');
  });

  it('flags missing doors', async () => {
    const piece = await loadPiece(BADMETA, { expectedId: 'broken-meta' });
    expect(piece.ok).toBe(false);
    expect(piece.errors.length).toBeGreaterThan(0);
    const r = instantiatePiece(THREE, createRoomCtx(THREE), piece, { id: 'broken-meta', name: 'Y' });
    expect(r.isPlaceholder).toBe(true);
    expect(r.errors.length).toBeGreaterThan(0);
  });

  it('does not throw on a missing path', async () => {
    const piece = await loadPiece(url('tests', 'fixtures', 'rooms', 'nope.js'), { expectedId: 'nope' });
    expect(piece.ok).toBe(false);
    expect(piece.errors[0]).toContain('Không tải được');
    const r = instantiatePiece(THREE, createRoomCtx(THREE), piece, { id: 'nope', name: 'Nope' });
    expect(r.isPlaceholder).toBe(true);
  });
});

describe('fetchUnityOverrides: không treo khi mạng chậm / lỗi', () => {
  const EMPTY = { rooms: {}, shells: {}, exterior: {}, ignored: [] };

  it('fetch không bao giờ trả lời + timeout ngắn → object rỗng, và huỷ yêu cầu', async () => {
    let aborted = false;
    const fetchImpl = (_url, opts) => new Promise((_res, rej) => {
      opts?.signal?.addEventListener('abort', () => { aborted = true; rej(new Error('abort')); });
    });
    const out = await fetchUnityOverrides(fetchImpl, 30);
    expect(out).toEqual(EMPTY);
    expect(aborted).toBe(true);
  });

  it('fetch không biết signal (treo hẳn) vẫn trả rỗng nhờ đua với timer', async () => {
    const out = await fetchUnityOverrides(() => new Promise(() => {}), 30);
    expect(out).toEqual(EMPTY);
  });

  it('fetch trả 500 → object rỗng', async () => {
    const out = await fetchUnityOverrides(async () => ({ ok: false, status: 500 }), 1000);
    expect(out).toEqual(EMPTY);
  });

  it('fetch trả dữ liệu hợp lệ vẫn đọc bình thường', async () => {
    const out = await fetchUnityOverrides(async () => ({ ok: true, json: async () => ({ overrides: { a: { x: 1 } } }) }), 1000);
    expect(out.rooms).toEqual({ a: { x: 1 } });
  });
});
