import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { PROP_CATALOG, propDimensions, propFootprint, propColliders, buildProps, loadPropModel } from '../../lib/rooms/props.js';
import { loadPiece, applyOverride, instantiatePiece } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { countTriangles, validateBuild, checkWalkability } from '../../lib/rooms/contract.js';
import { disposeTree } from '../../lib/rooms/dispose.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
const STUDIO = url('public', 'rooms', 'studio.js');

function findFloorAndCeiling(group, h) {
  let floor = null;
  let ceiling = null;
  group.traverse((o) => {
    if (!o.isMesh || o.geometry?.type !== 'PlaneGeometry') return;
    if (Math.abs(o.rotation.x + Math.PI / 2) < 0.05 && Math.abs(o.position.y) < 0.05) floor = o;
    if (Math.abs(o.rotation.x - Math.PI / 2) < 0.05 && Math.abs(o.position.y - h) < 0.05) ceiling = o;
  });
  return { floor, ceiling };
}

describe('PROP_CATALOG & buildProps', () => {
  const EXPECTED_KINDS = [
    'pedestal',
    'glass-case',
    'info-desk',
    'bench',
    'planter',
    'divider',
    'glb-model',
    'block-box',
    'block-wall',
    'block-cylinder',
    'block-sphere',
    'block-arch',
  ];

  it('chứa đúng 12 loại đạo cụ chuẩn hoá và mỗi khối < 500 tam giác', () => {
    expect(Object.keys(PROP_CATALOG)).toEqual(EXPECTED_KINDS);
    const ctx = createRoomCtx(THREE);

    for (const kind of EXPECTED_KINDS) {
      const def = PROP_CATALOG[kind];
      const prop = {
        id: `test-${kind}`,
        kind,
        x: 1.5,
        z: -2.0,
        rot: 45,
        ...(def.supportsModel ? { modelUrl: '/models/sample.glb' } : {}),
      };
      const { group, colliders } = buildProps(THREE, ctx, [prop]);
      const obj = group.getObjectByName(`prop:test-${kind}`);
      expect(obj).toBeTruthy();
      expect(obj.position.x).toBeCloseTo(1.5, 6);
      expect(obj.position.z).toBeCloseTo(-2.0, 6);
      expect(obj.rotation.y).toBeCloseTo((-45 * Math.PI) / 180, 6);

      const tris = countTriangles(obj);
      expect(tris).toBeGreaterThan(0);
      expect(tris).toBeLessThan(500);

      expect(colliders).toEqual(propColliders(prop));
      if (kind === 'block-arch') {
        expect(colliders).toHaveLength(2);
      } else {
        expect(colliders).toEqual([{ x: 1.5, z: -2.0, w: def.w, d: def.d, rot: 45 }]);
      }
    }
  });

  it('hỗ trợ tuỳ chỉnh w, d, h, y, material và không mutate material dùng chung', () => {
    const ctx = createRoomCtx(THREE);
    const sharedGlass = ctx.mat('glass');
    const sharedWood = ctx.mat('wood');
    const sharedMetal = ctx.mat('metal');
    const sharedPaint = ctx.mat('wallPaint');

    const props = [
      { id: 'bx', kind: 'block-box', x: 1, z: 2, w: 3.0, d: 1.5, h: 0.8, y: 0.5, material: 'glass', color: '#53C8E9' },
      { id: 'wl', kind: 'block-wall', x: -1, z: 0, w: 4.0, d: 0.3, h: 2.2, material: 'wood', color: '#D9A35E' },
      { id: 'cy', kind: 'block-cylinder', x: 2, z: -1, w: 1.2, d: 0.8, h: 1.6, material: 'metal', color: '#1E376C' },
      { id: 'sp', kind: 'block-sphere', x: -2, z: -2, w: 1.4, d: 1.4, h: 1.4, material: 'wallPaint', color: '#F7F3EC' },
    ];
    const dims = propDimensions(props[0]);
    expect(dims).toMatchObject({ w: 3.0, d: 1.5, h: 0.8, y: 0.5, material: 'glass', collidable: true });

    const { group } = buildProps(THREE, ctx, props);
    const bx = group.getObjectByName('prop:bx');
    expect(bx.position.y).toBeCloseTo(0.5, 6);
    bx.updateMatrixWorld(true);
    const boxSize = new THREE.Box3().setFromObject(bx).getSize(new THREE.Vector3());
    expect(boxSize.x).toBeCloseTo(3.0, 2);
    expect(boxSize.y).toBeCloseTo(0.8, 2);
    expect(boxSize.z).toBeCloseTo(1.5, 2);

    const glassMesh = bx.children.find((c) => c.isMesh);
    expect(glassMesh.material).not.toBe(sharedGlass);
    expect(glassMesh.material.transparent).toBe(true);
    expect(sharedGlass.opacity).toBeCloseTo(0.28, 6);
    expect(sharedGlass.color.getHexString()).toBe('cfe8f5');
    expect(sharedWood.color.getHexString()).toBe('d9a35e');
    expect(sharedMetal.color.getHexString()).toBe('c9ced6');
    expect(sharedPaint.color.getHexString()).toBe('f7f3ec');
  });

  it('y >= 1.8 hoặc collidable: false trả về 0 colliders', () => {
    const ctx = createRoomCtx(THREE);
    const highProp = { id: 'hi', kind: 'block-box', x: 0, z: 0, y: 1.8 };
    const nonColProp = { id: 'nc', kind: 'block-wall', x: 1, z: 1, y: 0, collidable: false };
    expect(propColliders(highProp)).toEqual([]);
    expect(propColliders(nonColProp)).toEqual([]);
    expect(buildProps(THREE, ctx, [highProp, nonColProp]).colliders).toEqual([]);
  });

  it('block-arch sinh 2 pillar colliders (rot 0 & rot 90) để người đi xuyên qua tâm cổng', async () => {
    const ctx = createRoomCtx(THREE);
    const arch0 = { id: 'a0', kind: 'block-arch', x: 0, z: 0, w: 2.4, d: 0.35, h: 2.8, rot: 0 };
    const cols0 = propColliders(arch0);
    expect(cols0).toHaveLength(2);
    expect(cols0[0].x).toBeLessThan(-0.8);
    expect(cols0[1].x).toBeGreaterThan(0.8);
    expect(cols0[0].z).toBeCloseTo(0, 6);

    const arch90 = { ...arch0, id: 'a90', rot: 90 };
    const cols90 = propColliders(arch90);
    expect(cols90).toHaveLength(2);
    expect(Math.abs(cols90[0].z)).toBeGreaterThan(0.8);
    expect(Math.abs(cols90[1].z)).toBeGreaterThan(0.8);

    // Đặt block-arch chắn ngang giữa 2 vách ngăn ở tâm phòng studio: khách vẫn đi qua cổng arch ở giữa (x = 0, z = 0)
    const studio = await loadPiece(STUDIO, { expectedId: 'studio' });
    const eff = applyOverride(studio, {
      props: [
        { id: 'wL', kind: 'block-wall', x: -3.9, z: 0, w: 5.4, d: 0.35, h: 2.2 },
        { id: 'arch', kind: 'block-arch', x: 0, z: 0, w: 2.4, d: 0.35, h: 2.8, rot: 0 },
        { id: 'wR', kind: 'block-wall', x: 3.9, z: 0, w: 5.4, d: 0.35, h: 2.2 },
      ],
    });
    const inst = instantiatePiece(THREE, ctx, eff, { id: 'studio' });
    expect(inst.errors).toEqual([]);
    expect(checkWalkability(inst.meta, inst.colliders).errors).toEqual([]);
  });

  it('đặt holder đúng cao độ cho pedestal, glass-case và glb-model', () => {
    const ctx = createRoomCtx(THREE);
    const { group } = buildProps(THREE, ctx, [
      { id: 'p1', kind: 'pedestal', x: 0, z: 0, modelUrl: '/models/a.glb' },
      { id: 'g1', kind: 'glass-case', x: 2, z: 0, modelUrl: '/models/b.glb' },
      { id: 'm1', kind: 'glb-model', x: 4, z: 0, modelUrl: '/models/c.glb' },
    ]);
    expect(group.getObjectByName('prop:p1').getObjectByName('prop-holder').position.y).toBeCloseTo(1.05, 6);
    expect(group.getObjectByName('prop:g1').getObjectByName('prop-holder').position.y).toBeCloseTo(0.85, 6);
    expect(group.getObjectByName('prop:m1').getObjectByName('prop-holder').position.y).toBeCloseTo(0.04, 6);
  });

  it('propFootprint co giãn w, d cho glb-model trong ngưỡng [0.6, 3.5]', () => {
    expect(propFootprint({ kind: 'glb-model' })).toEqual({ w: 1.0, d: 1.0, rot: 0 });
    expect(propFootprint({ kind: 'glb-model', scale: 1.6, rot: 90 })).toEqual({ w: 1.0, d: 1.0, rot: 90 });
    expect(propFootprint({ kind: 'glb-model', scale: 0.4 })).toEqual({ w: 0.6, d: 0.6, rot: 0 });
    expect(propFootprint({ kind: 'glb-model', scale: 3.2 })).toEqual({ w: 2.0, d: 2.0, rot: 0 });
    expect(propFootprint({ kind: 'glb-model', scale: 10 })).toEqual({ w: 3.5, d: 3.5, rot: 0 });
  });

  it('glass-case không mutate material dùng chung của ctx.mat', () => {
    const ctx = createRoomCtx(THREE);
    const sharedWall = ctx.mat('wallPaint', { color: '#F7F3EC' });
    const sharedGlass = ctx.mat('glass');
    const { group } = buildProps(THREE, ctx, [{ id: 'g1', kind: 'glass-case', x: 0, z: 0 }]);
    let foundGlass = null;
    group.traverse((o) => {
      if (o.isMesh && o.material?.transparent) foundGlass = o.material;
    });
    expect(foundGlass).toBeTruthy();
    expect(foundGlass).not.toBe(sharedGlass);
    expect(foundGlass.opacity).toBeCloseTo(0.28, 6);
    expect(sharedWall.transparent).toBe(false);
  });

  it('loadPropModel: chuẩn hoá kích thước + đáy ở y=0 khi còn sống, và dispose ngay nếu cha đã disposed', async () => {
    const rootGroup = new THREE.Group();
    const holder = new THREE.Group();
    rootGroup.add(holder);

    const makeLoadedScene = () => {
      const s = new THREE.Group();
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(2, 4, 2),
        new THREE.MeshStandardMaterial({ color: 0xffffff }),
      );
      mesh.position.set(3, 5, -2); // lệch tâm & lệch đáy
      s.add(mesh);
      return s;
    };

    class FakeLoader {
      setMeshoptDecoder() {}
      async loadAsync() {
        return { scene: makeLoadedScene() };
      }
    }

    const loaded = await loadPropModel(THREE, holder, rootGroup, '/models/ok.glb', 0.8, {
      GLTFLoader: FakeLoader,
      MeshoptDecoder: {},
    });
    expect(loaded).toBeTruthy();
    expect(holder.children).toContain(loaded);
    holder.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(loaded);
    const size = box.getSize(new THREE.Vector3());
    expect(Math.max(size.x, size.y, size.z)).toBeCloseTo(0.8, 3);
    expect(box.min.y).toBeCloseTo(0, 3);

    // Nếu parent đã bị dispose trong lúc tải
    const deadRoot = new THREE.Group();
    const deadHolder = new THREE.Group();
    deadRoot.add(deadHolder);
    let disposedGeo = 0;
    class SlowLoader {
      setMeshoptDecoder() {}
      async loadAsync() {
        disposeTree(deadRoot);
        const scene = makeLoadedScene();
        scene.traverse((o) => {
          o.geometry?.addEventListener('dispose', () => { disposedGeo++; });
        });
        return { scene };
      }
    }
    const resDead = await loadPropModel(THREE, deadHolder, deadRoot, '/models/late.glb', 1.0, {
      GLTFLoader: SlowLoader,
      MeshoptDecoder: {},
    });
    expect(resDead).toBeNull();
    expect(deadHolder.children).toHaveLength(0);
    expect(disposedGeo).toBe(1);
  });
});

