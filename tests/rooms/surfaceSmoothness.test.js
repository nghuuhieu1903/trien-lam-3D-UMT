import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { setSurfaceQuality } from '../../lib/rooms/surfaces.js';
import { applyWorldUVs } from '../../lib/rooms/worldUV.js';
import { buildProps } from '../../lib/rooms/props.js';
import { countTriangles } from '../../lib/rooms/contract.js';
import { loadPiece, applyOverride, instantiatePiece } from '../../lib/rooms/loader.js';
import { buildElevatorCabin } from '../../lib/world/elevator.js';
import * as kit from '../../public/rooms/_lib/umt-kit.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);

function findFloorMesh(group) {
  let floor = null;
  group.traverse((o) => {
    if (!o.isMesh || o.geometry?.type !== 'PlaneGeometry') return;
    if (Math.abs(o.rotation.x + Math.PI / 2) < 0.05 && Math.abs(o.position.y) < 0.05) floor = o;
  });
  return floor;
}

describe('3D Surface Smoothness & PBR Polish', () => {
  it('PBR bề mặt kiến trúc đạt chuẩn nhẵn bóng (sàn đá/gạch/gỗ, kim loại, kính, nhựa, sơn satin) trong khi vải/thảm giữ độ nhám tiêu âm', () => {
    setSurfaceQuality(null);
    const ctx = createRoomCtx(THREE);

    const floorPolished = ctx.mat('floorPolished');
    expect(floorPolished.roughness).toBeLessThanOrEqual(0.22);
    expect(floorPolished.envMapIntensity).toBeGreaterThanOrEqual(1.2);

    const floorTile = ctx.mat('floorTile');
    expect(floorTile.roughness).toBeLessThanOrEqual(0.28);
    expect(floorTile.envMapIntensity).toBeGreaterThanOrEqual(1.1);
    expect(floorTile.normalScale.x).toBeLessThanOrEqual(0.22);

    const floorWood = ctx.mat('floorWood');
    expect(floorWood.roughness).toBeLessThanOrEqual(0.38);
    expect(floorWood.envMapIntensity).toBeGreaterThanOrEqual(0.9);
    expect(floorWood.normalScale.x).toBeLessThanOrEqual(0.24);

    const wood = ctx.mat('wood');
    expect(wood.roughness).toBeLessThanOrEqual(0.42);
    expect(wood.envMapIntensity).toBeGreaterThanOrEqual(1.0);

    const metal = ctx.mat('metal');
    expect(metal.roughness).toBeLessThanOrEqual(0.28);
    expect(metal.metalness).toBeGreaterThanOrEqual(0.85);
    expect(metal.envMapIntensity).toBeGreaterThanOrEqual(1.6);

    const plastic = ctx.mat('plastic');
    expect(plastic.roughness).toBeLessThanOrEqual(0.22);
    expect(plastic.envMapIntensity).toBeGreaterThanOrEqual(1.1);

    const glass = ctx.mat('glass');
    expect(glass.roughness).toBeLessThanOrEqual(0.05);
    expect(glass.envMapIntensity).toBeGreaterThanOrEqual(1.6);

    const paint = ctx.mat('paint');
    expect(paint.roughness).toBeGreaterThan(0.5);
    expect(paint.roughness).toBeLessThanOrEqual(0.58);

    const wallPaint = ctx.mat('wallPaint');
    expect(wallPaint.roughness).toBeLessThanOrEqual(0.65);

    expect(ctx.mat('floorCarpet').roughness).toBeGreaterThanOrEqual(0.92);
    expect(ctx.mat('fabric').roughness).toBeGreaterThanOrEqual(0.92);
  });

  it('applyWorldUVs ánh xạ UV liên tục theo chu vi mét cho khối trụ và khối cầu, không bị rách đường chéo 45 độ như boxProjectUV', () => {
    const ctx = createRoomCtx(THREE);
    const group = new THREE.Group();

    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 36), ctx.mat('wood'));
    cyl.scale.set(1.6, 2.4, 1.6);
    const sph = new THREE.Mesh(new THREE.SphereGeometry(0.5, 22, 12), ctx.mat('metal'));
    sph.scale.set(1.4, 1.4, 1.4);
    group.add(cyl, sph);

    applyWorldUVs(group);

    // Kiểm tra khối trụ (CylinderGeometry)
    const cylNor = cyl.geometry.attributes.normal;
    const cylUV = cyl.geometry.attributes.uv;
    let minU = Infinity;
    let maxU = -Infinity;
    let minV = Infinity;
    let maxV = -Infinity;
    for (let i = 0; i < cylNor.count; i++) {
      if (Math.abs(cylNor.getY(i)) < 0.5) {
        const u = cylUV.getX(i);
        const v = cylUV.getY(i);
        minU = Math.min(minU, u);
        maxU = Math.max(maxU, u);
        minV = Math.min(minV, v);
        maxV = Math.max(maxV, v);
      }
    }
    expect(Math.abs((maxU - minU) - Math.PI * 1.6)).toBeLessThanOrEqual(0.25);
    expect(Math.abs((maxV - minV) - 2.4)).toBeLessThanOrEqual(0.05);

    const cylIdx = cyl.geometry.index;
    const cylTris = cylIdx ? cylIdx.count / 3 : cylNor.count / 3;
    for (let t = 0; t < cylTris; t++) {
      const i0 = cylIdx ? cylIdx.getX(t * 3) : t * 3;
      const i1 = cylIdx ? cylIdx.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = cylIdx ? cylIdx.getX(t * 3 + 2) : t * 3 + 2;
      if (
        Math.abs(cylNor.getY(i0)) < 0.5 &&
        Math.abs(cylNor.getY(i1)) < 0.5 &&
        Math.abs(cylNor.getY(i2)) < 0.5
      ) {
        const u0 = cylUV.getX(i0);
        const u1 = cylUV.getX(i1);
        const u2 = cylUV.getX(i2);
        expect(Math.max(u0, u1, u2) - Math.min(u0, u1, u2)).toBeLessThan(0.5);
      }
    }

    // Kiểm tra khối cầu (SphereGeometry) ở dải thân tránh cực
    const sphNor = sph.geometry.attributes.normal;
    const sphUV = sph.geometry.attributes.uv;
    const sphIdx = sph.geometry.index;
    const sphTris = sphIdx ? sphIdx.count / 3 : sphNor.count / 3;
    for (let t = 0; t < sphTris; t++) {
      const i0 = sphIdx ? sphIdx.getX(t * 3) : t * 3;
      const i1 = sphIdx ? sphIdx.getX(t * 3 + 1) : t * 3 + 1;
      const i2 = sphIdx ? sphIdx.getX(t * 3 + 2) : t * 3 + 2;
      if (
        Math.abs(sphNor.getY(i0)) < 0.85 &&
        Math.abs(sphNor.getY(i1)) < 0.85 &&
        Math.abs(sphNor.getY(i2)) < 0.85
      ) {
        const u0 = sphUV.getX(i0);
        const u1 = sphUV.getX(i1);
        const u2 = sphUV.getX(i2);
        expect(Math.max(u0, u1, u2) - Math.min(u0, u1, u2)).toBeLessThan(0.6);
      }
    }
  });

  it('addOutline tắt depthWrite chống nhấp nháy cạnh và giảm OUTLINE_FADE <= 0.26 để giữ bề mặt nhẵn mịn (giữ ngưỡng góc 50 độ)', () => {
    const ctx = createRoomCtx(THREE);
    expect(kit.OUTLINE_FADE).toBeLessThanOrEqual(0.26);
    expect(kit.OUTLINE_FADE).toBeGreaterThan(0.1);

    const b = kit.box(THREE, ctx, 1, 1, 1, 0xffffff);
    const line = b.children.find((c) => c.userData.outline);
    expect(line).toBeInstanceOf(THREE.LineSegments);
    expect(line.material.depthWrite).toBe(false);
    expect(line.material.transparent).toBe(true);
    expect(line.material.opacity).toBeLessThanOrEqual(0.12);
  });

  it('khối cong trong props và kit.parts đủ phân đoạn mịn (< 500 tam giác/prop) và mergeColored luôn đảm bảo pháp tuyến đơn vị', () => {
    const ctx = createRoomCtx(THREE);
    const { group } = buildProps(THREE, ctx, [
      { id: 'sp', kind: 'block-sphere', x: 0, z: 0 },
      { id: 'cy', kind: 'block-cylinder', x: 2, z: 0 },
      { id: 'pl', kind: 'planter', x: 4, z: 0 },
      { id: 'gm', kind: 'glb-model', x: 6, z: 0, modelUrl: '/models/sample.glb' },
    ]);

    const sphTris = countTriangles(group.getObjectByName('prop:sp'));
    expect(sphTris).toBeGreaterThanOrEqual(400);
    expect(sphTris).toBeLessThan(500);

    const cylTris = countTriangles(group.getObjectByName('prop:cy'));
    expect(cylTris).toBeGreaterThanOrEqual(140);
    expect(cylTris).toBeLessThan(250);

    const pot = group.getObjectByName('prop:pl').children[0];
    expect(pot.geometry.parameters.radialSegments).toBeGreaterThanOrEqual(24);

    const glbBase = group.getObjectByName('prop:gm').children.find((c) => c.isMesh);
    expect(glbBase.geometry.parameters.radialSegments).toBeGreaterThanOrEqual(32);

    const cylGeo = kit.parts(THREE).cyl(0.3, 0.3, 1, 12, 0xffffff).geometry();
    expect(cylGeo.index.count / 3).toBeGreaterThanOrEqual(4 * 28);

    const strawGeo = kit.parts(THREE).cyl(0.005, 0.005, 0.2, 4, 0xffffff).geometry();
    expect(strawGeo.index.count / 3).toBe(4 * 4);

    const sphGeo = kit.parts(THREE).sphere(0.2, 12, 8, 0xffffff).geometry();
    expect(sphGeo.index.count / 3).toBeGreaterThanOrEqual(24 * (2 * 16 - 2));

    const rawGeo = new THREE.BufferGeometry();
    rawGeo.setAttribute(
      'position',
      new THREE.BufferAttribute(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]), 3),
    );
    const mergedRaw = kit.parts(THREE).add(rawGeo, 0xffffff).geometry();
    const nor = mergedRaw.attributes.normal;
    for (let i = 0; i < 3; i++) {
      expect(Math.hypot(nor.getX(i), nor.getY(i), nor.getZ(i))).toBeCloseTo(1, 5);
    }
  });

  it('mọi CanvasTexture phòng/tầng/thang máy bật lọc nét nghiêng anisotropy >= 8, gạch sảnh >= 256px và sàn gạch atrium/library tự lặp theo kích thước phòng', async () => {
    const ctx = createRoomCtx(THREE);
    expect(kit.canvasTexture(THREE, ctx.createCanvas(64, 64)).anisotropy).toBeGreaterThanOrEqual(8);

    for (const [floorId, expectedId] of [['1', 'floor1'], ['2', 'floor2']]) {
      const shell = await loadPiece(url('public', 'floors', floorId, 'shell.js'), {
        expectedId,
        isShell: true,
      });
      expect(shell.ok).toBe(true);
      const built = shell.build(THREE, createRoomCtx(THREE));
      const shellFloor = built.group.getObjectByName('shell-floor');
      expect(shellFloor).toBeTruthy();
      expect(shellFloor.material.map.anisotropy).toBeGreaterThanOrEqual(8);
      expect(shellFloor.material.map.image.width).toBeGreaterThanOrEqual(256);
      expect(shellFloor.material.map.image.height).toBeGreaterThanOrEqual(256);
    }

    const cabin = buildElevatorCabin(THREE, ctx, { x: 0, z: 0, label: '1' });
    const panel = cabin.group.getObjectByName('floor-panel');
    expect(panel).toBeTruthy();
    expect(panel.material.map.anisotropy).toBeGreaterThanOrEqual(8);

    for (const roomId of ['atrium', 'library']) {
      const piece = await loadPiece(url('public', 'rooms', `${roomId}.js`), { expectedId: roomId });
      expect(piece.ok).toBe(true);
      const baseInst = instantiatePiece(THREE, createRoomCtx(THREE), piece, { id: roomId });
      const resizedPiece = applyOverride(piece, { size: { w: 32, d: 28 } }, { expectedId: roomId });
      const resizedInst = instantiatePiece(THREE, createRoomCtx(THREE), resizedPiece, { id: roomId });

      const baseFloor = findFloorMesh(baseInst.group);
      const resizedFloor = findFloorMesh(resizedInst.group);
      expect(baseFloor).toBeTruthy();
      expect(resizedFloor).toBeTruthy();
      expect(resizedFloor.material.map.repeat.x).toBeGreaterThan(baseFloor.material.map.repeat.x);
      expect(resizedFloor.material.map.repeat.y).toBeGreaterThan(baseFloor.material.map.repeat.y);
      expect(resizedFloor.material.map.repeat.x).toBeCloseTo(32 / 2.4, 4);
      expect(resizedFloor.material.map.repeat.y).toBeCloseTo(28 / 2.4, 4);
      expect(resizedFloor.material.normalMap.repeat.x).toBeCloseTo(32 / 2.4, 4);
      expect(resizedFloor.material.normalMap.repeat.y).toBeCloseTo(28 / 2.4, 4);
    }
  });
});
