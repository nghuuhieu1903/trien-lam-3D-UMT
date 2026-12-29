import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { loadPiece, applyOverride, instantiatePiece } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { validateMeta } from '../../lib/rooms/contract.js';
import { assembleFloor } from '../../lib/world/assembleFloor.js';
import { CUT_MARGIN, NO_CUT, cutHeightOf, cutConstant, cameraFits, applyCutaway, floorCuts } from '../../lib/world/cutaway.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
const floors = JSON.parse(readFileSync(new URL('../../storage-seed/data/layout.json', import.meta.url), 'utf8')).floors;

describe('cut height per piece', () => {
  it('cuts a room just below its own ceiling and a shell just below its own height', () => {
    // đủ sâu để bỏ cả đồ treo sát trần (lam gỗ libhall tới 0,21 m dưới trần), không chạm giàn đèn hội trường
    expect(CUT_MARGIN).toBeGreaterThanOrEqual(0.22);
    expect(CUT_MARGIN).toBeLessThanOrEqual(0.27);
    expect(cutHeightOf({ size: { w: 10, d: 10, h: 6 } })).toBeCloseTo(6 - CUT_MARGIN, 9);
    expect(cutHeightOf({ size: { w: 10, d: 10, h: 3.7 } })).toBeCloseTo(3.7 - CUT_MARGIN, 9);
    expect(cutHeightOf({ walkable: [], height: 4.5 })).toBeCloseTo(4.5 - CUT_MARGIN, 9);
    // khung tầng không khai báo height (khung giả của trang xem thử, fixture cũ): không cắt
    expect(cutHeightOf({ walkable: [] })).toBe(null);
    expect(cutHeightOf(null)).toBe(null);
  });

  it('activates a piece cut only while the camera is above that piece cut height', () => {
    expect(cutConstant(5.75, 5.71)).toBe(NO_CUT); // camera dưới trần hội trường: thấy đủ phòng
    expect(cutConstant(5.75, 7.5)).toBe(5.75); // camera trên cao: bỏ trần, giữ tường / màn hình
    expect(cutConstant(3.45, 5.71)).toBe(3.45);
    expect(cutConstant(3.45, 3.45)).toBe(NO_CUT);
    expect(cutConstant(null, 50)).toBe(NO_CUT);
    expect(NO_CUT).toBeGreaterThan(100);
  });
});

