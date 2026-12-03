// Logic thuần & kiểm tra ngân sách tam giác cho tab "Đạo cụ & Vật liệu".
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadPiece, instantiatePiece } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import {
  WALL_PALETTE,
  FLOOR_KINDS,
  FLOOR_PALETTE,
  CEILING_PALETTE,
  PROP_PALETTE,
  PROP_MATERIAL_OPTIONS,
  editFromMeta,
  editMeta,
  overrideFromEdit,
  addProp,
  moveProp,
  rotateProp,
  updateProp,
  removeProp,
  setSurfaces,
  setRoomSize,
  validateEdit,
} from '../../lib/admin/roomEdit.js';
import { EXTRA_OVERRIDE_LIMITS } from '../../lib/data/schema.js';
import { checkGlbBudget, inspectGlbFile, MAX_PROP_TRIS } from '../../lib/admin/glbCheck.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);

const base = {
  id: 'r',
  name: 'Phòng thử',
  size: { w: 10, d: 8, h: 3 },
  doors: [{ id: 'main', wall: 'S', offset: 0, width: 2, height: 2.6 }],
  frames: [{ id: 'a', wall: 'N', offset: -2, y: 1.6, w: 1, h: 0.8 }],
  spawn: { x: 0, z: 0, facing: 'N' },
};

