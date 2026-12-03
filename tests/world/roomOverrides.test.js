// Chỉnh sửa phòng trên tầng thật: tường kính / đặc / màu theo chỉnh sửa, cửa mới khoét tường + có lối va chạm,
// assembleFloor / validateFloor / checkWalkability đều thấy meta hiệu lực.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { loadPiece, instantiatePiece, applyOverride } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { checkWalkability, wallSegments, doorLocal, validateMeta, validateBuild } from '../../lib/rooms/contract.js';
import { toWorld } from '../../lib/geometry/rect.js';
import { assembleFloor } from '../../lib/world/assembleFloor.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
const seed = JSON.parse(readFileSync(new URL('../../storage-seed/data/layout.json', import.meta.url), 'utf8')).floors['3'];
const loadRoom = (id) => loadPiece(url('public', 'rooms', id + '.js'), { expectedId: id });
const studioDoors = (extra) => [{ id: 'main', wall: 'S', offset: 4.4, width: 2.0, height: 2.6 }, ...extra];

function wallMeshes(group) {
  const out = [];
  group.traverse((o) => { if (o.isMesh && o.userData.wallPiece) out.push(o); });
  return out;
}

async function floor3(overrides = {}) {
  const ctx = { ...createRoomCtx(THREE), shellScale: seed.shellScale };
  const shell = instantiatePiece(THREE, ctx, await loadPiece(url('public', 'floors', '3', 'shell.js'), { isShell: true }), { id: '3' });
  const rooms = {};
  for (const pl of seed.rooms) {
    const piece = applyOverride(await loadRoom(pl.id), overrides[pl.id], { expectedId: pl.id });
    rooms[pl.id] = instantiatePiece(THREE, { ...createRoomCtx(THREE), shellScale: seed.shellScale }, piece, { id: pl.id });
  }
  return { rooms, assembly: assembleFloor(THREE, ctx, { floorId: '3', shell, rooms, floorLayout: seed }) };
}

// Đoạn [ax,az,bx,bz] có cắt đoạn đi thẳng p→q không (va chạm tường của tour).
function crosses(s, p, q) {
  const [ax, az, bx, bz] = s;
  const d = (x1, z1, x2, z2, x3, z3) => (x2 - x1) * (z3 - z1) - (z2 - z1) * (x3 - x1);
  const d1 = d(ax, az, bx, bz, p[0], p[1]);
  const d2 = d(ax, az, bx, bz, q[0], q[1]);
  const d3 = d(p[0], p[1], q[0], q[1], ax, az);
  const d4 = d(p[0], p[1], q[0], q[1], bx, bz);
  return d1 * d2 < 0 && d3 * d4 < 0;
}

describe('buildWalls theo chỉnh sửa tường', () => {
  it('tường kính / đặc / màu theo từng tường, tường không nhắc tới giữ như code phòng', async () => {
    const studio = await loadRoom('studio');
    const plain = instantiatePiece(THREE, createRoomCtx(THREE), studio, { id: 'studio' });
    expect(wallMeshes(plain.group).every((m) => !m.material.transparent)).toBe(true);

    const eff = applyOverride(studio, { walls: { S: { kind: 'glass' }, E: { kind: 'solid', color: '#1E376C' } } });
    const inst = instantiatePiece(THREE, createRoomCtx(THREE), eff, { id: 'studio' });
    const byWall = (w) => wallMeshes(inst.group).filter((m) => m.userData.wallPiece.wall === w);
    expect(byWall('S').length).toBeGreaterThan(0);
    expect(byWall('S').every((m) => m.material.transparent && m.userData.wallPiece.glass)).toBe(true);
    expect(byWall('E').every((m) => !m.material.transparent && m.material.color.getHexString() === '1e376c')).toBe(true);
    expect(byWall('N').every((m) => !m.material.transparent && m.material.color.getHexString() === 'd1d5db')).toBe(true);
  });

  it('chỉnh sửa "Tường kín" thắng glassWalls của code phòng', async () => {
    const lib = await loadRoom('library'); // code phòng: glassWalls ['N', 'E']
    const inst = instantiatePiece(THREE, createRoomCtx(THREE), applyOverride(lib, { walls: { N: { kind: 'solid' } } }), { id: 'library' });
    const n = wallMeshes(inst.group).filter((m) => m.userData.wallPiece.wall === 'N');
    const e = wallMeshes(inst.group).filter((m) => m.userData.wallPiece.wall === 'E');
    expect(n.length).toBeGreaterThan(0);
    expect(n.every((m) => !m.material.transparent)).toBe(true);
    expect(e.every((m) => m.material.transparent)).toBe(true);
  });
});

