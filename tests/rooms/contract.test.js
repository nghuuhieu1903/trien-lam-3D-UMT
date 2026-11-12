import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import {
  LIMITS,
  doorLocal,
  frameLocal,
  pointLocal,
  wallSegments,
  validateMeta,
  validateBuild,
  checkWalkability,
  countTriangles,
  seatLocal,
} from '../../lib/rooms/contract.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { placeholderMeta, buildPlaceholder } from '../../lib/rooms/placeholder.js';
import * as sample from '../../public/rooms/_sample.js';

const clone = (o) => JSON.parse(JSON.stringify(o));
const segLen = ([ax, az, bx, bz]) => Math.hypot(bx - ax, bz - az);
const room10x8 = (doors) => ({
  id: 't',
  name: 't',
  size: { w: 10, d: 8, h: 3.2 },
  doors,
  frames: [],
  spawn: { x: 0, z: 2, facing: 'N' },
});

describe('LIMITS', () => {
  it('has the agreed values', () => {
    expect(LIMITS).toEqual({
      minRoomSize: 7,
      minDoorWidth: 1.8,
      minDoorHeight: 2.6,
      minWalkway: 1.5,
      maxTriangles: 40000,
      maxMeshes: 150,
    });
  });
});

describe('validateMeta', () => {
  it('accepts the sample room', () => {
    const { errors } = validateMeta(sample.meta, { expectedId: '_sample' });
    expect(errors).toEqual([]);
  });
  it('rejects a room narrower than 7 m', () => {
    const m = clone(sample.meta);
    m.size.w = 6;
    const { errors } = validateMeta(m);
    expect(errors.some((e) => e.includes('6') && e.includes('7'))).toBe(true);
  });
  it('rejects a door narrower than 1.8 m', () => {
    const m = clone(sample.meta);
    m.doors[0].width = 1.2;
    const { errors } = validateMeta(m);
    expect(errors.some((e) => e.includes('1.2') && e.includes('1.8'))).toBe(true);
  });
  it('rejects an id that differs from the file name', () => {
    const { errors } = validateMeta(sample.meta, { expectedId: 'other' });
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.join(' ')).toContain('other');
  });
  it('requires doors to be an array', () => {
    const m = clone(sample.meta);
    delete m.doors;
    expect(validateMeta(m).errors.length).toBeGreaterThan(0);
  });
  it('rejects a frame overlapping a door', () => {
    const m = clone(sample.meta);
    m.frames.push({ id: 'fx', wall: 'S', offset: 0, y: 1.7, w: 1.6, h: 1.1 });
    expect(validateMeta(m).errors.some((e) => e.includes('fx') && e.includes('main'))).toBe(true);
  });
  it('rejects duplicate frame ids', () => {
    const m = clone(sample.meta);
    m.frames.push({ ...m.frames[0] });
    expect(validateMeta(m).errors.some((e) => e.includes(m.frames[0].id))).toBe(true);
  });
  it('shell skips minimum size but requires walkable and elevators', () => {
    const shell = { id: 'shell-1', name: 'Tầng 1', size: { w: 4, d: 4, h: 3 }, doors: [], frames: [] };
    const bad = validateMeta(shell, { isShell: true }).errors;
    expect(bad.some((e) => e.includes('walkable'))).toBe(true);
    expect(bad.some((e) => e.includes('elevators'))).toBe(true);
    expect(bad.some((e) => e.includes('tối thiểu 7'))).toBe(false);
    const ok = validateMeta(
      { ...shell, walkable: [[0, 0], [10, 0], [10, 10]], elevators: [] },
      { isShell: true },
    );
    expect(ok.errors).toEqual([]);
  });
  it('shell ceilingHeight (trần tự động): số hữu hạn > 2,6 m, cao hơn mặt cắt nhà búp bê của khung tầng', () => {
    const base = { id: 'shell-1', name: 'Tầng 1', walkable: [[0, 0], [10, 0], [10, 10]], elevators: [], height: 3.4 };
    const errs = (extra) => validateMeta({ ...base, ...extra }, { isShell: true }).errors;
    expect(errs({})).toEqual([]);
    expect(errs({ ceilingHeight: 3.25 })).toEqual([]);
    expect(errs({ ceilingHeight: 3.4 })).toEqual([]);
    for (const bad of [2.5, 2.6, 'cao', Infinity, NaN, null]) {
      expect(errs({ ceilingHeight: bad }).some((e) => e.includes('ceilingHeight')), String(bad)).toBe(true);
    }
    // thấp hơn mặt cắt (height − 0,25): góc ba trên cao sẽ không cắt được trần
    expect(errs({ ceilingHeight: 3.1 }).some((e) => e.includes('ceilingHeight'))).toBe(true);
  });
  it('validates info points', () => {
    const m = clone(sample.meta);
    m.points = [{ id: 'p1', title: 'Bàn', desc: 'Mô tả', x: 0, z: 0 }];
    expect(validateMeta(m).errors).toEqual([]);
    m.points.push({ id: 'p2', desc: 'x', x: 99, z: 0 });
    const errs = validateMeta(m).errors;
    expect(errs.some((e) => e.includes('p2'))).toBe(true);
  });
});

