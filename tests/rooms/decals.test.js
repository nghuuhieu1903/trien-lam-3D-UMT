import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { isFloorDecalBox, markFloorDecals } from '../../lib/rooms/decals.js';
import { loadPiece, instantiatePiece } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
const box = (y0, y1) => new THREE.Box3(new THREE.Vector3(-1, y0, -1), new THREE.Vector3(1, y1, 1));

describe('floor decals (z-fighting)', () => {
  it('a thin flat just above the floor is a decal; the floor itself and tall things are not', () => {
    expect(isFloorDecalBox(box(0.01, 0.01))).toBe(true); // vòng / thảm phẳng
    expect(isFloorDecalBox(box(0.0025, 0.0175))).toBe(true); // hộp dày 1,5 cm đặt ở y = 0,01
    expect(isFloorDecalBox(box(0, 0))).toBe(false); // mặt sàn của phòng
    expect(isFloorDecalBox(box(-0.02, -0.02))).toBe(false); // sàn khung tầng (dưới sàn phòng)
    expect(isFloorDecalBox(box(0, 0.75))).toBe(false); // bàn
    expect(isFloorDecalBox(box(0.5, 0.52))).toBe(false); // mặt bàn mỏng nhưng ở cao
  });

  it('marks decals with polygonOffset on a cloned material, leaving the shared one (and the floor) alone', () => {
    const ctx = createRoomCtx(THREE);
    const shared = ctx.toon('#9ca3af');
    const g = new THREE.Group();
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), shared);
    floor.rotation.x = -Math.PI / 2;
    const rug = new THREE.Mesh(new THREE.CircleGeometry(2, 16), shared);
    rug.rotation.x = -Math.PI / 2;
    rug.position.y = 0.01;
    const table = new THREE.Mesh(new THREE.BoxGeometry(1, 0.75, 1), shared);
    table.position.y = 0.375;
    g.add(floor, rug, table);
    g.position.set(5, 0, 3); // vị trí của mảnh trên tầng không ảnh hưởng
    expect(markFloorDecals(g)).toBe(1);
    expect(rug.material).not.toBe(shared);
    expect(rug.material.polygonOffset).toBe(true);
    expect(rug.material.polygonOffsetFactor).toBeLessThan(0);
    expect(floor.material).toBe(shared);
    expect(table.material).toBe(shared);
    expect(shared.polygonOffset).toBe(false);
  });

  it('atrium terrazzo + rug get polygonOffset after instantiatePiece', async () => {
    const piece = await loadPiece(url('public', 'rooms', 'atrium.js'), { expectedId: 'atrium' });
    const inst = instantiatePiece(THREE, createRoomCtx(THREE), piece, { id: 'atrium' });
    expect(inst.isPlaceholder).toBe(false);
    const offset = [];
    inst.group.traverse((o) => { if (o.isMesh && o.material?.polygonOffset) offset.push(o); });
    expect(offset.length).toBeGreaterThan(0);
  });

  it('shell floors lie below the room floors (y = 0), never coplanar with room floors or their decals', async () => {
    for (const id of ['1', '2', '3', '9']) {
      const piece = await loadPiece(url('public', 'floors', id, 'shell.js'), { isShell: true });
      const inst = instantiatePiece(THREE, { ...createRoomCtx(THREE), shellScale: 1 }, piece, { id });
      const f = inst.group.getObjectByName('shell-floor');
      expect(f, `shell ${id}`).toBeTruthy();
      expect(f.position.y, `shell ${id}`).toBeLessThan(-0.005);
    }
  });
});
