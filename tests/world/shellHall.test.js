import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { loadPiece, instantiatePiece } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { validateMeta, validateBuild } from '../../lib/rooms/contract.js';
import { assembleFloor } from '../../lib/world/assembleFloor.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
const floors = JSON.parse(readFileSync(new URL('../../storage-seed/data/layout.json', import.meta.url), 'utf8')).floors;

// Khung sảnh của các tầng cùng toà nhà với tầng 2 (không có sơ đồ riêng). Tầng 9 thêm ở phần 16b.
const HALLS = [{ floorId: '3', rooms: ['libhall', 'winlab', 'imac', 'studio'] }];

async function assemble(floorId, withRooms = true) {
  const seed = floors[floorId];
  const ctx = { ...createRoomCtx(THREE), shellScale: seed.shellScale };
  const piece = await loadPiece(url('public', 'floors', floorId, 'shell.js'), { isShell: true });
  const shell = instantiatePiece(THREE, ctx, piece, { id: 'floor' + floorId });
  const rooms = {};
  if (withRooms) {
    for (const pl of seed.rooms) {
      const p = await loadPiece(url('public', 'rooms', `${pl.id}.js`), { expectedId: pl.id });
      rooms[pl.id] = instantiatePiece(THREE, ctx, p, { id: pl.id });
    }
  }
  return { seed, ctx, piece, shell, rooms, a: assembleFloor(THREE, ctx, { floorId, shell, rooms, floorLayout: seed }) };
}

describe.each(HALLS)('hall shell of floor $floorId', ({ floorId, rooms: roomIds }) => {
  it('is a valid shell (validateMeta isShell, validateBuild)', async () => {
    const { piece, shell, ctx } = await assemble(floorId, false);
    expect(piece.errors).toEqual([]);
    expect(validateMeta(piece.meta, { isShell: true }).errors).toEqual([]);
    expect(validateBuild(piece.meta, piece.build(THREE, ctx), THREE).errors).toEqual([]);
    expect(shell.isPlaceholder).toBe(false);
  });

  it('fits the rooms of the seed layout: validateFloor reports nothing', async () => {
    const { seed, rooms, a } = await assemble(floorId);
    expect(seed.shellScale).toBe(1);
    expect(seed.plan.image).toBe(null);
    expect(seed.rooms.map((r) => r.id).sort()).toEqual([...roomIds].sort());
    for (const id of roomIds) expect(rooms[id].isPlaceholder, id).toBe(false);
    expect(a.issues).toEqual([]);
  });

  it('leaves a central corridor ≥ 4 m wide between the two rows of rooms', async () => {
    const { seed, rooms } = await assemble(floorId);
    // biên Bắc–Nam của từng phòng (phòng chỉ xoay 0 / 180 nên size.d là chiều Bắc–Nam)
    const spans = seed.rooms.map((pl) => {
      expect([0, 180]).toContain(pl.rot || 0);
      const d = rooms[pl.id].meta.size.d;
      return { id: pl.id, z0: pl.z - d / 2, z1: pl.z + d / 2 };
    });
    const byZ = [...spans].sort((p, q) => p.z0 + p.z1 - (q.z0 + q.z1));
    const north = byZ.slice(0, 2);
    const south = byZ.slice(2);
    const gap = Math.min(...south.map((s) => s.z0)) - Math.max(...north.map((s) => s.z1));
    expect(gap).toBeGreaterThanOrEqual(4 - 1e-9);
  });

  it('has its elevator where floor 2 has it (≤ 0.01 m)', async () => {
    const { a } = await assemble(floorId, false);
    const { a: f2 } = await assemble('2', false);
    expect(a.elevators.length).toBe(1);
    expect(Math.abs(a.elevators[0].x - f2.elevators[0].x)).toBeLessThanOrEqual(0.01);
    expect(Math.abs(a.elevators[0].z - f2.elevators[0].z)).toBeLessThanOrEqual(0.01);
    expect(a.elevators[0].rot).toBe(f2.elevators[0].rot);
  });
});
