// Kiểm định các bề mặt trưng bày displayZones mở khoá trong atrium, admissions, lobby1, auditorium,
// onehub, coffee1, libhall, library, studio.
// Đảm bảo: có meta.displayZones, khớp meta.frames, Mesh frame:<id> có userData.keepWhenEmpty = true,
// pháp tuyến +Z hướng về phía người đứng xem (standX, standZ),
// và createExhibitManager thay thế ảnh thành công khi được gán, giữ nguyên texture gốc khi chưa gán.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadPiece, instantiatePiece } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { validateMeta, validateBuild, checkWalkability } from '../../lib/rooms/contract.js';
import { createExhibitManager, isInFront } from '../../lib/world/exhibits.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);

const ROOM_EXPECTED = {
  atrium: [
    'stage-vnpr',
    'sign-tower',
    'pod-1',
    'pod-2',
    'pod-3',
    'pod-4',
    'pod-5',
    'pod-6',
    'railing-library',
    'sign-bookstore',
  ],
  admissions: ['board-journey', 'art-lotus'],
  lobby1: ['easel-hub'],
  auditorium: ['screen'],
  onehub: ['standee-bank', 'standee-umt', 'wall-brand'],
  coffee1: ['tv-menu', 'art-campus'],
  libhall: ['screen-librarian', 'railing-library', 'easel-magazine'],
  library: ['screen-opac', 'sign-kiosk'],
  studio: ['backdrop-cyc', 'sign-studio'],
};

const STANDARD_FRAME_KEYS = new Set([
  'id',
  'kind',
  'wall',
  'offset',
  'x',
  'z',
  'rot',
  'y',
  'w',
  'h',
  'standX',
  'standZ',
]);

describe('Khai báo displayZones và hợp đồng phòng 3D', () => {
  for (const [roomId, expectedZoneIds] of Object.entries(ROOM_EXPECTED)) {
    describe(`Phòng ${roomId}`, () => {
      let piece;
      let built;

      beforeAll(async () => {
        piece = await loadPiece(url('public', 'rooms', `${roomId}.js`), { expectedId: roomId });
        expect(piece.ok).toBe(true);
        expect(piece.errors).toEqual([]);
        built = piece.build(THREE, createRoomCtx(THREE));
        built.group.updateMatrixWorld(true);
      });

      it('khai báo đầy đủ meta.displayZones và không đưa trường lạ vào meta.frames', () => {
        const { meta } = piece;
        expect(meta.displayZones).toBeDefined();
        expect(typeof meta.displayZones).toBe('object');

        for (const zoneId of expectedZoneIds) {
          const zone = meta.displayZones[zoneId];
          expect(zone, `Thiếu cấu hình displayZones[${zoneId}]`).toBeDefined();
          expect(typeof zone.label).toBe('string');
          expect(zone.label.length).toBeGreaterThan(0);
          expect(Array.isArray(zone.textKeys)).toBe(true);
          for (const key of zone.textKeys) {
            expect(meta.texts?.[key], `textKey "${key}" phải có trong meta.texts`).toBeDefined();
          }
          if (zone.pointId) {
            expect(meta.points.some((p) => p.id === zone.pointId), `pointId "${zone.pointId}" phải có trong meta.points`).toBe(true);
          }

          const frame = meta.frames.find((f) => f.id === zoneId);
          expect(frame, `Khung "${zoneId}" phải có mặt trong meta.frames`).toBeDefined();

          for (const key of Object.keys(frame)) {
            expect(STANDARD_FRAME_KEYS.has(key), `meta.frames[${zoneId}].${key} không thuộc chuẩn normFrame`).toBe(true);
          }
        }
      });

      it('wallFrames giữ đúng ngưỡng 4–10 theo contract extracted', () => {
        const wallFrames = piece.meta.frames.filter((f) => (f.kind || 'wall') === 'wall');
        expect(wallFrames.length).toBeGreaterThanOrEqual(4);
        expect(wallFrames.length).toBeLessThanOrEqual(10);
      });

      it('validateMeta, validateBuild và checkWalkability đạt 0 lỗi', () => {
        expect(validateMeta(piece.meta, { expectedId: roomId }).errors).toEqual([]);
        expect(validateBuild(piece.meta, built, THREE).errors).toEqual([]);
        expect(checkWalkability(piece.meta, built.colliders).errors).toEqual([]);
      });

      it('mọi bề mặt displayZone đều dựng ra đúng 1 Mesh mang name frame:<id> với keepWhenEmpty = true', () => {
        for (const zoneId of expectedZoneIds) {
          const frameName = `frame:${zoneId}`;
          const mesh = built.group.getObjectByName(frameName);
          expect(mesh, `Thiếu mesh ${frameName}`).toBeDefined();
          expect(mesh.isMesh).toBe(true);
          expect(mesh.userData.keepWhenEmpty).toBe(true);

          let count = 0;
          built.group.traverse((o) => {
            if (o.name === frameName) count++;
          });
          expect(count, `Chỉ được có đúng 1 mesh ${frameName}`).toBe(1);

          const frame = piece.meta.frames.find((f) => f.id === zoneId);
          if (frame && frame.standX !== undefined && frame.standZ !== undefined) {
            const wp = mesh.getWorldPosition(new THREE.Vector3());
            const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(mesh.getWorldQuaternion(new THREE.Quaternion()));
            expect(
              isInFront({ x: wp.x, z: wp.z }, { x: normal.x, z: normal.z }, frame.standX, frame.standZ),
              `${frameName} phải quay mặt trước (+Z) về phía đứng xem (${frame.standX}, ${frame.standZ})`,
            ).toBe(true);
          }
        }
      });
    });
  }
});