describe('bảng màu & danh mục vật liệu', () => {
  it('xuất đúng FLOOR_KINDS, PROP_MATERIAL_OPTIONS và các bảng màu hợp lệ', () => {
    expect(FLOOR_KINDS.map((k) => k.kind)).toEqual(['floorTile', 'floorPolished', 'floorWood', 'floorCarpet']);
    expect(PROP_MATERIAL_OPTIONS.map((m) => m.kind)).toEqual(['wallPaint', 'wood', 'glass', 'metal']);
    for (const pal of [WALL_PALETTE, FLOOR_PALETTE, CEILING_PALETTE, PROP_PALETTE]) {
      expect(pal.length).toBeGreaterThan(0);
      expect(pal.every((p) => /^#[0-9A-F]{6}$/.test(p.hex) && p.label)).toBe(true);
    }
  });
});

describe('helper chỉnh sửa props & surfaces', () => {
  it('editFromMeta khởi tạo props/surfaces từ override; chưa sửa thì override rỗng', () => {
    const e0 = editFromMeta(base);
    expect(e0.props).toEqual([]);
    expect(e0.surfaces).toBeNull();
    expect(overrideFromEdit(base, e0)).toEqual({});

    const ov = {
      props: [{ id: 'prop1', kind: 'pedestal', x: 1, z: -1, rot: 45 }],
      surfaces: { floorKind: 'floorWood', ceilingColor: '#FFFFFF' },
    };
    const e1 = editFromMeta(base, ov);
    expect(e1.props).toEqual(ov.props);
    expect(e1.surfaces).toEqual(ov.surfaces);
    expect(overrideFromEdit(base, e1)).toEqual(ov);
  });

  it('addProp, moveProp, rotateProp, updateProp, removeProp hoạt động đúng và bám lưới', () => {
    let e = editFromMeta(base);
    const r1 = addProp(base, e, 'pedestal', { x: 1.23, z: -0.98 });
    expect(r1.id).toBe('prop1');
    e = r1.edit;
    expect(e.props[0]).toEqual({ id: 'prop1', kind: 'pedestal', x: 1.25, z: -1, rot: 0 });

    // kẹp trong lòng phòng
    e = moveProp(base, e, 'prop1', { x: 99, z: -99 });
    expect(e.props[0]).toMatchObject({ x: 4.8, z: -3.8 });

    // free: không bám lưới
    e = moveProp(base, e, 'prop1', { x: 1.234, z: 0.567 }, { free: true });
    expect(e.props[0]).toMatchObject({ x: 1.234, z: 0.567 });

    // xoay 45° và quấn 360°
    e = rotateProp(e, 'prop1', 45);
    expect(e.props[0].rot).toBe(45);
    e = rotateProp(e, 'prop1', 315);
    expect(e.props[0].rot).toBe(0);

    // cập nhật và xoá thuộc tính tuỳ chọn
    e = updateProp(e, 'prop1', { label: 'Bục vệ tinh', scale: 1.5, color: '#1E376C', modelUrl: '/uploads/assets/abcdef012345.glb' });
    expect(editMeta(base, e).props[0]).toMatchObject({
      label: 'Bục vệ tinh',
      scale: 1.5,
      color: '#1E376C',
      modelUrl: '/uploads/assets/abcdef012345.glb',
    });
    e = updateProp(e, 'prop1', { label: '', color: null, modelUrl: null, scale: null });
    expect(e.props[0]).not.toHaveProperty('label');
    expect(e.props[0]).not.toHaveProperty('color');
    expect(e.props[0]).not.toHaveProperty('modelUrl');
    expect(e.props[0]).not.toHaveProperty('scale');

    // loại lạ hoặc vượt giới hạn EXTRA_OVERRIDE_LIMITS.props (60)
    expect(addProp(base, e, 'invalid-kind').error).toBeTruthy();
    let full = editFromMeta(base);
    for (let i = 0; i < EXTRA_OVERRIDE_LIMITS.props; i++) full = addProp(base, full, 'bench', { x: 0, z: 0 }).edit;
    expect(addProp(base, full, 'bench', { x: 0, z: 0 }).error).toContain(String(EXTRA_OVERRIDE_LIMITS.props));

    // xoá đạo cụ
    e = removeProp(e, 'prop1');
    expect(e.props).toEqual([]);
    expect(overrideFromEdit(base, e)).toEqual({});
  });

  it('hỗ trợ 5 khối hình học 3D mới (block-box, block-wall, block-cylinder, block-sphere, block-arch) và dùng effectiveSize khi mở rộng phòng', () => {
    let e = setRoomSize(base, editFromMeta(base), { w: 24, d: 20 });
    for (const kind of ['block-box', 'block-wall', 'block-cylinder', 'block-sphere', 'block-arch']) {
      const r = addProp(base, e, kind, { x: 11.5, z: -9.5 });
      expect(r.error).toBeUndefined();
      e = r.edit;
    }
    expect(e.props).toHaveLength(5);
    expect(e.props[0]).toMatchObject({ kind: 'block-box', x: 11.5, z: -9.5 });

    // Kéo khối tới sát biên mới (w=24 -> max x = 12 - 0.2 = 11.8)
    e = moveProp(base, e, e.props[0].id, { x: 11.75, z: 9.6 });
    expect(e.props[0]).toMatchObject({ x: 11.75, z: 9.6 });

    // Cập nhật w, d, h, y, material, collidable
    e = updateProp(e, e.props[0].id, { w: 3.2, d: 1.8, h: 0.4, y: 0.2, material: 'wood', collidable: false });
    const ov = overrideFromEdit(base, e);
    expect(ov.size).toEqual({ w: 24, d: 20 });
    expect(ov.props[0]).toMatchObject({
      kind: 'block-box',
      w: 3.2,
      d: 1.8,
      h: 0.4,
      y: 0.2,
      material: 'wood',
      collidable: false,
    });
  });

  it('setSurfaces gộp và xoá khoá sạch sẽ', () => {
    let e = editFromMeta(base);
    e = setSurfaces(e, { floorKind: 'floorCarpet' });
    expect(e.surfaces).toEqual({ floorKind: 'floorCarpet' });
    e = setSurfaces(e, { floorColor: '#D9A35E', ceilingColor: '#F1F5F9' });
    expect(editMeta(base, e).surfaces).toEqual({
      floorKind: 'floorCarpet',
      floorColor: '#D9A35E',
      ceilingColor: '#F1F5F9',
    });
    e = setSurfaces(e, { floorKind: null, floorColor: null, ceilingColor: null });
    expect(e.surfaces).toBeNull();
    expect(overrideFromEdit(base, e)).toEqual({});
    e = setSurfaces(setSurfaces(e, { floorKind: 'floorWood' }), null);
    expect(e.surfaces).toBeNull();
  });
});

describe('validateEdit với props & surfaces', () => {
  it('đặt đạo cụ chắn ngay cửa làm checkWalkability báo lỗi; đặt chỗ thoáng không lỗi', () => {
    const ok = addProp(base, editFromMeta(base), 'pedestal', { x: 2, z: 0 }).edit;
    expect(validateEdit({ base, edit: ok }).errors).toEqual([]);

    // cửa main ở tường S (z = +4, offset = 0, width = 2): đặt vách ngăn dài 2m ngay trước cửa (x=0, z=3.7)
    const blocked = addProp(base, editFromMeta(base), 'divider', { x: 0, z: 3.7 }).edit;
    const res = validateEdit({ base, edit: blocked });
    expect(res.errors.some((m) => m.includes('Cửa main') || m.includes('Không đi tới được'))).toBe(true);
  });

  it('validateEdit cho phép khối treo cao y >= 1.8, khối tắt va chạm collidable: false, và cổng vòm block-arch đi xuyên qua trước cửa', () => {
    // 1. Khối treo trên cao y = 2.0 ngay trước cửa main
    let high = addProp(base, editFromMeta(base), 'block-box', { x: 0, z: 3.6 }).edit;
    high = updateProp(high, high.props[0].id, { w: 2.2, d: 0.8, h: 0.5, y: 2.0 });
    expect(validateEdit({ base, edit: high }).errors).toEqual([]);

    // 2. Khối tắt va chạm collidable = false ngay trước cửa main
    let ghost = addProp(base, editFromMeta(base), 'block-wall', { x: 0, z: 3.6 }).edit;
    ghost = updateProp(ghost, ghost.props[0].id, { w: 2.4, d: 0.3, h: 1.8, collidable: false });
    expect(validateEdit({ base, edit: ghost }).errors).toEqual([]);

    // 3. Cổng vòm block-arch rộng 2.4 m đặt ngay trước cửa main (khách đi lọt giữa 2 chân cột)
    let arch = addProp(base, editFromMeta(base), 'block-arch', { x: 0, z: 3.5 }).edit;
    arch = updateProp(arch, arch.props[0].id, { w: 2.4, d: 0.35, h: 2.8 });
    expect(validateEdit({ base, edit: arch }).errors).toEqual([]);
  });

  it('surfaces áp lên phòng thật (studio) không sinh lỗi', async () => {
    const piece = await loadPiece(url('public', 'rooms', 'studio.js'), { expectedId: 'studio' });
    const { colliders } = instantiatePiece(THREE, createRoomCtx(THREE), piece, { id: 'studio' });
    let e = setSurfaces(editFromMeta(piece.meta), { floorKind: 'floorWood', floorColor: '#D9A35E', ceilingColor: '#FFFFFF' });
    e = addProp(piece.meta, e, 'pedestal', { x: 0, z: 0 }).edit;
    const v = validateEdit({ base: piece.meta, edit: e, colliders });
    expect(v.errors).toEqual([]);
  });
});

describe('checkGlbBudget & inspectGlbFile', () => {
  it('chặn mô hình > 15.000 tam giác hoặc làm tổng phòng > 40.000 tam giác', () => {
    expect(checkGlbBudget(15000, { baseTris: 10000 }).ok).toBe(true);
    const tooBig = checkGlbBudget(MAX_PROP_TRIS + 1, { baseTris: 1000 });
    expect(tooBig.ok).toBe(false);
    expect(tooBig.error).toContain('15001');

    const overRoom = checkGlbBudget(12000, { baseTris: 29000, otherPropsTris: 500 });
    expect(overRoom.ok).toBe(false);
    expect(overRoom.error).toContain('12000');
    expect(overRoom.error).toContain('40000');
  });

  it('inspectGlbFile parse bằng GLTFLoader, đếm tam giác và dispose geometry/material', async () => {
    const makeFakeFile = (size = 1024) => ({
      size,
      arrayBuffer: async () => new ArrayBuffer(16),
    });

    const makeMockLoader = (trisTarget) => {
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(trisTarget * 3 * 3), 3));
      const mat = new THREE.MeshBasicMaterial();
      const geoSpy = vi.spyOn(geo, 'dispose');
      const matSpy = vi.spyOn(mat, 'dispose');
      const scene = new THREE.Group();
      scene.add(new THREE.Mesh(geo, mat));

      class MockGLTFLoader {
        setMeshoptDecoder() {}
        parse(_buf, _path, onLoad) {
          onLoad({ scene });
        }
      }
      return { MockGLTFLoader, geoSpy, matSpy, scene };
    };

    const okMock = makeMockLoader(2400);
    const okRes = await inspectGlbFile(makeFakeFile(), { baseTris: 5000 }, { GLTFLoader: okMock.MockGLTFLoader, MeshoptDecoder: null });
    expect(okRes).toEqual({ ok: true, tris: 2400, estimatedTotal: 7400 });
    expect(okMock.geoSpy).toHaveBeenCalled();
    expect(okMock.matSpy).toHaveBeenCalled();
    expect(okMock.scene.userData.disposed).toBe(true);

    const badMock = makeMockLoader(16000);
    const badRes = await inspectGlbFile(makeFakeFile(), { baseTris: 1000 }, { GLTFLoader: badMock.MockGLTFLoader, MeshoptDecoder: null });
    expect(badRes.ok).toBe(false);
    expect(badRes.error).toContain('16000');
    expect(badMock.geoSpy).toHaveBeenCalled();
    expect(badMock.matSpy).toHaveBeenCalled();
  });
});
