import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { loadPiece, applyOverride, instantiatePiece, withUnityGlbOverride } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { checkWalkability, validateBuild } from '../../lib/rooms/contract.js';
import { disposeTree } from '../../lib/rooms/dispose.js';
import { assembleFloor } from '../../lib/world/assembleFloor.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
const loadRoom = (id) => loadPiece(url('public', 'rooms', `${id}.js`), { expectedId: id });
const COFFEE_SITE_OVERRIDE = {
  doors: [],
  walls: {
    N: { kind: 'open' },
    E: { kind: 'open' },
    W: { kind: 'open' },
    S: { kind: 'glass' },
  },
};

function parseGlbBufferLoader(filePath) {
  return class LocalBufferGLTFLoader {
    async loadAsync() {
      const buf = fs.readFileSync(filePath);
      const ab = buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength);
      return new Promise((resolve, reject) => new GLTFLoader().parse(ab, '', resolve, reject));
    }
  };
}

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

function wallMeshes(group) {
  const out = [];
  group.traverse((o) => {
    if (o.isMesh && o.userData?.wallPiece) out.push(o);
  });
  return out;
}

function raycastHits(root, origin, dir, maxDist) {
  root.updateMatrixWorld(true);
  const rc = new THREE.Raycaster(origin, dir.clone().normalize(), 0, maxDist);
  rc.camera = new THREE.PerspectiveCamera();
  rc.camera.updateMatrixWorld(true);
  return rc.intersectObject(root, true).filter((h) => h.object?.isMesh && h.object.visible);
}

describe('Step 1 — JS room wall & cladding overrides (coffee1, admissions, onehub)', () => {
  it('coffee1.js with website override (N/E/W open, S glass) removes inner wall at x=7.2 and S opaque cladding', async () => {
    const raw = await loadRoom('coffee1');
    const eff = applyOverride(raw, COFFEE_SITE_OVERRIDE, { expectedId: 'coffee1' });
    expect(eff.overrideErrors).toBeUndefined();

    const inst = instantiatePiece(THREE, createRoomCtx(THREE), eff, { id: 'coffee1' });
    expect(inst.isPlaceholder).toBe(false);
    expect(inst.errors).toEqual([]);
    expect(inst.warnings).toEqual([]);
    expect(checkWalkability(eff.meta, inst.colliders).errors).toEqual([]);
    expect(validateBuild(eff.meta, inst, THREE)).toEqual({ errors: [], warnings: [] });

    const wMeshes = wallMeshes(inst.group);
    expect(wMeshes.length).toBeGreaterThan(0);
    expect(wMeshes.every((m) => m.userData.wallPiece.wall === 'S')).toBe(true);
    expect(wMeshes.every((m) => m.material.transparent && m.userData.wallPiece.glass)).toBe(true);

    // No wall blocks horizontal entry from E (+X at x=9.8 -> x=3.0) across z=-5, 0, +5 at y=1.6
    for (const z of [-5, 0, 5]) {
      const hits = raycastHits(inst.group, new THREE.Vector3(9.8, 1.6, z), new THREE.Vector3(-1, 0, 0), 6.8);
      expect(hits, `ray E->inside at z=${z}`).toEqual([]);
    }

    // No inner partition colliders remain at x=7.2
    expect(inst.colliders.some((c) => Math.abs(c.x - 7.2) < 0.05)).toBe(false);

    // Opaque full-height S cladding (fluted / backWall) must be hidden when S is glass (keep glass metal mullions)
    const sOpaqueCladding = [];
    inst.group.traverse((o) => {
      if (!o.isMesh || o.userData?.wallPiece || o.name?.startsWith('frame:')) return;
      if (o.material?.userData?.surface === 'metal') return;
      const box = new THREE.Box3().setFromObject(o);
      if (box.max.z >= 8.55 && box.min.z <= 8.75 && box.max.y - box.min.y >= 4.0) {
        sOpaqueCladding.push(o);
      }
    });
    expect(sOpaqueCladding).toEqual([]);

    // Contract frames on S (art-campus, f1..f6) and tv-menu remain valid
    expect(inst.group.getObjectByName('frame:art-campus')?.isMesh).toBe(true);
    expect(inst.group.getObjectByName('frame:tv-menu')?.isMesh).toBe(true);
    for (let i = 1; i <= 6; i++) {
      expect(inst.group.getObjectByName(`frame:f${i}`)?.isMesh).toBe(true);
    }

    disposeTree(inst.group);
  });

  it('coffee1.js without override keeps inner partition wall at x=7.2', async () => {
    const raw = await loadRoom('coffee1');
    const inst = instantiatePiece(THREE, createRoomCtx(THREE), raw, { id: 'coffee1' });
    expect(inst.colliders.some((c) => Math.abs(c.x - 7.2) < 0.05)).toBe(true);
    const hits = raycastHits(inst.group, new THREE.Vector3(8.5, 1.6, -5), new THREE.Vector3(-1, 0, 0), 2.5);
    expect(hits.length).toBeGreaterThan(0);
    disposeTree(inst.group);
  });

  it('admissions.js hides opaque full-height S/E paint cladding when S and E are glass', async () => {
    const raw = await loadRoom('admissions');
    const eff = applyOverride(raw, { walls: { S: { kind: 'glass' }, E: { kind: 'glass' } } }, { expectedId: 'admissions' });
    const inst = instantiatePiece(THREE, createRoomCtx(THREE), eff, { id: 'admissions' });
    expect(inst.isPlaceholder).toBe(false);

    const tallOpaque = [];
    inst.group.traverse((o) => {
      if (!o.isMesh || o.userData?.wallPiece || o.name?.startsWith('frame:')) return;
      if (o.material?.userData?.surface === 'metal') return;
      const box = new THREE.Box3().setFromObject(o);
      const nearS = box.max.z >= 5.75 && box.min.z <= 6.0;
      const nearE = box.max.x >= 6.75 && box.min.x <= 7.0;
      if ((nearS || nearE) && box.max.y - box.min.y >= 4.5 && !o.material?.transparent) {
        tallOpaque.push({ name: o.name, min: box.min.toArray(), max: box.max.toArray() });
      }
    });
    expect(tallOpaque).toEqual([]);
    disposeTree(inst.group);
  });

  it('onehub.js hides opaque S lounge backing sheet when S is glass', async () => {
    const raw = await loadRoom('onehub');
    const eff = applyOverride(raw, { walls: { S: { kind: 'glass' } } }, { expectedId: 'onehub' });
    const inst = instantiatePiece(THREE, createRoomCtx(THREE), eff, { id: 'onehub' });
    expect(inst.isPlaceholder).toBe(false);

    const opaqueBack = [];
    inst.group.traverse((o) => {
      if (!o.isMesh || o.userData?.wallPiece || o.name?.startsWith('frame:')) return;
      const box = new THREE.Box3().setFromObject(o);
      if (box.min.z >= 4.4 && box.max.z <= 4.55 && box.max.x - box.min.x >= 7.5 && box.max.y - box.min.y >= 4.0) {
        opaqueBack.push(o);
      }
    });
    expect(opaqueBack).toEqual([]);
    disposeTree(inst.group);
  });
});