describe('cửa mới trong chỉnh sửa', () => {
  it('khoét tường (mảnh tường + đoạn va chạm có khe đúng chỗ cửa), đi tới được mọi thứ qua cửa mới', async () => {
    const studio = await loadRoom('studio');
    const door = { id: 'east', wall: 'W', offset: 1, width: 1.8, height: 2.6 };
    const eff = applyOverride(studio, { doors: studioDoors([door]) });
    expect(eff.overrideErrors).toBeUndefined();
    const inst = instantiatePiece(THREE, createRoomCtx(THREE), eff, { id: 'studio' });
    const lintel = wallMeshes(inst.group).find((m) => m.userData.wallPiece.wall === 'W' && m.userData.wallPiece.y0 === 2.6);
    expect(lintel.userData.wallPiece.a).toBeCloseTo(0.1, 6);
    expect(lintel.userData.wallPiece.b).toBeCloseTo(1.9, 6);
    const dl = doorLocal(eff.meta, door);
    const through = [[dl.x + dl.nx, dl.z + dl.nz], [dl.x - dl.nx, dl.z - dl.nz]];
    expect(wallSegments(eff.meta).some((s) => crosses(s, ...through))).toBe(false);
    expect(wallSegments(studio.meta).some((s) => crosses(s, ...through))).toBe(true);
    const w = checkWalkability(eff.meta, inst.colliders);
    expect(w.errors).toEqual([]);
  });

  it('cửa mở ra sau tấm rèm (vật cản sát tường ngay lối vào) bị báo chắn', async () => {
    const studio = await loadRoom('studio');
    // tường S studio có rèm đen dài 7,2 m sát mặt trong (offset −4,8 → 2,4)
    const meta = applyOverride(studio, { doors: studioDoors([{ id: 'behind', wall: 'S', offset: 0, width: 1.8, height: 2.6 }]) }).meta;
    const inst = instantiatePiece(THREE, createRoomCtx(THREE), studio, { id: 'studio' });
    expect(checkWalkability(meta, inst.colliders).errors).toContain('Cửa behind bị chắn ngay lối vào');
  });
});

describe('assembleFloor lầu 3 với chỉnh sửa studio', () => {
  it('cửa mới phía sảnh Đông: tường tầng có khe, bố cục không báo cửa bị chắn; khung dời theo chỉnh sửa', async () => {
    const door = { id: 'east', wall: 'W', offset: 1, width: 1.8, height: 2.6 };
    const frames = [{ id: 'f4', wall: 'E', offset: -2.5, y: 2.1, w: 1.2, h: 0.9 }, { id: 'nf', wall: 'N', offset: 0, y: 2, w: 1, h: 1 }];
    const { rooms, assembly } = await floor3({ studio: { doors: studioDoors([door]), frames } });
    const pl = seed.rooms.find((r) => r.id === 'studio');
    expect(rooms.studio.meta.doors.map((d) => d.id)).toEqual(['main', 'east']);
    expect(assembly.issues.filter((i) => i.roomId === 'studio')).toEqual([]);
    const dl = doorLocal(rooms.studio.meta, door);
    const out = toWorld([dl.x + dl.nx * 1.2, dl.z + dl.nz * 1.2], pl);
    const inn = toWorld([dl.x - dl.nx * 1.2, dl.z - dl.nz * 1.2], pl);
    expect(assembly.segments.some((s) => crosses(s, out, inn))).toBe(false);

    const keys = assembly.frames.filter((f) => f.key === 'studio').map((f) => f.frameId).sort();
    expect(keys).toEqual(['backdrop-cyc', 'f4', 'nf', 'sign-studio']);
    const f4 = assembly.frames.find((f) => f.key === 'studio' && f.frameId === 'f4');
    expect(f4.world.y).toBeCloseTo(2.1, 5);
  });

  it('cửa mới mở ra ngoài sàn đi được: validateFloor báo DOOR_BLOCKED', async () => {
    // tường N của studio (xoay 180°) nằm sát mép Nam toà nhà
    const { assembly } = await floor3({ studio: { doors: studioDoors([{ id: 'out', wall: 'N', offset: 0, width: 1.8, height: 2.6 }]) } });
    expect(assembly.issues.some((i) => i.roomId === 'studio' && i.code === 'DOOR_BLOCKED')).toBe(true);
  });

  it('không có chỉnh sửa: tầng như cũ', async () => {
    const { rooms, assembly } = await floor3();
    expect(rooms.studio.meta.doors.map((d) => d.id)).toEqual(['main']);
    expect(assembly.frames.filter((f) => f.key === 'studio')).toHaveLength(8);
  });
});

