import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { loadPiece, applyOverride, instantiatePiece } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { checkWalkability, validateBuild } from '../../lib/rooms/contract.js';
import { disposeTree } from '../../lib/rooms/dispose.js';
import { findInvalidOverrides, normalizeLayout, normalizePieceOverride } from '../../lib/data/schema.js';
import * as roomEdit from '../../lib/admin/roomEdit.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
const loadRoom = (id) => loadPiece(url('public', 'rooms', `${id}.js`), { expectedId: id });

let hadSelf = false;
let prevSelf;
let hadCreateBitmap = false;
let prevCreateBitmap;

beforeAll(() => {
  hadSelf = 'self' in globalThis;
  prevSelf = globalThis.self;
  if (!hadSelf) globalThis.self = globalThis;

  hadCreateBitmap = 'createImageBitmap' in globalThis;
  prevCreateBitmap = globalThis.createImageBitmap;
  if (!hadCreateBitmap) {
    globalThis.createImageBitmap = async () => ({ width: 1, height: 1, close() {} });
  }
});

afterAll(() => {
  if (!hadSelf) delete globalThis.self;
  else globalThis.self = prevSelf;

  if (!hadCreateBitmap) delete globalThis.createImageBitmap;
  else globalThis.createImageBitmap = prevCreateBitmap;
});

function countMeshes(root) {
  let n = 0;
  root.traverse((o) => {
    if (o.isMesh) n++;
  });
  return n;
}

describe('Step 1 — Di chuyển displayZones / standee trong không gian 3D', () => {
  it('atrium: dời stage-vnpr và pod-1 kéo theo cả khối 3D (chân bục, thân gỗ, poster sau, collider) và cập nhật standX/standZ', async () => {
    const raw = await loadRoom('atrium');
    let edit = roomEdit.editFromMeta(raw.meta, null, raw.meta);

    edit = roomEdit.moveExplicit(raw.meta, edit, 'stage-vnpr', { x: 0.0, y: 1.58, z: -1.5 });
    edit = roomEdit.rotateExplicit(edit, 'stage-vnpr', 39.6);
    const movedStage = edit.frames.find((f) => f.id === 'stage-vnpr');
    expect(movedStage.x).toBeCloseTo(0.0, 2);
    expect(movedStage.z).toBeCloseTo(-1.5, 2);
    expect(movedStage.y).toBeCloseTo(1.6, 2); // snapped 0.05
    // standX/standZ dời cùng lượng dx/dz so với gốc (-7.839, -3.777) -> (0.0, -1.5)
    expect(movedStage.standX).toBeCloseTo(-5.2 + (0.0 - -7.839), 1);
    expect(movedStage.standZ).toBeCloseTo(-1.8 + (-1.5 - -3.777), 1);

    edit = roomEdit.moveExplicit(raw.meta, edit, 'pod-1', { x: 4.0, z: 4.0 });
    const ov = roomEdit.overrideFromEdit(raw.meta, edit);
    const eff = applyOverride(raw, ov, { expectedId: 'atrium' });
    expect(eff.overrideErrors).toBeUndefined();

    const inst = instantiatePiece(THREE, createRoomCtx(THREE), eff, { id: 'atrium' });
    expect(inst.isPlaceholder).toBe(false);
    expect(validateBuild(eff.meta, inst, THREE)).toEqual({ errors: [], warnings: [] });
    expect(checkWalkability(eff.meta, inst.colliders).errors).toEqual([]);

    inst.group.updateMatrixWorld(true);
    const stageMesh = inst.group.getObjectByName('frame:stage-vnpr');
    const stageWp = stageMesh.getWorldPosition(new THREE.Vector3());
    expect(stageWp.x).toBeCloseTo(0.0, 1);
    expect(stageWp.z).toBeCloseTo(-1.5, 1);

    // Khối lưng sân khấu đi theo frame:stage-vnpr (không đứng lại ở -7.9, -3.85)
    const stageBox = new THREE.Box3().setFromObject(stageMesh.parent);
    expect(stageBox.getCenter(new THREE.Vector3()).x).toBeGreaterThan(-2.0);

    // pod-1 (gồm chân bục + thân trụ + poster) dời sang (4.0, 4.0), còn pod-2 giữ nguyên (0.356, 4.202)
    const pod1Mesh = inst.group.getObjectByName('frame:pod-1');
    const pod1Wp = pod1Mesh.getWorldPosition(new THREE.Vector3());
    expect(pod1Wp.x).toBeCloseTo(4.0, 1);
    expect(pod1Wp.z).toBeCloseTo(4.0, 1);
    const pod1GroupBox = new THREE.Box3().setFromObject(pod1Mesh.parent);
    expect(pod1GroupBox.getCenter(new THREE.Vector3()).x).toBeCloseTo(4.0, 0);
    expect(pod1GroupBox.getCenter(new THREE.Vector3()).z).toBeCloseTo(4.0, 0);

    const pod2Wp = inst.group.getObjectByName('frame:pod-2').getWorldPosition(new THREE.Vector3());
    expect(pod2Wp.x).toBeCloseTo(0.356, 2);
    expect(pod2Wp.z).toBeCloseTo(4.202, 2);

    // Collider của pod-1 (gốc 2.35, 2.55) đã dời sang quanh (4.0, 4.0)
    expect(inst.colliders.some((c) => Math.hypot(c.x - 4.0, c.z - 4.0) < 0.8)).toBe(true);
    expect(inst.colliders.some((c) => Math.hypot(c.x - 2.35, c.z - 2.55) < 0.35)).toBe(false);

    disposeTree(inst.group);
  });

  it.each([
    ['coffee1', 'tv-menu', { x: -3.2, z: -2.0 }],
    ['onehub', 'standee-bank', { x: -4.2, z: 2.0 }],
    ['lobby1', 'easel-hub', { x: 1.5, z: 3.5 }],
  ])('%s: dời displayZone "%s" kéo theo mesh 3D tương ứng mà không lỗi hợp đồng', async (roomId, zoneId, pos) => {
    const raw = await loadRoom(roomId);
    let edit = roomEdit.editFromMeta(raw.meta, null, raw.meta);
    edit = roomEdit.moveExplicit(raw.meta, edit, zoneId, pos, { free: true });
    const eff = applyOverride(raw, roomEdit.overrideFromEdit(raw.meta, edit), { expectedId: roomId });
    const inst = instantiatePiece(THREE, createRoomCtx(THREE), eff, { id: roomId });
    expect(inst.isPlaceholder).toBe(false);
    expect(validateBuild(eff.meta, inst, THREE).errors).toEqual([]);

    inst.group.updateMatrixWorld(true);
    const m = inst.group.getObjectByName(`frame:${zoneId}`);
    const wp = m.getWorldPosition(new THREE.Vector3());
    expect(wp.x).toBeCloseTo(pos.x, 1);
    expect(wp.z).toBeCloseTo(pos.z, 1);
    disposeTree(inst.group);
  });
});