describe('Step 1 — Unity GLB room dynamic wall overrides in both call orders', () => {
  const glbPath = path.resolve('public/models/rooms/coffee1.glb');
  const hasGlb = fs.existsSync(glbPath);

  it.skipIf(!hasGlb)('applies open N/E/W + inner x=7.2 removal + S glass when applyOverride precedes withUnityGlbOverride (CampusWorld3D order)', async () => {
    const raw = await loadRoom('coffee1');
    const eff = applyOverride(raw, COFFEE_SITE_OVERRIDE, { expectedId: 'coffee1' });
    const glbPiece = await withUnityGlbOverride(THREE, eff, '/models/rooms/coffee1.glb', {
      GLTFLoader: parseGlbBufferLoader(glbPath),
      MeshoptDecoder: null,
    });
    const inst = instantiatePiece(THREE, createRoomCtx(THREE), glbPiece, { id: 'coffee1' });

    expect(inst.isPlaceholder).toBe(false);
    expect(inst.errors).toEqual([]);
    expect(validateBuild(inst.meta, inst, THREE).errors).toEqual([]);
    expect(checkWalkability(inst.meta, inst.colliders).errors).toEqual([]);

    // No wall/mullion/inner-wall blocks horizontal rays at y=1.8 entering from N, W, E
    expect(raycastHits(inst.group, new THREE.Vector3(0, 1.8, -9.8), new THREE.Vector3(0, 0, 1), 2.5)).toEqual([]);
    expect(raycastHits(inst.group, new THREE.Vector3(-9.8, 1.8, 0), new THREE.Vector3(1, 0, 0), 2.5)).toEqual([]);
    for (const z of [-5, 0, 5]) {
      expect(raycastHits(inst.group, new THREE.Vector3(9.8, 1.8, z), new THREE.Vector3(-1, 0, 0), 6.8), `GLB ray E->inside z=${z}`).toEqual([]);
    }

    // S wall becomes transparent glass; opaque S cladding (Mesh_24/Mesh_25) removed; contract frames preserved
    const sWallMeshes = [];
    const sOpaqueCladding = [];
    inst.group.traverse((o) => {
      if (!o.isMesh || o.name?.startsWith('frame:')) return;
      const box = new THREE.Box3().setFromObject(o);
      if (box.min.z >= 8.69 && box.max.z <= 8.95 && box.max.y - box.min.y >= 4.0) sWallMeshes.push(o);
      else if (box.min.z >= 8.55 && box.max.z <= 8.72 && box.max.y - box.min.y >= 4.0) sOpaqueCladding.push(o);
    });
    expect(sWallMeshes.length).toBeGreaterThan(0);
    expect(sWallMeshes.every((m) => (Array.isArray(m.material) ? m.material[0] : m.material).transparent)).toBe(true);
    expect(sOpaqueCladding).toEqual([]);
    expect(inst.group.getObjectByName('frame:art-campus')?.isMesh).toBe(true);
    expect(inst.group.getObjectByName('frame:tv-menu')?.isMesh).toBe(true);
    for (let i = 1; i <= 6; i++) {
      expect(inst.group.getObjectByName(`frame:f${i}`)?.isMesh).toBe(true);
    }

    disposeTree(inst.group);
  });

  it.skipIf(!hasGlb)('applies open/glass/solid overrides dynamically when withUnityGlbOverride precedes applyOverride (RoomView3D order)', async () => {
    const raw = await loadRoom('coffee1');
    const glbTemplate = await withUnityGlbOverride(THREE, raw, '/models/rooms/coffee1.glb', {
      keepTemplate: true,
      GLTFLoader: parseGlbBufferLoader(glbPath),
      MeshoptDecoder: null,
    });

    // Case 1: W open while N remains glass -> W mullions removed, N mullions kept
    const wOpenEff = applyOverride(glbTemplate, { walls: { W: { kind: 'open' } } }, { expectedId: 'coffee1' });
    const wOpenInst = instantiatePiece(THREE, createRoomCtx(THREE), wOpenEff, { id: 'coffee1' });
    expect(wOpenInst.isPlaceholder).toBe(false);
    expect(raycastHits(wOpenInst.group, new THREE.Vector3(-9.8, 1.8, 0), new THREE.Vector3(1, 0, 0), 2.5)).toEqual([]);
    expect(raycastHits(wOpenInst.group, new THREE.Vector3(0, 1.8, -9.8), new THREE.Vector3(0, 0, 1), 2.5).length).toBeGreaterThan(0);
    disposeTree(wOpenInst.group);

    // Case 2: S solid with color #1E376C -> S outer wall non-transparent and recolored
    const sColorEff = applyOverride(glbTemplate, { walls: { S: { kind: 'solid', color: '#1E376C' } } }, { expectedId: 'coffee1' });
    const sColorInst = instantiatePiece(THREE, createRoomCtx(THREE), sColorEff, { id: 'coffee1' });
    let foundColoredS = false;
    sColorInst.group.traverse((o) => {
      if (!o.isMesh || o.name?.startsWith('frame:')) return;
      const box = new THREE.Box3().setFromObject(o);
      if (box.min.z >= 8.69 && box.max.z <= 8.95 && box.max.y - box.min.y >= 4.0) {
        const mat = Array.isArray(o.material) ? o.material[0] : o.material;
        if (!mat.transparent && mat.color?.getHexString() === '1e376c') foundColoredS = true;
      }
    });
    expect(foundColoredS).toBe(true);
    disposeTree(sColorInst.group);
    glbTemplate.disposeUnityTemplate?.();
  });
});

