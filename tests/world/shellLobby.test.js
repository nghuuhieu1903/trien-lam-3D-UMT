import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { loadPiece } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { ELEVATOR_WAIT, P } from '../../public/floors/_lib/building.js';

// Sảnh thang máy các lầu 2, 3, 9 (public/panos/lau_2.jpg): đầu phía Đông (x 1005 px, giữa hai khối lõi kỹ thuật)
// là tường ngoài có cửa sổ – không được hở ra trời (góc nhìn thứ nhất nhìn thẳng ra đó từ chỗ chờ thang máy).
const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
const layout = JSON.parse(readFileSync(new URL('../../storage-seed/data/layout.json', import.meta.url), 'utf8')).floors;
const EAST_EDGE_X = P(1005, 0)[0];

describe.each(['2', '3', '9'])('lầu %s – sảnh thang máy kín phía Đông', (fid) => {
  it('tia nhìn từ chỗ chờ thang máy về phía Đông chạm tường / kính ở mép nhà (tầm chân, tầm mắt, trên cao)', async () => {
    const piece = await loadPiece(url('public', 'floors', fid, 'shell.js'), { isShell: true });
    expect(piece.errors).toEqual([]);
    const scale = layout[fid].shellScale;
    const built = piece.build(THREE, { ...createRoomCtx(THREE), shellScale: scale });
    built.group.updateMatrixWorld(true);
    const rc = new THREE.Raycaster();
    // lệch Bắc / Nam một chút để quét cả bề ngang ô hở
    for (const dz of [-1.5, 0, 1.5]) {
      for (const y of [0.4, 1.6, 3.6]) {
        const from = new THREE.Vector3(ELEVATOR_WAIT.x * scale, y, (ELEVATOR_WAIT.z + dz) * scale);
        rc.set(from, new THREE.Vector3(1, 0, 0));
        const hit = rc.intersectObject(built.group, true)[0];
        const edge = EAST_EDGE_X * scale - from.x;
        expect(hit, `lầu ${fid}, dz ${dz}, cao ${y}: tia đi ra ngoài trời`).toBeTruthy();
        expect(hit.distance, `lầu ${fid}, dz ${dz}, cao ${y}`).toBeLessThan(edge + 0.5);
      }
    }
  });
});