describe('camera keeps a clear view of the player over room and shell walls', () => {
  // hội trường 24 × 22 m cao 6 m, xoay 90° (24 m theo Bắc–Nam), cửa Tây; phòng thấp 3,7 m; Coffee 19 × 17,6 m cao
  // 5,4 m (cắt 5,15); khung tầng với một đoạn tường dài và một cột
  const cuts = [
    { key: 'hall', height: 5.75, rect: { x: 0, z: 0, w: 24, d: 22, rot: 90 }, doors: [{ id: 'main', wall: 'W', offset: 3, width: 2, height: 2.6 }] },
    { key: 'low', height: 3.45, rect: { x: 30, z: 0, w: 10, d: 10, rot: 0 }, doors: [] },
    { key: 'coffee1', height: 5.15, rect: { x: 0, z: 60, w: 19, d: 17.6, rot: 0 }, doors: [{ id: 'main', wall: 'E', offset: 2.45, width: 2, height: 2.6 }] },
    { key: 'shell', height: 4.25, rect: null, walls: [{ x: 60, z: 0, w: 20, d: 0.25, rot: 0 }] },
  ];

  it('standing room (camera below its cut): camera must stay well inside with the player', () => {
    const p = { x: 0, z: 9 }; // trong hội trường, gần tường Nam (z 12)
    expect(cameraFits(cuts, 5.71, p, { x: 0, z: 2 })).toBe(true);
    expect(cameraFits(cuts, 5.71, p, { x: 0, z: 14 })).toBe(false); // camera ra sau tường 6 m: tường che
    expect(cameraFits(cuts, 5.71, p, { x: 0, z: 11.85 })).toBe(false); // sát mặt tường (near plane cắt vào tường)
    const out = { x: 0, z: 14 }; // ngoài hội trường
    expect(cameraFits(cuts, 5.71, out, { x: 0, z: 18 })).toBe(true);
    expect(cameraFits(cuts, 5.71, out, { x: 0, z: 6 })).toBe(false); // camera trong hội trường, tường che người chơi
    expect(cameraFits(cuts, 5.71, out, { x: 0, z: 12.1 })).toBe(false); // sát mặt ngoài tường
  });

  it('cut room (camera above its cut): the remaining wall may only show at the very bottom of the view', () => {
    const p = { x: 0, z: 9 };
    expect(cameraFits(cuts, 7.5, p, { x: 0, z: 14 })).toBe(false); // tường che người chơi
    expect(cameraFits(cuts, 12, p, { x: 0, z: 14 })).toBe(false); // nhìn dốc: tường 2 m trước camera vẫn chiếm ~1/3 đáy màn hình
    expect(cameraFits(cuts, 12, p, { x: 0, z: 12.6 })).toBe(true); // ngay sau tường
    expect(cameraFits(cuts, 5.71, { x: 30, z: 0 }, { x: 30, z: 7.9 })).toBe(false); // tường 3,45 m giữa khung hình
    expect(cameraFits(cuts, 5.71, { x: 30, z: 0 }, { x: 30, z: 5.6 })).toBe(true); // camera ngay sau tường: tường ở mép dưới
    expect(cameraFits(cuts, 5.71, { x: 30, z: 4 }, { x: 30, z: 11.9 })).toBe(false); // sát tường: tường che
    expect(cameraFits(cuts, 18, { x: 30, z: 4 }, { x: 30, z: 5.4 })).toBe(true); // camera rất cao ngay sau tường
    expect(cameraFits(cuts, 5.71, { x: 0, z: 20 }, { x: 0, z: 27 })).toBe(true); // không qua phòng nào
  });

  it('coffee1 (cut 5.15, camera 5.71): no wall slab across the foreground', () => {
    const p = { x: 0, z: 61.7 }; // trong Coffee, cách tường Nam (z 68,8) 7,1 m
    // camera 0,8 m sau tường Nam: tia nhìn vẫn qua đỉnh tường (5,27 m > 5,15 m) nhưng đỉnh tường nằm cao trong nửa dưới
    // khung hình (ảnh smoke floor1-inside-coffee: mảng tường xám ~40% đáy màn hình) → không được
    expect(cameraFits(cuts, 5.71, p, { x: 0, z: 69.6 })).toBe(false);
    expect(cameraFits(cuts, 5.71, p, { x: 0, z: 69.2 })).toBe(true); // ngay sau tường: tường chỉ ở mép dưới
    expect(cameraFits(cuts, 5.71, p, { x: 0, z: 67.5 })).toBe(true); // trong phòng
  });

  it('a sight line through a door gap below the lintel is open (no camera dip while walking through a door)', () => {
    // hội trường xoay 90°: tường W nằm ở z −12, cửa main (offset 3) ở x 3, mở ra phía Bắc
    const door = { x: 3, z: -12 };
    expect(cameraFits(cuts, 5.71, { x: door.x, z: door.z + 0.3 }, { x: door.x, z: door.z - 7.6 })).toBe(true);
    // lệch khỏi ô cửa 2 m: tường che
    expect(cameraFits(cuts, 5.71, { x: door.x + 2, z: door.z + 0.3 }, { x: door.x + 2, z: door.z - 7.6 })).toBe(false);
  });

  it('includes shell walls (floors 2/9 hall walls 4.5 m, cut 4.25)', () => {
    const p = { x: 60, z: -1.2 }; // ngay sau tường khung tầng z 0
    expect(cameraFits(cuts, 5.71, p, { x: 60, z: 6.6 })).toBe(false);
    expect(cameraFits(cuts, 5.71, p, { x: 60, z: -8 })).toBe(true); // cùng phía
    expect(cameraFits(cuts, 5.71, { x: 69, z: -1.2 }, { x: 76, z: 3 })).toBe(true); // tia nhìn vòng qua đầu tường (x 50 → 70)
  });

  it('openWalls: sight line and near-edge camera pass freely across open walls (while closed walls still block)', async () => {
    const openCut = [
      { key: 'room', height: 3.45, rect: { x: 0, z: 0, w: 10, d: 10, rot: 0 }, doors: [], openWalls: ['S'] },
    ];
    // Tia nhìn xuyên qua cạnh mở S (z = +5)
    expect(cameraFits(openCut, 5.71, { x: 0, z: 0 }, { x: 0, z: 7.9 })).toBe(true);
    // Camera đứng sát cạnh mở S (trong khoảng inset 0.3 m khi chưa cắt trần) không bị chặn
    expect(cameraFits(openCut, 3.2, { x: 0, z: 0 }, { x: 0, z: 4.95 })).toBe(true);
    expect(cameraFits(openCut, 3.2, { x: 0, z: 2 }, { x: 0, z: 5.1 })).toBe(true);
    // Cạnh kín N (z = -5) và góc sát tường kín E vẫn chặn tia nhìn và near-edge
    expect(cameraFits(openCut, 5.71, { x: 0, z: 0 }, { x: 0, z: -7.9 })).toBe(false);
    expect(cameraFits(openCut, 3.2, { x: 0, z: 0 }, { x: 0, z: -4.95 })).toBe(false);
    expect(cameraFits(openCut, 3.2, { x: 0, z: 0 }, { x: 0, z: -5.1 })).toBe(false);
    expect(cameraFits(openCut, 3.2, { x: 0, z: 0 }, { x: 4.9, z: 4.9 })).toBe(false);

    // Kiểm tra floorCuts xuất đúng openWalls từ meta.walls
    const piece = await loadPiece(url('public', 'rooms', 'studio.js'), { expectedId: 'studio' });
    const eff = applyOverride(piece, { walls: { N: { kind: 'open' }, E: { kind: 'open' } } });
    const inst = instantiatePiece(THREE, createRoomCtx(THREE), eff, { id: 'studio' });
    const fc = floorCuts({
      shell: null,
      rooms: { studio: inst },
      floorLayout: { rooms: [{ id: 'studio', x: 0, z: 0, rot: 0 }] },
    });
    expect(fc[0].openWalls).toEqual(['N', 'E']);
  });
});