describe('applyOverride + instantiatePiece trên phòng studio.js', () => {
  it('thay surfaces sàn/trần đúng yêu cầu mà không làm thay đổi phòng dựng không có override', async () => {
    const studio = await loadPiece(STUDIO, { expectedId: 'studio' });
    const ctxPlain = createRoomCtx(THREE);
    const plain = instantiatePiece(THREE, ctxPlain, studio, { id: 'studio' });
    const plainFC = findFloorAndCeiling(plain.group, studio.meta.size.h);

    const eff = applyOverride(studio, {
      surfaces: { floorKind: 'floorWood', floorColor: '#D9A35E', ceilingColor: '#F7F3EC' },
    });
    expect(eff.overrideErrors).toBeUndefined();
    const inst = instantiatePiece(THREE, createRoomCtx(THREE), eff, { id: 'studio' });
    expect(inst.errors).toEqual([]);
    expect(inst.isPlaceholder).toBe(false);

    const overFC = findFloorAndCeiling(inst.group, studio.meta.size.h);
    expect(overFC.floor.material.userData.surface).toBe('floorWood');
    expect(overFC.floor.material.color.getHexString()).toBe('d9a35e');
    expect(overFC.floor.geometry.userData.worldUV).toBe(true);
    expect(overFC.ceiling.material.userData.surface).toBe('ceiling');
    expect(overFC.ceiling.material.color.getHexString()).toBe('f7f3ec');

    // Phòng dựng gốc không bị ảnh hưởng
    const plainAgain = instantiatePiece(THREE, createRoomCtx(THREE), await loadPiece(STUDIO, { expectedId: 'studio' }), {
      id: 'studio',
    });
    const againFC = findFloorAndCeiling(plainAgain.group, studio.meta.size.h);
    expect(againFC.floor.material.userData.surface).toBe(plainFC.floor.material.userData.surface);
    expect(againFC.floor.material.color.getHexString()).toBe(plainFC.floor.material.color.getHexString());
    expect(againFC.ceiling.material.color.getHexString()).toBe(plainFC.ceiling.material.color.getHexString());
  });

  it('thêm props đặt gọn pass validateBuild & checkWalkability, đặt chắn cửa hoặc spawn thì bị bắt lỗi', async () => {
    const studio = await loadPiece(STUDIO, { expectedId: 'studio' });

    // Đặt gọn ở góc trống (góc Đông Bắc phòng)
    const cleanProps = [
      { id: 'p1', kind: 'pedestal', x: 5.2, z: -5.8, rot: 0, color: '#F7F3EC' },
      { id: 'b1', kind: 'bench', x: 4.5, z: 3.5, rot: 90 },
      { id: 'pl1', kind: 'planter', x: -5.5, z: -5.8 },
    ];
    const effOk = applyOverride(studio, { props: cleanProps });
    const instOk = instantiatePiece(THREE, createRoomCtx(THREE), effOk, { id: 'studio' });
    expect(instOk.isPlaceholder).toBe(false);
    expect(instOk.errors).toEqual([]);
    expect(validateBuild(instOk.meta, instOk, THREE).errors).toEqual([]);
    expect(checkWalkability(instOk.meta, instOk.colliders).errors).toEqual([]);
    expect(instOk.group.getObjectByName('prop:p1')).toBeTruthy();

    // Đặt divider chắn ngay cửa main (wall S, offset 4.4 => x = -4.4, z = 7.6)
    const blockDoorEff = applyOverride(studio, {
      props: [{ id: 'd_block', kind: 'divider', x: -4.4, z: 7.1, rot: 0 }],
    });
    const instDoorBlocked = instantiatePiece(THREE, createRoomCtx(THREE), blockDoorEff, { id: 'studio' });
    expect(validateBuild(instDoorBlocked.meta, instDoorBlocked, THREE).errors).toEqual([]);
    expect(checkWalkability(instDoorBlocked.meta, instDoorBlocked.colliders).errors).toContain(
      'Cửa main bị chắn ngay lối vào',
    );

    // Đặt khối lớn đè lên spawn (x = 0.2, z = 1.8)
    const blockSpawnEff = applyOverride(studio, {
      props: [{ id: 's_block', kind: 'glb-model', x: 0.2, z: 1.8, scale: 4.5 }],
    });
    const instSpawnBlocked = instantiatePiece(THREE, createRoomCtx(THREE), blockSpawnEff, { id: 'studio' });
    expect(
      checkWalkability(instSpawnBlocked.meta, instSpawnBlocked.colliders).errors.some((e) => e.includes('spawn')),
    ).toBe(true);

    // Kiểm tra fallback của instantiatePiece khi surfaces có floorKind không hợp lệ
    const badSurfaceEff = applyOverride(studio, { surfaces: { floorKind: 'nonExistentKind' } });
    const instFallback = instantiatePiece(THREE, createRoomCtx(THREE), badSurfaceEff, { id: 'studio' });
    expect(instFallback.isPlaceholder).toBe(true);
    expect(instFallback.errors.length).toBeGreaterThan(0);
  });

  it('disposeTree(inst.group) đặt userData.disposed = true cho gốc và toàn bộ node con không lỗi', async () => {
    const studio = await loadPiece(STUDIO, { expectedId: 'studio' });
    const eff = applyOverride(studio, {
      surfaces: { floorKind: 'floorTile', ceilingColor: '#FFFFFF' },
      props: [{ id: 'p1', kind: 'pedestal', x: 5.2, z: -5.8, modelUrl: '/models/a.glb' }],
    });
    const inst = instantiatePiece(THREE, createRoomCtx(THREE), eff, { id: 'studio' });
    const holder = inst.group.getObjectByName('prop:p1').getObjectByName('prop-holder');
    expect(inst.group.userData.disposed).toBeUndefined();
    expect(holder.userData.disposed).toBeUndefined();

    disposeTree(inst.group);

    expect(inst.group.userData.disposed).toBe(true);
    expect(holder.userData.disposed).toBe(true);
    let allMarked = true;
    inst.group.traverse((o) => {
      if (o.userData && o.userData.disposed !== true) allMarked = false;
    });
    expect(allMarked).toBe(true);
  });
});