describe('doorLocal', () => {
  it('S door, offset 1, room 10×8', () => {
    const d = doorLocal(room10x8([]), { id: 'm', wall: 'S', offset: 1, width: 2 });
    expect(d).toMatchObject({ x: -1, z: 4, nx: 0, nz: 1, width: 2 });
  });
  it('N / E / W conventions', () => {
    const m = room10x8([]);
    expect(doorLocal(m, { wall: 'N', offset: 1, width: 2 })).toMatchObject({ x: 1, z: -4, nx: 0, nz: -1 });
    expect(doorLocal(m, { wall: 'E', offset: 1, width: 2 })).toMatchObject({ x: 5, z: 1, nx: 1, nz: 0 });
    expect(doorLocal(m, { wall: 'W', offset: 1, width: 2 })).toMatchObject({ x: -5, z: -1, nx: -1, nz: 0 });
  });
});

describe('frameLocal / pointLocal', () => {
  it('uses explicit x, z as-is for any kind (shell frames)', () => {
    const f = { id: 's1', x: 4, z: -2, rot: 90, y: 1.8, w: 1.6, h: 1.1 };
    const r = frameLocal({}, f);
    expect([r.x, r.y, r.z]).toEqual([4, 1.8, -2]);
    expect(r.rotY).toBeCloseTo(-Math.PI / 2, 8);
    expect(frameLocal({}, { id: 's2', x: 1, z: 2, w: 1, h: 1 }).rotY).toBeCloseTo(0, 8);
  });

  it('accepts shell frames with explicit x, z and no size, rejects bad rot', () => {
    const shell = {
      id: 'shellx', name: 'S', walkable: [[0, 0], [10, 0], [10, 10]], elevators: [],
      frames: [{ id: 's1', x: 1, z: 2, rot: 180, y: 1.7, w: 1.6, h: 1.1 }],
    };
    expect(validateMeta(shell, { isShell: true }).errors).toEqual([]);
    const bad = { ...shell, frames: [{ id: 's1', x: 1, z: 2, rot: 'x', w: 1.6, h: 1.1 }] };
    expect(validateMeta(bad, { isShell: true }).errors.join()).toContain('rot');
    expect(validateMeta({ ...shell, frames: [{ id: 's1', w: 1, h: 1 }] }, { isShell: true }).errors.length).toBeGreaterThan(0);
  });

  it('wall frame sits on the inner face, facing into the room', () => {
    const m = room10x8([]);
    // walls are centred on the outline: inner face 0.1 m in, frame 0.02 m in front of it
    const f = frameLocal(m, { id: 'f1', wall: 'N', offset: -2, y: 1.7, w: 1.6, h: 1.1 });
    expect(f.x).toBeCloseTo(-2);
    expect(f.y).toBeCloseTo(1.7);
    expect(f.z).toBeCloseTo(-3.88);
    expect(f.rotY).toBeCloseTo(0);
    const e = frameLocal(m, { id: 'f2', wall: 'E', offset: 0, y: 1.7, w: 1, h: 1 });
    expect(e.x).toBeCloseTo(4.88);
    expect(e.rotY).toBeCloseTo(-Math.PI / 2);
  });
  it('standee uses its own x, z and rot', () => {
    const f = frameLocal(room10x8([]), { id: 's', kind: 'standee', x: 1, z: 2, rot: 90, w: 0.8, h: 1.8 });
    expect(f.x).toBe(1);
    expect(f.z).toBe(2);
    expect(f.rotY).toBeCloseTo(-Math.PI / 2);
    expect(f.y).toBeGreaterThan(0.9);
  });
  it('point stands 1.2 m toward spawn by default', () => {
    const m = room10x8([]);
    m.spawn = { x: 0, z: 3 };
    const p = pointLocal(m, { id: 'p', x: 0, z: -2 });
    expect(p).toMatchObject({ x: 0, y: 1.6, z: -2 });
    expect(p.standX).toBeCloseTo(0);
    expect(p.standZ).toBeCloseTo(-0.8);
    expect(pointLocal(m, { id: 'q', x: 1, z: 1, y: 2, standX: 3, standZ: 4 })).toMatchObject({
      y: 2,
      standX: 3,
      standZ: 4,
    });
  });
});