describe('applyCutaway', () => {
  const mesh = (m) => new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m);

  it('gives every mesh material of a piece the piece plane, skips sprites, keeps sharing inside the piece', () => {
    const shared = new THREE.MeshBasicMaterial();
    const g = new THREE.Group();
    const a = mesh(shared);
    const b = mesh([shared, new THREE.MeshBasicMaterial()]);
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial());
    g.add(a, b, sprite);
    const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 3);
    applyCutaway(g, plane, new WeakMap());
    expect(a.material.clippingPlanes).toEqual([plane]);
    expect(a.material).toBe(shared);
    expect(b.material[0]).toBe(shared);
    expect(b.material[1].clippingPlanes[0]).toBe(plane);
    expect(sprite.material.clippingPlanes).toBe(null);
  });

  it('draws back faces of opaque solids that reach above the cut (cut column / wall / lintel looks solid), only those', () => {
    const solid = new THREE.MeshToonMaterial();
    const low = new THREE.MeshToonMaterial();
    const glass = new THREE.MeshToonMaterial({ transparent: true, opacity: 0.4 });
    const line = new THREE.LineBasicMaterial();
    const g = new THREE.Group();
    const tall = mesh(solid);
    tall.position.y = 3; // hộp 1 m: 2,5 → 3,5 m, qua mặt cắt 3 m
    const pane = mesh(glass);
    pane.position.y = 3;
    const cols = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 4, 1), new THREE.MeshToonMaterial(), 2);
    cols.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 2, 0));
    cols.setMatrixAt(1, new THREE.Matrix4().makeTranslation(5, 2, 0));
    g.add(tall, mesh(low), pane, cols, new THREE.LineSegments(new THREE.BufferGeometry(), line));
    applyCutaway(g, new THREE.Plane(new THREE.Vector3(0, -1, 0), 3), new WeakMap());
    expect(solid.side).toBe(THREE.DoubleSide);
    expect(solid.shadowSide).toBe(THREE.BackSide); // bóng đổ như vật liệu một mặt trước đây
    expect(cols.material.side).toBe(THREE.DoubleSide); // cột (InstancedMesh) cao 4 m
    expect(low.side).toBe(THREE.FrontSide); // đồ thấp dưới mặt cắt: không tốn thêm mặt sau
    expect(glass.side).toBe(THREE.FrontSide);
    expect(line.clippingPlanes).toHaveLength(1);
  });

  it('clones a material already cut by another piece instead of moving it to this piece plane', () => {
    const shared = new THREE.MeshBasicMaterial({ color: '#123456' });
    const g1 = new THREE.Group();
    const g2 = new THREE.Group();
    const m1 = mesh(shared);
    const m2 = mesh(shared);
    g1.add(m1);
    g2.add(m2);
    const claimed = new WeakMap();
    const p1 = new THREE.Plane(new THREE.Vector3(0, -1, 0), 3.6);
    const p2 = new THREE.Plane(new THREE.Vector3(0, -1, 0), 5.9);
    applyCutaway(g1, p1, claimed);
    applyCutaway(g2, p2, claimed);
    expect(m1.material).toBe(shared);
    expect(m1.material.clippingPlanes).toEqual([p1]);
    expect(m2.material).not.toBe(shared);
    expect(m2.material.clippingPlanes).toEqual([p2]);
    expect(m2.material.color.getHexString()).toBe('123456');
  });

  it('on floor 3 (all pieces built with ONE ctx, like the tests) every mesh ends up clipped by its own piece only', async () => {
    const seed = floors['3'];
    const ctx = { ...createRoomCtx(THREE), shellScale: seed.shellScale };
    const shell = instantiatePiece(THREE, ctx, await loadPiece(url('public', 'floors', '3', 'shell.js'), { isShell: true }), { id: 'floor3' });
    const rooms = {};
    for (const pl of seed.rooms) rooms[pl.id] = instantiatePiece(THREE, ctx, await loadPiece(url('public', 'rooms', `${pl.id}.js`), { expectedId: pl.id }), { id: pl.id });
    const a = assembleFloor(THREE, ctx, { floorId: '3', shell, rooms, floorLayout: seed });
    const cuts = floorCuts({ shell, rooms, floorLayout: seed });
    expect(cuts.map((c) => c.key).sort()).toEqual(['imac', 'libhall', 'shell', 'studio', 'winlab']);
    expect(cuts.find((c) => c.key === 'studio').doors).toEqual(rooms.studio.meta.doors);
    // tường khung tầng: collider dài (lõi / cột không tính); lầu 3 chỉ có cột → không có tường
    expect(cuts.find((c) => c.key === 'shell').walls).toEqual([]);
    const claimed = new WeakMap();
    const planes = new Map();
    for (const c of cuts) {
      const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), c.height);
      planes.set(c.key, plane);
      applyCutaway(c.key === 'shell' ? shell.group : rooms[c.key].group, plane, claimed);
    }
    expect(cuts.find((c) => c.key === 'shell').height).toBeCloseTo(5.0 - CUT_MARGIN, 9);
    expect(cuts.find((c) => c.key === 'studio').height).toBeCloseTo(rooms.studio.meta.size.h - CUT_MARGIN, 9);
    const owner = new Map();
    for (const [key, g] of [['shell', shell.group], ...Object.entries(rooms).map(([k, r]) => [k, r.group])]) {
      g.traverse((o) => {
        if (!o.material || o.isSprite) return;
        for (const m of [].concat(o.material)) {
          expect(m.clippingPlanes, `${key}/${o.name}`).toEqual([planes.get(key)]);
          if (owner.has(m)) expect(owner.get(m), `vật liệu dùng chung giữa ${owner.get(m)} và ${key}`).toBe(key);
          owner.set(m, key);
        }
      });
    }
    expect(a.group.children.length).toBeGreaterThan(0);
  });
});