describe('createExhibitManager tương tác với displayZones (stage-vnpr)', () => {
  it('khi chưa gán ảnh: giữ nguyên texture chữ mặc định và không chèn tấm trống', async () => {
    const piece = await loadPiece(url('public', 'rooms', 'atrium.js'), { expectedId: 'atrium' });
    const built = piece.build(THREE, createRoomCtx(THREE));
    built.group.updateMatrixWorld(true);

    const stageMesh = built.group.getObjectByName('frame:stage-vnpr');
    expect(stageMesh).toBeDefined();
    const originalMaterial = stageMesh.material;
    expect(originalMaterial.map).toBeTruthy();

    const frames = [{ key: 'atrium', frameId: 'stage-vnpr', mesh: stageMesh }];
    const mgr = createExhibitManager(THREE, { frames, exhibits: { frames: {} }, images: { items: {} } });

    expect(stageMesh.material).toBe(originalMaterial);
    mgr.dispose();
  });

  it('khi gán ảnh mới: thay thế material và dọn dẹp sạch khi dispose', async () => {
    const piece = await loadPiece(url('public', 'rooms', 'atrium.js'), { expectedId: 'atrium' });
    const built = piece.build(THREE, createRoomCtx(THREE));
    built.group.updateMatrixWorld(true);

    const stageMesh = built.group.getObjectByName('frame:stage-vnpr');
    const originalMaterial = stageMesh.material;

    const dummyTex = new THREE.Texture();
    dummyTex.image = { width: 1000, height: 500 };
    const fakeLoadTexture = () => Promise.resolve(dummyTex);

    const exhibits = {
      frames: {
        atrium: {
          'stage-vnpr': { imageId: 'img-vnpr-custom' },
        },
      },
    };
    const images = {
      items: {
        'img-vnpr-custom': { title: 'VNPR 2025 Custom Poster' },
      },
    };

    const worldPos = stageMesh.getWorldPosition(new THREE.Vector3());
    const frames = [{
      key: 'atrium',
      frameId: 'stage-vnpr',
      mesh: stageMesh,
      world: worldPos,
      w: 5.6,
      h: 2.75,
    }];

    const mgr = createExhibitManager(THREE, {
      frames,
      exhibits,
      images,
      loadTexture: fakeLoadTexture,
      now: () => 1000,
    });

    mgr.update(worldPos.x, worldPos.z);
    await new Promise((r) => setTimeout(r, 10));

    expect(stageMesh.material).not.toBe(originalMaterial);
    expect(stageMesh.material.isMeshBasicMaterial).toBe(true);

    mgr.dispose();
    expect(() => mgr.dispose()).not.toThrow();
  });
});

describe('instantiatePiece không sinh collider sàn cho displayZones gốc', () => {
  it('studio khi không có override không bị thêm collider chắn trước cửa main', async () => {
    const studio = await loadPiece(url('public', 'rooms', 'studio.js'), { expectedId: 'studio' });
    const ctx = createRoomCtx(THREE);
    const raw = studio.build(THREE, ctx);
    const inst = instantiatePiece(THREE, createRoomCtx(THREE), studio, { id: 'studio' });

    expect(inst.errors).toEqual([]);
    expect(inst.isPlaceholder).toBe(false);
    expect(inst.colliders).toHaveLength(raw.colliders.length);
    expect(checkWalkability(inst.meta, inst.colliders).errors).toEqual([]);
  });
});
