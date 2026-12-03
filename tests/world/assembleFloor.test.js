import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadPiece, instantiatePiece } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { frameLocal, pointLocal, seatLocal } from '../../lib/rooms/contract.js';
import { toWorld } from '../../lib/geometry/rect.js';
import { assembleFloor } from '../../lib/world/assembleFloor.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);

async function pieces(shellScale = 1) {
  const ctx = { ...createRoomCtx(THREE), shellScale };
  const shellP = await loadPiece(url('tests', 'fixtures', 'floors', 'hall40.js'), { expectedId: 'hall40', isShell: true });
  const sampleP = await loadPiece(url('public', 'rooms', '_sample.js'), { expectedId: '_sample' });
  return {
    ctx,
    shell: instantiatePiece(THREE, ctx, shellP, { id: 'hall40' }),
    sample: instantiatePiece(THREE, ctx, sampleP, { id: '_sample' }),
    inst: (p, o) => instantiatePiece(THREE, ctx, p, o),
  };
}

const layout = (rooms, shellScale = 1) => ({ shellScale, plan: '', rooms, connections: [] });

describe('assembleFloor', () => {
  it('assembles shell + sample room with walls and world frames', async () => {
    const { ctx, shell, sample } = await pieces();
    const pl = { id: '_sample', x: 5, z: 0, rot: 90 };
    const r = assembleFloor(THREE, ctx, { floorId: 'f1', shell, rooms: { _sample: sample }, floorLayout: layout([pl]) });
    expect(r.group.name).toBe('floor-f1');
    expect(r.segments.length).toBeGreaterThan(0);
    const f1 = r.frames.find((f) => f.key === '_sample' && f.frameId === 'f1');
    expect(f1).toBeTruthy();
    const fl = frameLocal(sample.meta, sample.meta.frames[0]);
    const [wx, wz] = toWorld([fl.x, fl.z], pl);
    expect(f1.world.x).toBeCloseTo(wx, 4);
    expect(f1.world.z).toBeCloseTo(wz, 4);
    expect(f1.world.y).toBeCloseTo(fl.y, 4);
    expect(f1.kind).toBe('wall');
    expect(f1.w).toBe(sample.meta.frames[0].w);
    expect(f1.h).toBe(sample.meta.frames[0].h);
    expect(f1.w).toBeGreaterThan(0);
    const sp = sample.meta.spawn;
    const [sx, sz] = toWorld([sp.x, sp.z], pl);
    expect(r.roomSpawns._sample.x).toBeCloseTo(sx, 6);
    expect(r.roomSpawns._sample.z).toBeCloseTo(sz, 6);
    expect(r.elevators).toEqual([{ x: 0, z: -15, rot: 0 }]);
    expect(r.anchors).toEqual({ hall: { x: 0, z: 0 } });
    expect(r.missingRooms).toEqual([]);
    expect(r.placeholderRooms).toEqual([]);
  });

  it('reports missing rooms without throwing', async () => {
    const { ctx, shell, sample, inst } = await pieces();
    const ghost = inst(await loadPiece(url('tests', 'fixtures', 'rooms', 'nope.js')), { id: 'ghost-room' });
    expect(ghost.isPlaceholder).toBe(true);
    const fl = layout([
      { id: '_sample', x: 0, z: 0, rot: 0 },
      { id: 'ghost-room', x: 15, z: 0, rot: 0 },
      { id: 'absent', x: -15, z: 0, rot: 0 },
    ]);
    const r = assembleFloor(THREE, ctx, { floorId: 'f1', shell, rooms: { _sample: sample, 'ghost-room': ghost }, floorLayout: fl });
    expect(r.missingRooms.sort()).toEqual(['absent', 'ghost-room']);
    expect(r.placeholderRooms).toEqual(['ghost-room']);
    expect(r.group.children.length).toBe(3); // shell + 2 rooms (absent skipped)
  });

  it('scales walkable, elevators and anchors by shellScale', async () => {
    const { ctx, shell } = await pieces(2);
    const r = assembleFloor(THREE, ctx, { floorId: 'f1', shell, rooms: {}, floorLayout: layout([], 2) });
    expect(r.walkable).toEqual([[-40, -40], [40, -40], [40, 40], [-40, 40]]);
    expect(r.elevators).toEqual([{ x: 0, z: -30, rot: 0 }]);
    expect(r.anchors.hall).toEqual({ x: 0, z: 0 });
    expect(r.segments.length).toBe(4);
  });

  it('puts rotated room colliders at the right world place', async () => {
    const { ctx, shell, sample } = await pieces();
    const withCol = { ...sample, colliders: [{ x: 1, z: 0, w: 2, d: 1 }] };
    const pl = { id: '_sample', x: 5, z: 0, rot: 90 };
    const base = assembleFloor(THREE, ctx, { floorId: 'f1', shell, rooms: { _sample: { ...sample, colliders: [] } }, floorLayout: layout([pl]) });
    const r = assembleFloor(THREE, ctx, { floorId: 'f1', shell, rooms: { _sample: withCol }, floorLayout: layout([pl]) });
    expect(r.segments.length).toBe(base.segments.length + 4);
    // local (1,0) rotated 90deg clockwise -> world (5, 1); box 2x1 becomes 1 wide in x, 2 in z
    const extra = r.segments.slice(base.segments.length);
    const xs = extra.flatMap((s) => [s[0], s[2]]);
    const zs = extra.flatMap((s) => [s[1], s[3]]);
    expect(Math.min(...xs)).toBeCloseTo(4.5, 6);
    expect(Math.max(...xs)).toBeCloseTo(5.5, 6);
    expect(Math.min(...zs)).toBeCloseTo(0, 6);
    expect(Math.max(...zs)).toBeCloseTo(2, 6);
  });

  it('scales shell point stand positions and collects points/updaters', async () => {
    const { ctx, shell, sample } = await pieces(2);
    const pt = { id: 'p1', title: 'T', desc: 'D', x: 3, z: 4 };
    const meta = { ...shell.meta, points: [pt] };
    const upd = () => {};
    const shell2 = { ...shell, meta, update: upd };
    const r = assembleFloor(THREE, ctx, {
      floorId: 'f1', shell: shell2, rooms: { _sample: { ...sample, update: upd } }, floorLayout: layout([{ id: '_sample', x: 0, z: 0, rot: 0 }], 2),
    });
    const loc = pointLocal(meta, pt);
    const p = r.points.find((q) => q.key === 'shell-f1');
    expect(p.point).toBe(pt);
    expect(p.world.x).toBeCloseTo(loc.x * 2, 6);
    expect(p.world.z).toBeCloseTo(loc.z * 2, 6);
    expect(p.world.standX).toBeCloseTo(loc.standX * 2, 6);
    expect(p.world.standZ).toBeCloseTo(loc.standZ * 2, 6);
    expect(p.world.y).toBeCloseTo(loc.y, 6);
    expect(r.updaters).toEqual([upd, upd]);
  });

  it('carries a frame stand spot (standX/standZ) to world for rooms, scaled for the shell', async () => {
    const { ctx, shell, sample } = await pieces(2);
    const frames = sample.meta.frames.map((f, i) => (i === 0 ? { ...f, standX: 1, standZ: -1.5 } : f));
    const room = { ...sample, meta: { ...sample.meta, frames } };
    const shellFrames = [{ id: 'sf', x: 3, z: 4, rot: 0, y: 1.7, w: 1, h: 1, standX: 3, standZ: 5 }];
    const g = shell.group.clone();
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(1, 1));
    plate.name = 'frame:sf';
    plate.position.set(6, 1.7, 8);
    g.add(plate);
    const sh = { ...shell, group: g, meta: { ...shell.meta, frames: shellFrames } };
    const pl = { id: '_sample', x: 5, z: -2, rot: 90 };
    const r = assembleFloor(THREE, ctx, { floorId: 'f1', shell: sh, rooms: { _sample: room }, floorLayout: layout([pl], 2) });
    const rf = r.frames.find((f) => f.key === '_sample' && f.frameId === frames[0].id);
    const [sx, sz] = toWorld([1, -1.5], pl);
    expect(rf.stand.x).toBeCloseTo(sx, 6);
    expect(rf.stand.z).toBeCloseTo(sz, 6);
    expect(r.frames.find((f) => f.key === '_sample' && f.frameId === frames[1].id).stand).toBeNull();
    const sfr = r.frames.find((f) => f.key === 'shell-f1' && f.frameId === 'sf');
    expect(sfr.stand).toEqual({ x: 6, z: 10 });
  });

  it('transforms room seats to world: position, floor height, facing (rot + room rot) and stand spot', async () => {
    const { ctx, shell, sample } = await pieces();
    const seats = [
      { id: 'g1', x: -2, z: 1, rot: -90, y: 0.52, standX: -2, standZ: 2.2 },
      { id: 'g2', x: 3, z: -1, rot: 0 },
    ];
    const room = { ...sample, meta: { ...sample.meta, seats } };
    const pl = { id: '_sample', x: 5, z: -2, rot: 90 };
    const r = assembleFloor(THREE, ctx, { floorId: 'f1', shell, rooms: { _sample: room }, floorLayout: layout([pl]) });
    expect(r.seats.map((s) => [s.key, s.seatId])).toEqual([['_sample', 'g1'], ['_sample', 'g2']]);
    for (const [i, s] of seats.entries()) {
      const l = seatLocal(s);
      const w = r.seats[i].world;
      const [x, z] = toWorld([l.x, l.z], pl);
      const [sx, sz] = toWorld([l.standX, l.standZ], pl);
      expect(w.x).toBeCloseTo(x, 6);
      expect(w.z).toBeCloseTo(z, 6);
      expect(w.standX).toBeCloseTo(sx, 6);
      expect(w.standZ).toBeCloseTo(sz, 6);
      expect(w.y).toBe(l.y);
      expect(w.rot).toBe(l.rot + 90);
    }
    // ghế quay mặt +X (rot -90) trong phòng xoay 90° thì nhìn về +Z (rot 0) trong thế giới
    expect(r.seats[0].world.rot).toBe(0);
    // không có ghế thì mảng rỗng
    expect(assembleFloor(THREE, ctx, { floorId: 'f1', shell, rooms: {}, floorLayout: layout([]) }).seats).toEqual([]);
  });

  it('keeps the rot of shell colliders (diagonal walls, turned standees)', () => {
    const ctx = { ...createRoomCtx(THREE), shellScale: 1 };
    const shell = {
      meta: { id: 'diag', name: 'Chéo', walkable: [[-10, -10], [10, -10], [10, 10], [-10, 10]], elevators: [] },
      group: new THREE.Group(),
      colliders: [{ x: 0, z: 0, w: 4, d: 0.2, rot: 45 }],
    };
    const r = assembleFloor(THREE, ctx, { floorId: 'd', shell, rooms: {}, floorLayout: layout([]) });
    const edges = r.segments.slice(4); // 4 cạnh walkable, rồi tới 4 cạnh collider
    expect(edges.length).toBe(4);
    const xs = edges.map((s) => s[0]);
    const zs = edges.map((s) => s[1]);
    // xoay 45°: các góc nằm gần đường chéo x = z, không còn là hình chữ nhật 4 × 0,2 thẳng trục
    expect(Math.max(...xs)).toBeCloseTo(Math.SQRT1_2 * 2.1, 5);
    expect(Math.max(...zs)).toBeCloseTo(Math.SQRT1_2 * 2.1, 5);
    // collider xoay 45°: phòng đặt ở góc (1,5; -1,5) không chạm, ở (1,5; 1,5) chồng lên
    const sample = { meta: { id: 's', name: 'S', size: { w: 1, d: 1, h: 3 }, doors: [] }, group: new THREE.Group(), colliders: [] };
    const at = (x, z) => assembleFloor(THREE, ctx, { floorId: 'd', shell, rooms: { s: sample }, floorLayout: layout([{ id: 's', x, z, rot: 0 }]) })
      .issues.filter((i) => i.code === 'OVERLAP');
    expect(at(1.5, -1.5)).toEqual([]);
    expect(at(1.5, 1.5).length).toBe(1);
  });
});

