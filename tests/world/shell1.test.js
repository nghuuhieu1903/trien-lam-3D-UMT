import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { loadPiece, instantiatePiece } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { validateBuild, doorLocal } from '../../lib/rooms/contract.js';
import { assembleFloor } from '../../lib/world/assembleFloor.js';
import { toWorld } from '../../lib/geometry/rect.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
const seedLayout = JSON.parse(readFileSync(new URL('../../storage-seed/data/layout.json', import.meta.url), 'utf8'));
const floor1 = seedLayout.floors['1'];
const ROOM_IDS = floor1.rooms.map((r) => r.id);

const SCALE = 1.75;
const makeCtx = () => ({ ...createRoomCtx(THREE), shellScale: SCALE });
const loadShell = () => loadPiece(url('public', 'floors', '1', 'shell.js'), { isShell: true });
const emptyLayout = { shellScale: SCALE, plan: '', rooms: [], connections: [] };

function crosses([ax, az], [bx, bz], [cx, cz, dx, dz]) {
  const d = (bx - ax) * (dz - cz) - (bz - az) * (dx - cx);
  if (Math.abs(d) < 1e-9) return false;
  const t = ((cx - ax) * (dz - cz) - (cz - az) * (dx - cx)) / d;
  const u = ((cx - ax) * (bz - az) - (cz - az) * (bx - ax)) / d;
  return t > 1e-9 && t < 1 - 1e-9 && u > 1e-9 && u < 1 - 1e-9;
}

describe('floor 1 shell', () => {
  it('loads as a valid shell and builds clean', async () => {
    const piece = await loadShell();
    expect(piece.errors).toEqual([]);
    expect(piece.ok).toBe(true);
    const ctx = makeCtx();
    const built = piece.build(THREE, ctx);
    const v = validateBuild(piece.meta, built, THREE);
    expect(v.errors).toEqual([]);
  });

  it('declares one elevator, the anchors and about 12 frames', async () => {
    const { meta } = await loadShell();
    expect(meta.elevators.length).toBe(1);
    for (const k of ['entrance', 'hall', 'elevator']) expect(meta.anchors[k]).toBeTruthy();
    expect(meta.frames.length).toBeGreaterThanOrEqual(10);
    expect(meta.frames.map((f) => f.id)).toContain('s1');
  });

  it('has a clear straight walk entrance -> hall -> elevator without rooms', async () => {
    const piece = await loadShell();
    const ctx = makeCtx();
    const shell = instantiatePiece(THREE, ctx, piece, { id: 'floor1' });
    expect(shell.isPlaceholder).toBe(false);
    const a = assembleFloor(THREE, ctx, { floorId: '1', shell, rooms: {}, floorLayout: emptyLayout });
    expect(a.elevators.length).toBe(1);
    const { entrance, hall, elevator } = a.anchors;
    const legs = [[entrance, hall], [hall, elevator]];
    for (const [p, q] of legs) {
      const hit = a.segments.filter((s) => crosses([p.x, p.z], [q.x, q.z], s));
      expect(hit).toEqual([]);
    }
  });

  it('fits all 7 rooms of the seed layout with no OUTSIDE/OVERLAP', async () => {
    const piece = await loadShell();
    const ctx = makeCtx();
    const shell = instantiatePiece(THREE, ctx, piece, { id: 'floor1' });
    const rooms = {};
    for (const id of ROOM_IDS) {
      const p = await loadPiece(url('public', 'rooms', `${id}.js`), { expectedId: id });
      rooms[id] = instantiatePiece(THREE, ctx, p, { id });
    }
    expect(floor1.shellScale).toBe(SCALE);
    const a = assembleFloor(THREE, ctx, { floorId: '1', shell, rooms, floorLayout: floor1 });
    expect(a.placeholderRooms).toEqual(['sanh3']);
    const bad = a.issues.filter((i) => i.code === 'OUTSIDE' || i.code === 'OVERLAP');
    expect(bad).toEqual([]);
  });

  it('snaps lobby1.hub to onehub.main (doors face each other)', async () => {
    const con = floor1.connections.find((c) => c.a === 'lobby1.hub' && c.b === 'onehub.main');
    expect(con).toBeTruthy();
    const metaOf = async (id) => (await loadPiece(url('public', 'rooms', `${id}.js`), { expectedId: id })).meta;
    const lobby = await metaOf('lobby1');
    const hub = await metaOf('onehub');
    const plOf = (id) => floor1.rooms.find((r) => r.id === id);
    const world = (meta, doorId, pl) => {
      const dl = doorLocal(meta, meta.doors.find((d) => d.id === doorId));
      const [x, z] = toWorld([dl.x, dl.z], pl);
      const [nx, nz] = toWorld([dl.nx, dl.nz], { x: 0, z: 0, rot: pl.rot });
      return { x, z, nx, nz };
    };
    const a = world(lobby, 'hub', plOf('lobby1'));
    const b = world(hub, 'main', plOf('onehub'));
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(0.3);
    expect(a.nx + b.nx).toBeCloseTo(0, 6);
    expect(a.nz + b.nz).toBeCloseTo(0, 6);
  });
});
