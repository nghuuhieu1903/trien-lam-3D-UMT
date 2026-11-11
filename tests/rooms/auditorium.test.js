// Hội trường lầu 9: ghế ngồi xem màn hình lớn và khung 'screen' trên mặt màn LED.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadPiece } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { frameLocal, seatLocal } from '../../lib/rooms/contract.js';
import { seatView } from '../../lib/world/seats.js';
import { PLAYER_CLEARANCE } from '../../lib/world/player.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);

let meta;
let built;
beforeAll(async () => {
  const piece = await loadPiece(url('public', 'rooms', 'auditorium.js'), { expectedId: 'auditorium' });
  expect(piece.errors).toEqual([]);
  meta = piece.meta;
  built = piece.build(THREE, createRoomCtx(THREE));
  built.group.updateMatrixWorld(true);
});

describe('auditorium – màn hình lớn là khung "screen"', () => {
  it('the LED plane itself is frame:screen, sized like the frame, keeping its LED look when nothing is assigned', () => {
    const f = meta.frames.find((x) => x.id === 'screen');
    expect(f).toBeTruthy();
    const mesh = built.group.getObjectByName('frame:screen');
    expect(mesh.isMesh).toBe(true);
    expect(mesh.userData.keepWhenEmpty).toBe(true);
    expect(mesh.material.map).toBeTruthy(); // ảnh LED "UMT – YOU MAKE TOMORROW"
    const p = mesh.geometry.parameters;
    expect([p.width, p.height]).toEqual([f.w, f.h]);
    const l = frameLocal(meta, f);
    const wp = mesh.getWorldPosition(new THREE.Vector3());
    expect(wp.x).toBeCloseTo(l.x, 6);
    expect(wp.y).toBeCloseTo(l.y, 6);
    expect(wp.z).toBeCloseTo(l.z, 6);
    // mặt màn quay về phía khán đài (-X)
    const n = mesh.getWorldDirection(new THREE.Vector3());
    expect(n.x).toBeCloseTo(-1, 6);
    // chỉ một mesh mang tên này (kit.buildFrames không dựng thêm tấm trắng)
    let count = 0;
    built.group.traverse((o) => { if (o.name === 'frame:screen') count++; });
    expect(count).toBe(1);
  });
});

describe('auditorium – ghế ngồi xem', () => {
  const screenCenter = () => {
    const l = frameLocal(meta, meta.frames.find((x) => x.id === 'screen'));
    return new THREE.Vector3(l.x, l.y, l.z);
  };

  it('has at least one seat per tier row on each side of the central aisle', () => {
    const seats = meta.seats.map(seatLocal);
    const rows = [...new Set(seats.map((s) => s.x))];
    expect(rows.length).toBeGreaterThanOrEqual(6);
    for (const x of rows) {
      expect(seats.some((s) => s.x === x && s.z < 0), `hàng x=${x} bên trái`).toBe(true);
      expect(seats.some((s) => s.x === x && s.z > 0), `hàng x=${x} bên phải`).toBe(true);
    }
    // ghế cao dần theo hàng (bậc khán đài)
    const ys = rows.sort((p, q) => q - p).map((x) => seats.find((s) => s.x === x).y);
    for (let i = 1; i < ys.length; i++) expect(ys[i]).toBeGreaterThan(ys[i - 1]);
  });

  it('every seat faces the screen centre and stands up into an aisle clear of every collider', () => {
    const c = screenCenter();
    for (const s of meta.seats) {
      const v = seatView(seatLocal(s));
      const want = Math.atan2(c.x - v.eye.x, c.z - v.eye.z);
      const diff = Math.abs(Math.atan2(Math.sin(v.yaw - want), Math.cos(v.yaw - want)));
      expect(diff, s.id).toBeLessThan((1 * Math.PI) / 180);
      const l = seatLocal(s);
      for (const k of built.colliders) {
        const inside = Math.abs(l.standX - k.x) < k.w / 2 + PLAYER_CLEARANCE && Math.abs(l.standZ - k.z) < k.d / 2 + PLAYER_CLEARANCE;
        expect(inside, `${s.id} đứng dậy vướng collider (${k.x}, ${k.z})`).toBe(false);
      }
    }
  });

  // Lưới điểm phủ mặt màn: từ ghế sát lối đi giữa thấy trọn màn; từ ghế phía ngoài chỉ đồ trang trí trên sân khấu
  // (khối U-M-T, bục phát biểu) được che góc dưới, tối đa 10 %. Không ghế, bậc, bàn VIP hay người nào chắn màn.
  it('from every seat the big screen is in sight: nothing but stage props in front, at least 90 % visible', () => {
    const screen = built.group.getObjectByName('frame:screen');
    const f = meta.frames.find((x) => x.id === 'screen');
    const l = frameLocal(meta, f);
    const grid = [];
    // tâm 10 × 7 ô (không lấy điểm nằm đúng trên đường chéo chung của hai tam giác mặt màn)
    for (let i = 0; i < 10; i++) {
      for (let j = 0; j < 7; j++) grid.push(new THREE.Vector3(l.x, l.y + ((j + 0.5) / 7 - 0.5) * f.h, l.z + ((i + 0.5) / 10 - 0.5) * f.w));
    }
    const rc = new THREE.Raycaster();
    const opaque = (o) => o.isMesh && o.visible && !(o.material.transparent && o.material.opacity < 0.5);
    for (const s of meta.seats) {
      const { eye } = seatView(seatLocal(s));
      const from = new THREE.Vector3(eye.x, eye.y, eye.z);
      let seen = 0;
      const blockers = new Set();
      for (const t of grid) {
        const dir = t.clone().sub(from);
        const dist = dir.length();
        rc.set(from, dir.normalize());
        rc.far = dist + 0.05;
        const first = rc.intersectObject(built.group, true).find((h) => opaque(h.object))?.object;
        if (first === screen) seen++;
        else blockers.add(first?.name || 'không tên');
      }
      expect([...blockers].filter((n) => n !== 'stage'), s.id).toEqual([]);
      const share = seen / grid.length;
      if (s.id.endsWith('-giua')) expect(share, s.id).toBe(1);
      else expect(share, s.id).toBeGreaterThanOrEqual(0.9);
    }
  });
});