describe('assembleFloor – trần tự động (meta.ceilingHeight của khung tầng)', () => {
  const ctx = { ...createRoomCtx(THREE), shellScale: 1 };
  const mkShell = (extra = {}) => ({
    meta: { id: 'hall', name: 'Sảnh', walkable: [[-20, -20], [20, -20], [20, 20], [-20, 20]], elevators: [], height: 3.4, ...extra },
    group: new THREE.Group(),
    colliders: [],
  });
  // phòng 10 × 4 (dài theo x khi rot 0)
  const room = () => ({ meta: { id: 'r', name: 'R', size: { w: 10, d: 4, h: 3.6 }, doors: [] }, group: new THREE.Group(), colliders: [] });
  const ceilingAbove = (r, x, z) => {
    const c = r.ceiling;
    if (!c) return false;
    c.updateMatrixWorld(true);
    const rc = new THREE.Raycaster(new THREE.Vector3(x, 1.6, z), new THREE.Vector3(0, 1, 0));
    return rc.intersectObject(c, false).length > 0;
  };

  it('không bật khi khung tầng không khai báo ceilingHeight', () => {
    const r = assembleFloor(THREE, ctx, { floorId: 'a', shell: mkShell(), rooms: { r: room() }, floorLayout: layout([{ id: 'r', x: 0, z: 0, rot: 0 }]) });
    expect(r.ceiling).toBeNull();
  });

  it('phủ walkable ở độ cao ceilingHeight, mặt quay xuống, thuộc khung tầng (mặt cắt nhà búp bê của khung tầng)', () => {
    const shell = mkShell({ ceilingHeight: 3.25 });
    const r = assembleFloor(THREE, ctx, { floorId: 'a', shell, rooms: {}, floorLayout: layout([]) });
    expect(r.ceiling).toBeTruthy();
    expect(r.ceiling.name).toBe('auto-ceiling');
    expect(r.ceiling.parent).toBe(shell.group);
    const box = new THREE.Box3().setFromObject(r.ceiling);
    expect(box.min.y).toBeCloseTo(3.25, 6);
    expect(box.max.y).toBeCloseTo(3.25, 6);
    expect(box.min.x).toBeCloseTo(-20, 6);
    expect(box.max.z).toBeCloseTo(20, 6);
    // pháp tuyến hướng xuống
    const n = new THREE.Vector3(0, 0, 1).applyQuaternion(r.ceiling.getWorldQuaternion(new THREE.Quaternion()));
    expect(n.y).toBeCloseTo(-1, 6);
    for (const [x, z] of [[0, 0], [-18, 15], [17, -17]]) expect(ceilingAbove(r, x, z), `${x},${z}`).toBe(true);
  });

  it('chừa lỗ đúng khung mỗi phòng đã đặt (theo x, z, rot của bố cục); hành lang vẫn có trần', () => {
    const rooms = { a: room(), b: room() };
    const pls = [{ id: 'a', x: -8, z: -10, rot: 0 }, { id: 'b', x: 10, z: 8, rot: 90 }];
    const r = assembleFloor(THREE, ctx, { floorId: 'a', shell: mkShell({ ceilingHeight: 3.25 }), rooms, floorLayout: layout(pls) });
    // phòng a (rot 0): dài theo x – trong phòng không có trần tự động, kể cả gần hai đầu
    for (const [x, z] of [[-8, -10], [-12.8, -10], [-3.2, -10], [-8, -11.8]]) expect(ceilingAbove(r, x, z), `a ${x},${z}`).toBe(false);
    // ngay ngoài phòng a có trần
    for (const [x, z] of [[-13.3, -10], [-8, -12.3], [-8, -7.7]]) expect(ceilingAbove(r, x, z), `quanh a ${x},${z}`).toBe(true);
    // phòng b (rot 90): dài theo z – trong phòng không có trần
    for (const [x, z] of [[10, 8], [10, 3.2], [10, 12.8], [11.8, 8]]) expect(ceilingAbove(r, x, z), `b ${x},${z}`).toBe(false);
    // nếu bỏ qua rot thì (14, 8) nằm trong phòng b; đúng ra là hành lang → có trần
    for (const [x, z] of [[14, 8], [6, 8], [10, 13.3]]) expect(ceilingAbove(r, x, z), `quanh b ${x},${z}`).toBe(true);
    // hành lang giữa
    expect(ceilingAbove(r, 0, 0)).toBe(true);
  });

  it('thay thế mesh ceiling / ceiling-lights tĩnh của khung tầng bằng auto-ceiling + auto-ceiling-lights và trả về ceilingHeight', () => {
    const shell = mkShell({ height: 5.0, ceilingHeight: 5.0 });
    const staticCeiling = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), ctx.mat('ceiling', { color: '#F1F5F9' }));
    staticCeiling.name = 'ceiling';
    const staticLights = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xffffff }));
    staticLights.name = 'ceiling-lights';
    shell.group.add(staticCeiling, staticLights);

    const r = assembleFloor(THREE, ctx, {
      floorId: '3',
      shell,
      rooms: { r: room() },
      floorLayout: layout([{ id: 'r', x: 0, z: 0, rot: 0 }]),
    });

    expect(shell.group.getObjectByName('ceiling')).toBeUndefined();
    expect(shell.group.getObjectByName('ceiling-lights')).toBeUndefined();
    expect(r.ceiling?.name).toBe('auto-ceiling');
    expect(r.ceiling.material.polygonOffset).toBe(true);
    expect(r.ceilingHeight).toBe(5.0);

    const lights = shell.group.getObjectByName('auto-ceiling-lights');
    expect(lights).toBeTruthy();
    expect(lights.isMesh).toBe(true);
    expect(lights.geometry.type).toBe('BufferGeometry');
    expect(lights.material.polygonOffset).toBe(true);
  });

  it('khi phòng phóng to (28 × 28 m), lỗ khoét auto-ceiling mở rộng theo và auto-ceiling-lights không rải đèn lọt vào trong phòng', () => {
    const shell = mkShell({ height: 5.0, ceilingHeight: 5.0 });
    const bigRoom = {
      meta: { id: 'r', name: 'R', size: { w: 28, d: 28, h: 5.0 }, doors: [] },
      group: new THREE.Group(),
      colliders: [],
    };
    const r = assembleFloor(THREE, ctx, {
      floorId: '3',
      shell,
      rooms: { r: bigRoom },
      floorLayout: layout([{ id: 'r', x: 0, z: 0, rot: 0 }]),
    });

    expect(ceilingAbove(r, 0, 0)).toBe(false);
    expect(ceilingAbove(r, 13.5, -13.5)).toBe(false);
    expect(ceilingAbove(r, 16, 0)).toBe(true);

    const lights = shell.group.getObjectByName('auto-ceiling-lights');
    expect(lights).toBeTruthy();
    const pos = lights.geometry.attributes.position;
    let insideCount = 0;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      if (Math.abs(x) < 14.0 && Math.abs(z) < 14.0) insideCount++;
    }
    expect(insideCount).toBe(0);
  });

  it('khi chạy lại assembleFloor trên cùng shell, dispose material của auto-ceiling cũ nhưng bảo vệ ctx.mat("ceiling") dùng chung của ceiling tĩnh', () => {
    const localCtx = { ...createRoomCtx(THREE), shellScale: 1 };
    const shell = mkShell({ height: 5.0, ceilingHeight: 5.0 });
    const cachedMat = localCtx.mat('ceiling', { color: '#F1F5F9' });
    const cachedDisposeSpy = vi.spyOn(cachedMat, 'dispose');
    const staticCeiling = new THREE.Mesh(new THREE.PlaneGeometry(10, 10), cachedMat);
    staticCeiling.name = 'ceiling';
    shell.group.add(staticCeiling);

    const first = assembleFloor(THREE, localCtx, {
      floorId: '3',
      shell,
      rooms: { r: room() },
      floorLayout: layout([{ id: 'r', x: 0, z: 0, rot: 0 }]),
    });

    expect(cachedDisposeSpy).not.toHaveBeenCalled();
    expect(first.ceiling?.material?.userData?.ownedByAutoCeiling).toBe(true);

    const firstAutoMatDisposeSpy = vi.spyOn(first.ceiling.material, 'dispose');
    const firstAutoGeoDisposeSpy = vi.spyOn(first.ceiling.geometry, 'dispose');

    const second = assembleFloor(THREE, localCtx, {
      floorId: '3',
      shell,
      rooms: { r: room() },
      floorLayout: layout([{ id: 'r', x: 2, z: 0, rot: 0 }]),
    });

    expect(firstAutoMatDisposeSpy).toHaveBeenCalledTimes(1);
    expect(firstAutoGeoDisposeSpy).toHaveBeenCalledTimes(1);
    expect(cachedDisposeSpy).not.toHaveBeenCalled();
    expect(second.ceiling).not.toBe(first.ceiling);
    expect(second.ceiling.parent).toBe(shell.group);
  });
});