describe('shell heights (meta.height)', () => {
  it.each([['1', 10.0], ['2', 5.0], ['3', 5.0], ['9', 5.0]])('floor %s shell declares height %s', async (id, h) => {
    const piece = await loadPiece(url('public', 'floors', id, 'shell.js'), { isShell: true });
    expect(piece.errors).toEqual([]);
    expect(piece.meta.height).toBe(h);
    expect(piece.meta.ceilingHeight).toBe(h);
  });

  it('validateMeta rejects a non-positive / non-numeric shell height', () => {
    const shell = { id: 's', name: 'S', walkable: [[0, 0], [1, 0], [1, 1]], elevators: [], frames: [] };
    expect(validateMeta(shell, { isShell: true }).errors).toEqual([]);
    expect(validateMeta({ ...shell, height: 4.5 }, { isShell: true }).errors).toEqual([]);
    expect(validateMeta({ ...shell, height: 0 }, { isShell: true }).errors.join(' ')).toMatch(/height/);
    expect(validateMeta({ ...shell, height: '4' }, { isShell: true }).errors.join(' ')).toMatch(/height/);
  });

  it('floor 9: the auditorium cut stays above the LED screen top and the truss (default camera sees them whole)', async () => {
    const piece = await loadPiece(url('public', 'rooms', 'auditorium.js'), { expectedId: 'auditorium' });
    const scr = piece.meta.frames.find((f) => f.id === 'screen');
    const h = cutHeightOf(piece.meta);
    expect(h).toBeGreaterThan(scr.y + scr.h / 2);
    expect(h).toBeGreaterThan(piece.meta.size.h - 0.45 + 0.35 / 2); // giàn truss: hộp 0,35 m, tâm 0,45 m dưới trần
    expect(h).toBeLessThan(piece.meta.size.h);
    // camera mặc định trong nhà (pitch 0,28, cách 6,8 m, nhìn vào 1,4 m → cao ~3,29 m) ở dưới mặt cắt hội trường: không cắt gì của phòng
    expect(cutConstant(h, 1.4 + Math.sin(0.28) * 6.8)).toBe(NO_CUT);
  });
});