describe('wallSegments', () => {
  it('10×8 room with a 2 m S door in the middle → 5 segments, total 34 m', () => {
    const m = room10x8([{ id: 'main', wall: 'S', offset: 0, width: 2, height: 2.6 }]);
    const segs = wallSegments(m);
    expect(segs).toHaveLength(5);
    expect(segs.reduce((s, g) => s + segLen(g), 0)).toBeCloseTo(34);
  });
  it('closed doors leave the wall whole', () => {
    const m = room10x8([{ id: 'main', wall: 'S', offset: 0, width: 2, height: 2.6 }]);
    const segs = wallSegments(m, []);
    expect(segs).toHaveLength(4);
    expect(segs.reduce((s, g) => s + segLen(g), 0)).toBeCloseTo(36);
  });
});

describe('countTriangles', () => {
  it('counts indexed, non-indexed and instanced meshes', () => {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1))); // 12
    g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1).toNonIndexed())); // 12
    g.add(new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), undefined, 3)); // 36
    expect(countTriangles(g)).toBe(60);
  });
});

describe('createRoomCtx', () => {
  it('exposes the Gemini palette, a cached (PBR) toon material and a canvas factory', () => {
    const ctx = createRoomCtx(THREE);
    expect(ctx.palette).toEqual({
      navy: '#1E376C',
      red: '#ED1B30',
      cyan: '#53C8E9',
      ink: '#1D2456',
      gray: '#59595B',
      floor: '#F1EBE1',
      wall: '#F7F3EC',
      wood: '#D9A35E',
      white: '#FFFFFF',
    });
    const a = ctx.toon('#ff0000');
    expect(a).toBeInstanceOf(THREE.MeshStandardMaterial);
    expect(ctx.toon('#ff0000')).toBe(a);
    expect(ctx.toon('#00ff00')).not.toBe(a);
    const c = ctx.createCanvas(64, 32);
    expect(c.width).toBe(64);
    expect(c.height).toBe(32);
    const g = c.getContext('2d');
    g.fillStyle = '#fff';
    g.font = 'bold 20px sans-serif';
    g.fillRect(0, 0, 10, 10);
    g.fillText('x', 0, 0);
    expect(g.measureText('abc').width).toBe(0);
    expect(() => new THREE.CanvasTexture(c)).not.toThrow();
  });
  it('toon(color, opts) returns a fresh, uncached material that cannot leak into the shared one', () => {
    const ctx = createRoomCtx(THREE);
    const shared = ctx.toon('#ffffff');
    const glass = ctx.toon('#ffffff', { opacity: 0.4, transparent: true });
    expect(glass).toBeInstanceOf(THREE.MeshStandardMaterial);
    expect(glass).not.toBe(shared);
    expect(glass.transparent).toBe(true);
    expect(glass.opacity).toBeCloseTo(0.4);
    expect(glass.roughness).toBe(shared.roughness);
    glass.opacity = 0.1;
    glass.map = new THREE.Texture();
    expect(ctx.toon('#ffffff')).toBe(shared);
    expect(shared.transparent).toBe(false);
    expect(shared.opacity).toBe(1);
    expect(shared.map).toBeNull();
    expect(ctx.toon('#ffffff', { transparent: true })).not.toBe(ctx.toon('#ffffff', { transparent: true }));
  });
  it('toon cache is keyed by the actual colour', () => {
    const ctx = createRoomCtx(THREE);
    expect(ctx.toon(new THREE.Color('#ff0000'))).not.toBe(ctx.toon(new THREE.Color('#00ff00')));
    expect(ctx.toon('#ff0000')).toBe(ctx.toon(0xff0000));
    expect(ctx.toon('#FF0000')).toBe(ctx.toon(new THREE.Color('#ff0000')));
  });
});