describe('phá tường mở thông (walls[w].kind === "open")', () => {
  it('studio mở tường N và S: bỏ mesh tường, bỏ wallSegments, ẩn displayZones gắn tường và đạt 0 lỗi', async () => {
    const studio = await loadRoom('studio');
    const eff = applyOverride(studio, { walls: { N: { kind: 'open' }, S: { kind: 'open' } } });
    expect(eff.overrideErrors).toBeUndefined();
    const inst = instantiatePiece(THREE, createRoomCtx(THREE), eff, { id: 'studio' });
    expect(inst.isPlaceholder).toBe(false);
    expect(inst.errors).toEqual([]);

    const wMeshes = wallMeshes(inst.group);
    expect(wMeshes.some((m) => m.userData.wallPiece.wall === 'N' || m.userData.wallPiece.wall === 'S')).toBe(false);
    expect(wMeshes.some((m) => m.userData.wallPiece.wall === 'E')).toBe(true);
    expect(wMeshes.some((m) => m.userData.wallPiece.wall === 'W')).toBe(true);

    const segs = wallSegments(eff.meta);
    expect(segs.some((s) => crosses(s, [0, -8.5], [0, -6.5]))).toBe(false);
    expect(segs.some((s) => crosses(s, [-4.4, 8.5], [-4.4, 6.5]))).toBe(false);

    expect(inst.group.getObjectByName('frame:backdrop-cyc')).toBeUndefined();
    expect(inst.group.getObjectByName('frame:sign-studio')).toBeUndefined();
    expect(validateMeta(eff.meta, { expectedId: 'studio' }).errors).toEqual([]);
    expect(validateBuild(eff.meta, inst, THREE).errors).toEqual([]);
    expect(checkWalkability(eff.meta, inst.colliders).errors).toEqual([]);
  });

  it('onehub & coffee1: ẩn wall-brand (N) và art-campus (S) khi tường mở, 0 lỗi hợp đồng', async () => {
    const onehub = await loadRoom('onehub');
    const ohEff = applyOverride(onehub, { walls: { N: { kind: 'open' } } });
    expect(ohEff.overrideErrors).toBeUndefined();
    const ohInst = instantiatePiece(THREE, createRoomCtx(THREE), ohEff, { id: 'onehub' });
    expect(ohInst.isPlaceholder).toBe(false);
    expect(ohInst.group.getObjectByName('frame:wall-brand')).toBeUndefined();
    expect(wallMeshes(ohInst.group).some((m) => m.userData.wallPiece.wall === 'N')).toBe(false);
    expect(checkWalkability(ohEff.meta, ohInst.colliders).errors).toEqual([]);

    const coffee1 = await loadRoom('coffee1');
    const cfEff = applyOverride(coffee1, { walls: { S: { kind: 'open' }, N: { kind: 'open' }, W: { kind: 'open' } } });
    expect(cfEff.overrideErrors).toBeUndefined();
    const cfInst = instantiatePiece(THREE, createRoomCtx(THREE), cfEff, { id: 'coffee1' });
    expect(cfInst.isPlaceholder).toBe(false);
    expect(cfInst.group.getObjectByName('frame:art-campus')).toBeUndefined();
    expect(cfInst.group.getObjectByName('frame:f1')).toBeUndefined();
    expect(wallMeshes(cfInst.group).every((m) => m.userData.wallPiece.wall === 'E')).toBe(true);
    expect(checkWalkability(cfEff.meta, cfInst.colliders).errors).toEqual([]);
  });

  it('mở cả 4 tường kết hợp doors: [] vẫn hợp lệ và đi bộ thông suốt', async () => {
    const studio = await loadRoom('studio');
    const eff = applyOverride(studio, {
      doors: [],
      walls: { N: { kind: 'open' }, E: { kind: 'open' }, S: { kind: 'open' }, W: { kind: 'open' } },
    });
    expect(eff.overrideErrors).toBeUndefined();
    const inst = instantiatePiece(THREE, createRoomCtx(THREE), eff, { id: 'studio' });
    expect(inst.isPlaceholder).toBe(false);
    expect(wallMeshes(inst.group)).toEqual([]);
    expect(wallSegments(eff.meta)).toEqual([]);
    expect(validateMeta(eff.meta, { expectedId: 'studio' }).errors).toEqual([]);
    expect(validateBuild(eff.meta, inst, THREE).errors).toEqual([]);
    expect(checkWalkability(eff.meta, inst.colliders).errors).toEqual([]);
  });
});