describe('Step 1 — Schema, nhận diện & di chuyển vật thể nội thất có sẵn (items)', () => {
  it('schema validate & normalize items hợp lệ, bỏ giá trị rỗng, chặn itemId hoặc giá trị xấu', () => {
    const ov = normalizePieceOverride({
      items: {
        ban_1: { dx: 1.25, dz: -0.5, rot: 45 },
        ban_khong_doi: { dx: 0, dy: 0, dz: 0, rot: 0, hidden: false },
        ghe_an: { hidden: true },
      },
    });
    expect(ov.items).toEqual({
      ban_1: { dx: 1.25, dz: -0.5, rot: 45 },
      ghe_an: { hidden: true },
    });

    const bad = findInvalidOverrides({
      roomOverrides: { coffee1: { items: { 'bad id!': { dx: 1 } } } },
    });
    expect(bad).toBeTruthy();

    const layout = normalizeLayout(
      {
        floors: {},
        roomOverrides: { coffee1: { items: { ban_1: { dx: 1.5, dy: 0.2, dz: -1.0, rot: 90 } } } },
      },
      { rooms: ['coffee1'] },
    );
    expect(layout.roomOverrides.coffee1.items.ban_1).toEqual({ dx: 1.5, dy: 0.2, dz: -1, rot: 90 });
  });

  it('coffee1: phát hiện bàn tròn trong mesh gộp, dời 1 bàn lẻ (0 tăng mesh) & ẩn NPC có animation không lỗi', async () => {
    const raw = await loadRoom('coffee1');
    const baseInst = instantiatePiece(THREE, createRoomCtx(THREE), raw, { id: 'coffee1' });
    const baseMeshCount = countMeshes(baseInst.group);
    const items = baseInst.group.userData.sceneItems;
    expect(Array.isArray(items)).toBe(true);
    expect(items.length).toBeGreaterThan(5);

    // Tìm cụm bàn tròn gần (-0.35, -2.35) và barista ở (-2.95, 0.82)
    const tableItem = items.find(
      (it) => it.kind === 'island' && Math.hypot(it.baseCenter.x - -0.35, it.baseCenter.z - -2.35) < 0.7 && it.box.max.y < 1.1,
    );
    expect(tableItem).toBeTruthy();

    const npcItem = items.find(
      (it) => it.kind === 'object' && Math.hypot(it.baseCenter.x - -2.95, it.baseCenter.z - 0.82) < 0.6,
    );
    expect(npcItem).toBeTruthy();
    disposeTree(baseInst.group);

    // Dời chiếc bàn sang +1.5m X, -1.0m Z, xoay 45° và ẩn NPC barista
    const eff = applyOverride(
      raw,
      {
        items: {
          [tableItem.id]: { dx: 1.5, dz: -1.0, rot: 45 },
          [npcItem.id]: { hidden: true },
        },
      },
      { expectedId: 'coffee1' },
    );
    expect(eff.overrideErrors).toBeUndefined();
    const movedInst = instantiatePiece(THREE, createRoomCtx(THREE), eff, { id: 'coffee1' });
    expect(movedInst.isPlaceholder).toBe(false);
    expect(validateBuild(eff.meta, movedInst, THREE)).toEqual({ errors: [], warnings: [] });

    // Không được tăng số lượng mesh (ẩn NPC 4 mesh nên tổng mesh <= gốc)
    expect(countMeshes(movedInst.group)).toBeLessThanOrEqual(baseMeshCount);

    // Đúng bàn đó cập nhật currentBox, các bàn khác giữ nguyên, collider bàn đã dời
    const updatedTable = movedInst.group.userData.sceneItems.find((it) => it.id === tableItem.id);
    expect(updatedTable.currentCenter.x).toBeCloseTo(tableItem.baseCenter.x + 1.5, 1);
    expect(updatedTable.currentCenter.z).toBeCloseTo(tableItem.baseCenter.z - 1.0, 1);
    expect(movedInst.colliders.some((c) => Math.hypot(c.x - (-0.35 + 1.5), c.z - (-2.35 - 1.0)) < 0.4)).toBe(true);

    // NPC đã ẩn nhưng hàm animation update(dt, t) vẫn chạy an toàn
    const updatedNpc = movedInst.group.userData.sceneItems.find((it) => it.id === npcItem.id);
    expect(updatedNpc.hidden).toBe(true);
    expect(() => movedInst.update?.(0.016, 1.2)).not.toThrow();

    disposeTree(movedInst.group);
  });

  it('atrium: các phòng đạt <= 150 meshes sau khi tách 6 trụ pod-1..6', async () => {
    const raw = await loadRoom('atrium');
    const inst = instantiatePiece(THREE, createRoomCtx(THREE), raw, { id: 'atrium' });
    expect(validateBuild(raw.meta, inst, THREE)).toEqual({ errors: [], warnings: [] });
    expect(countMeshes(inst.group)).toBeLessThanOrEqual(150);
    disposeTree(inst.group);
  });

  it('roomEdit helpers: moveSceneItem, rotateSceneItem, setSceneItemHidden, resetSceneItem đồng bộ qua validateEdit', async () => {
    const raw = await loadRoom('atrium');
    let edit = roomEdit.editFromMeta(raw.meta, null, raw.meta);
    expect(typeof roomEdit.moveSceneItem).toBe('function');
    expect(typeof roomEdit.rotateSceneItem).toBe('function');
    expect(typeof roomEdit.setSceneItemHidden).toBe('function');
    expect(typeof roomEdit.resetSceneItem).toBe('function');

    edit = roomEdit.moveSceneItem(raw.meta, edit, 'obj_1', { dx: 1.2, dy: 0.3, dz: -0.8 });
    edit = roomEdit.rotateSceneItem(edit, 'obj_1', 45);
    expect(edit.items.obj_1).toEqual({ dx: 1.2, dy: 0.3, dz: -0.8, rot: 45 });

    edit = roomEdit.setSceneItemHidden(edit, 'obj_1', true);
    expect(edit.items.obj_1.hidden).toBe(true);

    const ov = roomEdit.overrideFromEdit(raw.meta, edit);
    expect(ov.items.obj_1).toBeTruthy();

    const v = roomEdit.validateEdit({ base: raw.meta, edit });
    expect(v.errors).toEqual([]);

    edit = roomEdit.resetSceneItem(edit, 'obj_1');
    expect(edit.items.obj_1).toBeUndefined();
  });

  it('roomEdit target transform helpers: kéo/xoay/reset/delete đồng bộ cho frame, point, prop, item', async () => {
    const raw = await loadRoom('atrium');
    let edit = roomEdit.editFromMeta(raw.meta, null, raw.meta);
    const podBefore = edit.frames.find((f) => f.id === 'pod-1');
    edit = roomEdit.applyTargetTransform(raw.meta, edit, { kind: 'frame', id: 'pod-1' }, { dx: 0.6, dz: -0.4, dRotDeg: 45, free: true });
    const podAfter = edit.frames.find((f) => f.id === 'pod-1');
    expect(podAfter.x).toBeCloseTo(podBefore.x + 0.6, 2);
    expect(podAfter.z).toBeCloseTo(podBefore.z - 0.4, 2);
    expect(podAfter.rot).toBeCloseTo((((podBefore.rot || 0) + 45) % 360 + 360) % 360, 2);

    edit = roomEdit.resetTargetTransform(raw.meta, edit, { kind: 'frame', id: 'pod-1' });
    expect(edit.frames.find((f) => f.id === 'pod-1').x).toBeCloseTo(podBefore.x, 3);

    edit = roomEdit.applyTargetTransform(raw.meta, edit, { kind: 'item', id: 'chair_0' }, { dx: 1, dy: 0.2, dz: -0.5, dRotDeg: 90, free: true });
    expect(edit.items.chair_0).toEqual({ dx: 1, dy: 0.2, dz: -0.5, rot: 90 });

    const delItem = roomEdit.deleteTargetTransform(raw.meta, edit, { kind: 'item', id: 'chair_0' });
    expect(delItem.hidden).toBe(true);
    expect(delItem.edit.items.chair_0.hidden).toBe(true);
  });
});