describe('walls are centred on the outline', () => {
  const ctx = createRoomCtx(THREE);
  const extent = (group) => new THREE.Box3().setFromObject(group);
  it('sample room walls stick out 0.1 m past the outline', () => {
    const b = extent(sample.build(THREE, ctx).group);
    expect(b.max.x).toBeCloseTo(sample.meta.size.w / 2 + 0.1);
    expect(b.min.z).toBeCloseTo(-sample.meta.size.d / 2 - 0.1);
  });
  it('placeholder walls stick out 0.1 m past the outline', () => {
    const meta = placeholderMeta('p');
    const b = extent(buildPlaceholder(THREE, ctx, meta).group);
    expect(b.max.x).toBeCloseTo(meta.size.w / 2 + 0.1);
    expect(b.min.z).toBeCloseTo(-meta.size.d / 2 - 0.1);
  });
});

describe('validateBuild', () => {
  const ctx = createRoomCtx(THREE);
  it('accepts the sample build', () => {
    const r = sample.build(THREE, ctx);
    const { errors } = validateBuild(sample.meta, r, THREE);
    expect(errors).toEqual([]);
  });
  it('reports a missing frame mesh', () => {
    const r = sample.build(THREE, ctx);
    const mesh = r.group.getObjectByName('frame:f1');
    mesh.parent.remove(mesh);
    const { errors } = validateBuild(sample.meta, r, THREE);
    expect(errors.some((e) => e.includes('frame:f1'))).toBe(true);
  });
  it('rejects a non-function update', () => {
    const r = sample.build(THREE, ctx);
    const { errors } = validateBuild(sample.meta, { ...r, update: 'x' }, THREE);
    expect(errors.some((e) => e.includes('update'))).toBe(true);
  });
  it('rejects bad group and colliders', () => {
    expect(validateBuild(sample.meta, { group: {}, colliders: [] }, THREE).errors.length).toBeGreaterThan(0);
    const r = sample.build(THREE, ctx);
    const bad = validateBuild(sample.meta, { ...r, colliders: [{ x: 0, z: 0, w: NaN, d: 1 }] }, THREE);
    expect(bad.errors.length).toBeGreaterThan(0);
  });
  it('triangles over the limit is an error, many meshes only a warning', () => {
    const r = sample.build(THREE, ctx);
    const geo = new THREE.BoxGeometry(1, 1, 1);
    for (let i = 0; i < 160; i++) r.group.add(new THREE.Mesh(geo));
    const many = validateBuild(sample.meta, r, THREE);
    expect(many.errors).toEqual([]);
    expect(many.warnings.some((w) => w.includes('150'))).toBe(true);
    r.group.add(new THREE.InstancedMesh(geo, undefined, 4000)); // 48 000 triangles
    expect(validateBuild(sample.meta, r, THREE).errors.some((e) => e.includes('40'))).toBe(true);
  });
});

describe('placeholder', () => {
  it('placeholderMeta is valid and buildPlaceholder passes validateBuild', () => {
    const meta = placeholderMeta('ghost-room', 'Phòng ma');
    expect(meta).toMatchObject({ id: 'ghost-room', name: 'Phòng ma', size: { w: 10, d: 10, h: 3.2 } });
    expect(meta.doors).toEqual([expect.objectContaining({ id: 'main', wall: 'S', width: 2 })]);
    expect(meta.frames.map((f) => f.id)).toEqual(['f1', 'f2', 'f3', 'f4']);
    expect(validateMeta(meta, { expectedId: 'ghost-room' }).errors).toEqual([]);
    const r = buildPlaceholder(THREE, createRoomCtx(THREE), meta);
    expect(validateBuild(meta, r, THREE).errors).toEqual([]);
    expect(checkWalkability(meta, r.colliders).errors).toEqual([]);
  });
  it('name defaults to id', () => {
    expect(placeholderMeta('abc').name).toBe('abc');
  });
});