describe('Hướng B đổi kích thước sàn phòng (size: { w, d })', () => {
  it.each(['studio', 'library', 'coffee1'])('%s co giãn sàn/trần/tường biên tới 22 × 20 nhưng giữ nội thất theo cỡ gốc', async (id) => {
    const piece = await loadRoom(id);
    const origH = piece.meta.size.h;
    const eff = applyOverride(piece, { size: { w: 22, d: 20 } });
    expect(eff.overrideErrors).toBeUndefined();
    expect(eff.meta.size).toEqual({ w: 22, d: 20, h: origH });

    const inst = instantiatePiece(THREE, createRoomCtx(THREE), eff, { id });
    expect(inst.isPlaceholder).toBe(false);
    expect(inst.errors).toEqual([]);
    expect(validateMeta(eff.meta, { expectedId: id }).errors).toEqual([]);
    expect(validateBuild(eff.meta, inst, THREE).errors).toEqual([]);
    expect(checkWalkability(eff.meta, inst.colliders).errors).toEqual([]);

    let floorMesh = null;
    inst.group.traverse((o) => {
      if (o.isMesh && o.geometry?.type === 'PlaneGeometry' && Math.abs(o.rotation.x + Math.PI / 2) < 0.05 && Math.abs(o.position.y) < 0.05) {
        const p = o.geometry.parameters;
        if (!floorMesh || p.width * p.height > floorMesh.geometry.parameters.width * floorMesh.geometry.parameters.height) floorMesh = o;
      }
    });
    expect(floorMesh.geometry.parameters.width).toBeCloseTo(22, 5);
    expect(floorMesh.geometry.parameters.height).toBeCloseTo(20, 5);

    const wMeshes = wallMeshes(inst.group);
    expect(wMeshes.filter((m) => m.userData.wallPiece.wall === 'N').every((m) => Math.abs(m.position.z + 10) < 0.01)).toBe(true);
    expect(wMeshes.filter((m) => m.userData.wallPiece.wall === 'S').every((m) => Math.abs(m.position.z - 10) < 0.01)).toBe(true);
    expect(wMeshes.filter((m) => m.userData.wallPiece.wall === 'E').every((m) => Math.abs(m.position.x - 11) < 0.01)).toBe(true);
    expect(wMeshes.filter((m) => m.userData.wallPiece.wall === 'W').every((m) => Math.abs(m.position.x + 11) < 0.01)).toBe(true);

    if (id === 'studio') {
      const cyc = inst.group.getObjectByName('frame:backdrop-cyc');
      expect(cyc).toBeDefined();
      expect(cyc.position.z).toBeCloseTo(-15.2 / 2 + 0.206, 4);
    }
    if (id === 'coffee1') {
      // vách trong cổng vòm giữ ở x = 7.2 theo cỡ gốc, không nhảy ra x = 11
      const innerCol = inst.colliders.find((c) => Math.abs(c.x - 7.2) < 0.01);
      expect(innerCol).toBeDefined();
    }
  });
});
