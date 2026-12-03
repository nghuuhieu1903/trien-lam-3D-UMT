import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import {
  buildUnityManifest,
  expandInstancedMeshes,
  normalizeUnityGlbScene,
  prepareGroupForUnity,
  splitDisconnectedMeshIslands,
} from '../../lib/rooms/unityGlb.js';
import { createCartoonPersonNPC, parts as kitParts } from '../../public/rooms/_lib/umt-kit.js';
import { validateBuild } from '../../lib/rooms/contract.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { disposeTree } from '../../lib/rooms/dispose.js';
import { instantiatePiece, loadPiece } from '../../lib/rooms/loader.js';
import { listUnityRoomOverrides } from '../../lib/server/unityRooms.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
const COFFEE1 = url('public', 'rooms', 'coffee1.js');

describe('unityGlb bridge', () => {
  it('expands InstancedMesh including per-instance colors without mutating base material', () => {
    const group = new THREE.Group();
    const geo = new THREE.BoxGeometry(0.5, 0.5, 0.5);
    const baseMat = new THREE.MeshStandardMaterial({ color: '#ffffff' });
    const inst = new THREE.InstancedMesh(geo, baseMat, 2);
    inst.name = 'chairs';
    const m0 = new THREE.Matrix4().makeTranslation(1, 0, 2);
    const m1 = new THREE.Matrix4().makeTranslation(-3, 1, 4);
    inst.setMatrixAt(0, m0);
    inst.setMatrixAt(1, m1);
    inst.setColorAt(0, new THREE.Color('#ff0000'));
    inst.setColorAt(1, new THREE.Color('#00ff00'));
    group.add(inst);

    expandInstancedMeshes(THREE, group);

    let instCount = 0;
    const meshes = [];
    group.traverse((o) => {
      if (o.isInstancedMesh) instCount++;
      if (o.isMesh && !o.isInstancedMesh) meshes.push(o);
    });
    expect(instCount).toBe(0);
    expect(meshes).toHaveLength(2);
    expect(meshes[0].position.x).toBeCloseTo(1);
    expect(meshes[1].position.x).toBeCloseTo(-3);
    expect(meshes[0].material.color.getHexString()).toBe('ff0000');
    expect(meshes[1].material.color.getHexString()).toBe('00ff00');
    expect(baseMat.color.getHexString()).toBe('ffffff');

    disposeTree(group);
    baseMat.dispose();
  });

  it('prepareGroupForUnity strips LineSegments and Sprites, clears clippingPlanes, and keeps frame meshes', () => {
    const group = new THREE.Group();
    const frameMat = new THREE.MeshBasicMaterial({ color: '#eeeeee' });
    frameMat.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, -1, 0), 4)];
    const frame = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.0), frameMat);
    frame.name = 'frame:f1';
    group.add(frame);

    const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1, 1, 1)), new THREE.LineBasicMaterial());
    group.add(outline);

    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ color: '#ffffff' }));
    group.add(sprite);

    prepareGroupForUnity(THREE, group);

    let lines = 0;
    let sprites = 0;
    group.traverse((o) => {
      if (o.isLineSegments || o.isLine) lines++;
      if (o.isSprite) sprites++;
    });
    expect(lines).toBe(0);
    expect(sprites).toBe(0);
    const keptFrame = group.getObjectByName('frame:f1');
    expect(keptFrame?.isMesh).toBe(true);
    expect(keptFrame.material.clippingPlanes).toBeNull();
    expect(frameMat.clippingPlanes).toHaveLength(1);

    disposeTree(group);
    frameMat.dispose();
  });

  it('builds unity manifest for coffee1 with frames, doors, points and override path', async () => {
    const piece = await loadPiece(COFFEE1, { expectedId: 'coffee1' });
    expect(piece.ok).toBe(true);
    const inst = instantiatePiece(THREE, createRoomCtx(THREE), piece, { id: 'coffee1' });

    const manifest = buildUnityManifest({
      kind: 'room',
      id: 'coffee1',
      meta: inst.meta,
      colliders: inst.colliders,
      floorId: '1',
    });

    expect(manifest.schemaVersion).toBe(1);
    expect(manifest.id).toBe('coffee1');
    expect(manifest.targetOverridePath).toBe('public/models/rooms/coffee1.glb');
    expect(manifest.frames.length).toBe(inst.meta.frames.length);
    expect(manifest.frames[0].meshName).toBe(`frame:${manifest.frames[0].id}`);
    expect(manifest.doors.length).toBe(inst.meta.doors.length);
    expect(manifest.points.length).toBe(inst.meta.points.length);
    expect(manifest.colliders.length).toBeGreaterThan(0);

    disposeTree(inst.group);
  });

  it('normalizeUnityGlbScene maps Unity frames, strips cameras/lights, parses colliders, compacts meshes, and passes validateBuild', () => {
    const meta = {
      id: 'demo-unity',
      name: 'Demo Unity',
      size: { w: 10, d: 10, h: 4.5 },
      doors: [{ id: 'main', wall: 'S', offset: 0, width: 2.0, height: 2.6 }],
      frames: [
        { id: 'f1', wall: 'N', offset: 0, y: 1.7, w: 1.4, h: 1.0 },
        { id: 'f2', wall: 'E', offset: 0, y: 1.7, w: 1.2, h: 0.9 },
      ],
      spawn: { x: 0, z: 0 },
      points: [],
    };

    const gltfScene = new THREE.Group();
    gltfScene.add(new THREE.PerspectiveCamera(50, 1, 0.1, 100));
    gltfScene.add(new THREE.DirectionalLight(0xffffff, 1));

    // Frame renamed with underscore by Unity
    const f1 = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.0), new THREE.MeshBasicMaterial());
    f1.name = 'frame_f1';
    gltfScene.add(f1);

    // Frame wrapped in a Group
    const f2Group = new THREE.Group();
    f2Group.name = 'frame:f2';
    f2Group.add(new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.9), new THREE.MeshBasicMaterial()));
    gltfScene.add(f2Group);

    // Custom visible & invisible colliders
    const colBox = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.0, 0.8), new THREE.MeshStandardMaterial());
    colBox.name = 'collider_desk';
    colBox.position.set(2, 0.5, -1);
    gltfScene.add(colBox);

    const hiddenCol = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.4, 1.0), new THREE.MeshStandardMaterial());
    hiddenCol.name = 'collider_only_pillar';
    hiddenCol.position.set(-2, 0.7, 1);
    gltfScene.add(hiddenCol);

    // 145 identical chair boxes -> compacted into InstancedMesh so total meshes <= 150
    const sharedGeo = new THREE.BoxGeometry(0.4, 0.4, 0.4);
    const sharedMat = new THREE.MeshStandardMaterial({ color: '#cccccc' });
    for (let i = 0; i < 145; i++) {
      const m = new THREE.Mesh(sharedGeo, sharedMat);
      m.position.set((i % 10) * 0.6 - 3, 0.2, Math.floor(i / 10) * 0.6 - 3);
      gltfScene.add(m);
    }

    const normalized = normalizeUnityGlbScene(THREE, gltfScene, meta, []);
    expect(normalized.usedCustomColliders).toBe(true);
    expect(normalized.colliders).toHaveLength(2);
    expect(normalized.group.getObjectByName('collider_only_pillar')).toBeUndefined();
    expect(normalized.group.getObjectByName('collider_desk')?.isMesh).toBe(true);
    expect(normalized.group.getObjectByName('frame:f1')?.isMesh).toBe(true);
    expect(normalized.group.getObjectByName('frame:f2')?.isMesh).toBe(true);

    const v = validateBuild(meta, { group: normalized.group, colliders: normalized.colliders }, THREE);
    expect(v.errors).toEqual([]);
    expect(v.warnings).toEqual([]);

    disposeTree(normalized.group);
    sharedGeo.dispose();
    sharedMat.dispose();
  });

  it('normalizeUnityGlbScene strips non-zero floor placement position and rotation on a single root wrapper', () => {
    const meta = {
      id: 'studio',
      name: 'Studio',
      size: { w: 10, d: 10, h: 4.5 },
      doors: [{ id: 'main', wall: 'S', offset: 0, width: 2.0, height: 2.6 }],
      frames: [{ id: 'f1', wall: 'N', offset: 0, y: 1.7, w: 1.4, h: 1.0 }],
      spawn: { x: 0, z: 0 },
      points: [],
    };

    const gltfScene = new THREE.Group();
    const roomWrapper = new THREE.Group();
    roomWrapper.name = 'studio';
    roomWrapper.position.set(-5.8, 20, 11);
    roomWrapper.rotation.y = Math.PI;
    const f1 = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.0), new THREE.MeshBasicMaterial());
    f1.name = 'frame:f1';
    f1.position.set(0, 1.7, -4.88);
    roomWrapper.add(f1);
    gltfScene.add(roomWrapper);

    const normalized = normalizeUnityGlbScene(THREE, gltfScene, meta, []);
    const wrapper = normalized.group.getObjectByName('studio');
    expect(wrapper.position.x).toBe(0);
    expect(wrapper.position.y).toBe(0);
    expect(wrapper.position.z).toBe(0);
    expect(wrapper.quaternion.w).toBeCloseTo(1);
    const f1World = normalized.group.getObjectByName('frame:f1').getWorldPosition(new THREE.Vector3());
    expect(f1World.z).toBeCloseTo(-4.88);

    disposeTree(normalized.group);
  });

  it('listUnityRoomOverrides scans public/models/rooms/*.glb and public/models/shells/*.glb safely', async () => {
    const tmp = mkdtempSync(path.join(os.tmpdir(), 'umt-unity-rooms-'));
    try {
      const empty = await listUnityRoomOverrides(tmp);
      expect(empty).toEqual({ overrides: {}, shellOverrides: {}, exteriorOverrides: {}, ignored: [] });

      const roomsDir = path.join(tmp, 'models', 'rooms');
      const shellsDir = path.join(tmp, 'models', 'shells');
      mkdirSync(roomsDir, { recursive: true });
      mkdirSync(shellsDir, { recursive: true });
      writeFileSync(path.join(roomsDir, 'coffee1.glb'), Buffer.from('glTF'));
      writeFileSync(path.join(roomsDir, 'bad name.glb'), Buffer.from('ignored'));
      writeFileSync(path.join(roomsDir, '.gitkeep'), '');
      writeFileSync(path.join(shellsDir, 'floor-2.glb'), Buffer.from('glTF'));
      writeFileSync(path.join(shellsDir, 'floor-1-shell.glb'), Buffer.from('glTF'));

      const res = await listUnityRoomOverrides(tmp);
      expect(Object.keys(res.overrides)).toEqual(['coffee1']);
      expect(res.overrides.coffee1.id).toBe('coffee1');
      expect(res.overrides.coffee1.file).toBe('public/models/rooms/coffee1.glb');
      expect(res.overrides.coffee1.url).toMatch(/^\/models\/rooms\/coffee1\.glb\?v=\d+$/);
      expect(res.overrides.coffee1.bytes).toBe(4);
      expect(Object.keys(res.shellOverrides).sort()).toEqual(['1', '2']);
      expect(res.shellOverrides['2'].url).toMatch(/^\/models\/shells\/floor-2\.glb\?v=\d+$/);
      expect(res.shellOverrides['1'].url).toMatch(/^\/models\/shells\/floor-1-shell\.glb\?v=\d+$/);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  it('splitDisconnectedMeshIslands separates merged multi-part tables into individual meshes with bottom-centered pivots', () => {
    const ctx = createRoomCtx(THREE);
    const p = kitParts(THREE);
    const coords = [
      [-4, -2],
      [-1, -2],
      [2, -2],
      [-2, 3],
      [3, 3],
    ];
    for (const [tx, tz] of coords) {
      p.cyl(0.48, 0.48, 0.04, 16, 0xf8fafc, { pos: [tx, 0.73, tz] });
      p.cyl(0.04, 0.04, 0.71, 8, 0x0f172a, { pos: [tx, 0.355, tz] });
      p.cyl(0.28, 0.28, 0.025, 12, 0x0f172a, { pos: [tx, 0.0125, tz] });
    }
    const mergedMesh = p.mesh(ctx, { outline: false });
    mergedMesh.name = 'Tables';
    const root = new THREE.Group();
    root.add(mergedMesh);
    const beforeBox = new THREE.Box3().setFromObject(root);

    splitDisconnectedMeshIslands(THREE, root);

    const holder = root.getObjectByName('Tables');
    expect(holder?.isGroup).toBe(true);
    expect(holder.children).toHaveLength(5);

    const afterBox = new THREE.Box3().setFromObject(root);
    expect(afterBox.min.distanceTo(beforeBox.min)).toBeLessThan(1e-4);
    expect(afterBox.max.distanceTo(beforeBox.max)).toBeLessThan(1e-4);

    for (const child of holder.children) {
      expect(child.isMesh).toBe(true);
      expect(child.geometry.boundingBox.min.y).toBeCloseTo(0, 4);
      expect(Math.abs(child.position.x) + Math.abs(child.position.z)).toBeGreaterThan(0.5);
    }

    disposeTree(root);
  });

  it('normalizeUnityGlbScene re-batches >150 distinct-geometry meshes sharing one material to pass validateBuild', () => {
    const meta = {
      id: 'split-room',
      name: 'Split Room',
      size: { w: 12, d: 12, h: 4.5 },
      doors: [{ id: 'main', wall: 'S', offset: 0, width: 2.0, height: 2.6 }],
      frames: [{ id: 'f1', wall: 'N', offset: 0, y: 1.7, w: 1.4, h: 1.0 }],
      spawn: { x: 0, z: 0 },
      points: [],
    };

    const gltfScene = new THREE.Group();
    const f1 = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.0), new THREE.MeshBasicMaterial());
    f1.name = 'frame:f1';
    gltfScene.add(f1);

    const sharedMat = new THREE.MeshStandardMaterial({ color: '#d6a86e' });
    for (let i = 0; i < 180; i++) {
      // Unique BoxGeometry per mesh (e.g. split islands) sharing the same material
      const geo = new THREE.BoxGeometry(0.3 + (i % 5) * 0.01, 0.4, 0.3);
      const m = new THREE.Mesh(geo, sharedMat);
      m.position.set((i % 15) * 0.6 - 4.2, 0.2, Math.floor(i / 15) * 0.6 - 4.2);
      gltfScene.add(m);
    }

    const normalized = normalizeUnityGlbScene(THREE, gltfScene, meta, []);
    let meshCount = 0;
    normalized.group.traverse((o) => {
      if (o.isMesh) meshCount++;
    });
    expect(meshCount).toBeLessThanOrEqual(135);

    const v = validateBuild(meta, { group: normalized.group, colliders: normalized.colliders }, THREE);
    expect(v.errors).toEqual([]);
    expect(v.warnings).toEqual([]);

    disposeTree(normalized.group);
    sharedMat.dispose();
  });

  it('splitDisconnectedMeshIslands separates touching back-to-back desks, keeps legs attached, separates laptops on top, and keeps NPCs intact', () => {
    const ctx = createRoomCtx(THREE);
    const p = kitParts(THREE);

    // Two touching back-to-back 1.25m x 0.72m desks in separate pushTRS scopes (like winlab)
    for (const [dx, rotY] of [[-0.36, Math.PI / 2], [0.36, -Math.PI / 2]]) {
      p.pushTRS([dx, 0, 0], [0, rotY, 0]);
      p.box(1.25, 0.05, 0.72, 0xd4a373, { pos: [0, 0.74, 0] });
      p.box(0.05, 0.71, 0.62, 0xf8fafc, { pos: [-0.56, 0.36, 0] });
      p.box(0.05, 0.71, 0.62, 0xf8fafc, { pos: [0.56, 0.36, 0] });
      p.box(0.36, 0.24, 0.02, 0x111827, { pos: [0, 0.88, 0] }); // laptop resting on top of desk
      p.pop();
    }
    const desksMesh = p.mesh(ctx, { outline: false });
    desksMesh.name = 'Desks';

    // Merged NPC with glasses (should stay 1 single mesh because unityKeepTogether is true)
    const npcGroup = createCartoonPersonNPC(THREE, ctx, { glasses: true, merge: true });

    const root = new THREE.Group();
    root.add(desksMesh, npcGroup);
    splitDisconnectedMeshIslands(THREE, root);

    const holder = root.getObjectByName('Desks');
    expect(holder?.isGroup).toBe(true);
    // 2 complete desks (top + 2 legs each) + 2 laptops = 4 separate meshes
    expect(holder.children).toHaveLength(4);

    let npcMeshes = 0;
    npcGroup.traverse((o) => {
      if (o.isMesh) npcMeshes++;
    });
    expect(npcMeshes).toBe(1);

    disposeTree(root);
  });
});