describe('checkWalkability', () => {
  const ctx = createRoomCtx(THREE);
  it('the sample room is walkable, with no narrow aisles', () => {
    const { colliders } = sample.build(THREE, ctx);
    const r = checkWalkability(sample.meta, colliders);
    expect(r.errors).toEqual([]);
    expect(r.warnings).toEqual([]);
  });
  it('an aisle 1.0 m wide is walkable but warned as narrower than 1.5 m', () => {
    const m = room10x8([{ id: 'main', wall: 'S', offset: 0, width: 2, height: 2.6 }]);
    m.frames = [{ id: 'f1', wall: 'N', offset: 0, y: 1.7, w: 1.6, h: 1.1 }];
    // barrier across the room with a 1.0 m gap from x = -0.375 to 0.625
    const colliders = [
      { x: (-5 - 0.375) / 2, z: 0, w: 5 - 0.375, d: 1 },
      { x: (5 + 0.625) / 2, z: 0, w: 5 - 0.625, d: 1 },
    ];
    const r = checkWalkability(m, colliders);
    expect(r.errors).toEqual([]);
    expect(r.warnings).toHaveLength(1);
    expect(r.warnings[0]).toContain('hẹp hơn 1.5 m');
    expect(r.warnings[0]).toContain('khung f1');
  });
  it('a 9 × 1 m barrier across the middle blocks the far side', () => {
    const { colliders } = sample.build(THREE, ctx);
    const { errors } = checkWalkability(sample.meta, [...colliders, { x: 0, z: 0, w: 9, d: 1 }]);
    expect(errors.length).toBeGreaterThan(0);
    expect(errors.some((e) => e.includes('Không đi tới được'))).toBe(true);
    expect(errors.some((e) => e.includes('khung f1'))).toBe(true);
  });
  it('checks info points and standees', () => {
    const m = clone(sample.meta);
    m.points = [{ id: 'p1', title: 't', desc: 'd', x: 0, z: -3, standX: 0, standZ: -2.5 }];
    m.frames.push({ id: 's1', kind: 'standee', x: -3, z: -2.5, rot: 0, w: 0.8, h: 1.8 });
    const { colliders } = sample.build(THREE, ctx);
    expect(checkWalkability(m, colliders).errors).toEqual([]);
    const blocked = checkWalkability(m, [...colliders, { x: 0, z: 0, w: 9, d: 1 }]).errors;
    expect(blocked.some((e) => e.includes('điểm p1'))).toBe(true);
    expect(blocked.some((e) => e.includes('standee s1'))).toBe(true);
  });
});