describe('Step 1 — auto-ceiling stays within walkable bounds even when rooms overlap perimeter', () => {
  it('clamps auto-ceiling XZ bounding box inside Floor 1 walkable XZ bounding box under live layout.json', async () => {
    const liveLayoutPath = path.resolve('storage/data/layout.json');
    const floorLayout = JSON.parse(fs.readFileSync(liveLayoutPath, 'utf8')).floors['1'];
    const ctx = { ...createRoomCtx(THREE), shellScale: floorLayout.shellScale ?? 1 };
    const shellPiece = await loadPiece(url('public', 'floors', '1', 'shell.js'), { isShell: true });
    const shell = instantiatePiece(THREE, ctx, shellPiece, { id: '1' });

    const rooms = {};
    for (const pl of floorLayout.rooms) {
      const p = await loadRoom(pl.id);
      rooms[pl.id] = instantiatePiece(THREE, { ...createRoomCtx(THREE), shellScale: floorLayout.shellScale ?? 1 }, p, { id: pl.id });
    }
    const assembly = assembleFloor(THREE, ctx, { floorId: '1', shell, rooms, floorLayout });
    const autoCeil = shell.group.getObjectByName('auto-ceiling');
    expect(autoCeil).toBeTruthy();

    autoCeil.geometry.computeBoundingBox();
    const ceilBox = autoCeil.geometry.boundingBox;
    const xs = assembly.walkable.map(([x]) => x);
    const zs = assembly.walkable.map(([, z]) => z);
    expect(ceilBox.min.x).toBeGreaterThanOrEqual(Math.min(...xs) - 0.05);
    expect(ceilBox.max.x).toBeLessThanOrEqual(Math.max(...xs) + 0.05);
    expect(ceilBox.min.y).toBeGreaterThanOrEqual(Math.min(...zs) - 0.05);
    expect(ceilBox.max.y).toBeLessThanOrEqual(Math.max(...zs) + 0.05);

    disposeTree(assembly.group);
  });
});
