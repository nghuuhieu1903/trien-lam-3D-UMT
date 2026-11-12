import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { loadPiece } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { pointInPolygon } from '../../lib/geometry/rect.js';
import { cutHeightOf } from '../../lib/world/cutaway.js';

// Lầu 3: góc nhìn thứ nhất ngước lên ở hành lang / sảnh thang máy phải thấy trần, không thấy trời.
const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
const seed = JSON.parse(readFileSync(new URL('../../storage-seed/data/layout.json', import.meta.url), 'utf8')).floors['3'];

const setup = async () => {
  const piece = await loadPiece(url('public', 'floors', '3', 'shell.js'), { isShell: true });
  expect(piece.errors).toEqual([]);
  const s = seed.shellScale;
  const built = piece.build(THREE, { ...createRoomCtx(THREE), shellScale: s });
  built.group.updateMatrixWorld(true);
  return { meta: piece.meta, built, s };
};

describe('floor 3 shell – trần', () => {
  it('có trần ở độ cao tầng, cao hơn mặt cắt nhà búp bê (góc ba vẫn bỏ trần khi camera trên cao)', async () => {
    const { meta, built } = await setup();
    const ceiling = built.group.getObjectByName('ceiling');
    expect(ceiling).toBeTruthy();
    const box = new THREE.Box3().setFromObject(ceiling);
    expect(box.min.y).toBeCloseTo(meta.height, 6);
    expect(box.min.y).toBeGreaterThan(cutHeightOf(meta));
  });

  it('mọi chỗ đi được (lưới 1,5 m trong walkable: hành lang giữa, sảnh thang máy, hành lang ngoài) đều có trần phía trên', async () => {
    const { meta, built, s } = await setup();
    const ceiling = built.group.getObjectByName('ceiling');
    expect(ceiling).toBeTruthy();
    const poly = meta.walkable;
    const xs = poly.map((p) => p[0]), zs = poly.map((p) => p[1]);
    const rc = new THREE.Raycaster();
    let checked = 0;
    const open = [];
    for (let x = Math.min(...xs) + 0.3; x < Math.max(...xs); x += 1.5) {
      for (let z = Math.min(...zs) + 0.3; z < Math.max(...zs); z += 1.5) {
        if (!pointInPolygon([x, z], poly)) continue;
        rc.set(new THREE.Vector3(x * s, 1.6, z * s), new THREE.Vector3(0, 1, 0));
        checked++;
        if (!rc.intersectObject(ceiling, false).length) open.push([x.toFixed(1), z.toFixed(1)]);
      }
    }
    expect(checked).toBeGreaterThan(100);
    expect(open, `chỗ không có trần: ${JSON.stringify(open.slice(0, 10))}`).toEqual([]);
  });
});