describe('seats (ghế ngồi xem)', () => {
  const withSeats = (seats) => ({ ...clone(sample.meta), seats });
  it('seats are optional; a valid list passes', () => {
    expect(validateMeta(clone(sample.meta)).errors).toEqual([]);
    const m = withSeats([
      { id: 'g1', x: -2, z: -2, rot: -90 },
      { id: 'g-2_b', x: 1, z: -1.5, rot: 0, y: 0.52, standX: 1, standZ: -0.6 },
    ]);
    expect(validateMeta(m).errors).toEqual([]);
  });
  it('rejects a non-array, bad or duplicate ids, non-finite numbers', () => {
    expect(validateMeta(withSeats({})).errors.some((e) => e.includes('seats phải là mảng'))).toBe(true);
    const errs = validateMeta(withSeats([
      { id: 'a b', x: 0, z: 0, rot: 0 },
      { id: 'g1', x: 0, z: 0, rot: 0 },
      { id: 'g1', x: 1, z: 0, rot: 0 },
      { id: 'g2', x: Infinity, z: 0, rot: 0 },
      { id: 'g3', x: 0, z: 0 },
      { id: 'g4', x: 0, z: 0, rot: 0, y: Number.NaN },
    ])).errors;
    expect(errs.some((e) => e.includes('Ghế thứ 1') && e.includes('id không hợp lệ'))).toBe(true);
    expect(errs.some((e) => e.includes('Ghế g1 bị trùng id'))).toBe(true);
    expect(errs.some((e) => e.includes('Ghế g2') && e.includes('x, z'))).toBe(true);
    expect(errs.some((e) => e.includes('Ghế g3') && e.includes('rot'))).toBe(true);
    expect(errs.some((e) => e.includes('Ghế g4') && e.includes('y'))).toBe(true);
  });
  it('seat and its stand spot must lie inside the room; standX/standZ come together', () => {
    const errs = validateMeta(withSeats([
      { id: 'out', x: 4.5, z: 0, rot: 0 },
      { id: 'st', x: 0, z: 0, rot: 0, standX: 0, standZ: 9 },
      { id: 'half', x: 0, z: 0, rot: 0, standX: 1 },
    ])).errors;
    expect(errs.some((e) => e.includes('Ghế out') && e.includes('ngoài phòng'))).toBe(true);
    expect(errs.some((e) => e.includes('Ghế st') && e.includes('chỗ đứng'))).toBe(true);
    expect(errs.some((e) => e.includes('Ghế half') && e.includes('standX và standZ'))).toBe(true);
  });
  it('seatLocal: floor height defaults to 0, stand spot to the seat itself', () => {
    expect(seatLocal({ id: 'g', x: 1, z: 2, rot: 30 })).toEqual({ x: 1, y: 0, z: 2, rot: 30, standX: 1, standZ: 2 });
    expect(seatLocal({ id: 'g', x: 1, z: 2, rot: -90, y: 0.78, standX: 1, standZ: 0.5 }))
      .toEqual({ x: 1, y: 0.78, z: 2, rot: -90, standX: 1, standZ: 0.5 });
  });
  it('checkWalkability needs every seat stand spot to be reachable', () => {
    const ctx = createRoomCtx(THREE);
    const { colliders } = sample.build(THREE, ctx);
    const m = withSeats([{ id: 'g1', x: 0, z: -3.6, rot: 0, standX: 0, standZ: -2.6 }]);
    expect(checkWalkability(m, colliders).errors).toEqual([]);
    const blocked = checkWalkability(m, [...colliders, { x: 0, z: 0, w: 9, d: 1 }]).errors;
    expect(blocked.some((e) => e.includes('ghế g1'))).toBe(true);
  });
});

describe('frames viewed from a stand spot (màn hình trên sân khấu)', () => {
  const ctx = createRoomCtx(THREE);
  // khung tường đặt bằng x, z riêng trước tường N, phía sau một bục chắn: chỗ đứng xem mặc định (1 m trước khung) bị chắn
  const stageRoom = (frame) => ({ ...clone(sample.meta), frames: [frame] });
  const stage = { x: 0, z: -2.5, w: 9, d: 3 };
  const screen = { id: 'screen', wall: 'N', offset: 0, x: 0, z: -3.5, rot: 0, y: 2, w: 3, h: 1.2 };
  it('without standX/standZ the frame counts as unreachable', () => {
    const { colliders } = sample.build(THREE, ctx);
    const errs = checkWalkability(stageRoom(screen), [...colliders, stage]).errors;
    expect(errs.some((e) => e.includes('khung screen'))).toBe(true);
  });
  it('a reachable standX/standZ makes it viewable', () => {
    const { colliders } = sample.build(THREE, ctx);
    const m = stageRoom({ ...screen, standX: 0, standZ: 1.5 });
    expect(validateMeta(m).errors).toEqual([]);
    expect(checkWalkability(m, [...colliders, stage]).errors).toEqual([]);
  });
  it('standX/standZ must come together and lie inside the room', () => {
    expect(validateMeta(stageRoom({ ...screen, standX: 0 })).errors.some((e) => e.includes('standX và standZ'))).toBe(true);
    expect(validateMeta(stageRoom({ ...screen, standX: 0, standZ: 30 })).errors.some((e) => e.includes('chỗ đứng'))).toBe(true);
  });
});
