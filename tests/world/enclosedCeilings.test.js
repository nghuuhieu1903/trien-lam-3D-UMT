import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { loadPiece, applyOverride, instantiatePiece } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { validateMeta, validateBuild, checkWalkability } from '../../lib/rooms/contract.js';
import { assembleFloor } from '../../lib/world/assembleFloor.js';
import { pointInPolygon } from '../../lib/geometry/rect.js';

const ROOM_IDS = [
  'atrium',
  'lobby1',
  'onehub',
  'admissions',
  'coffee1',
  'library',
  'libhall',
  'winlab',
  'imac',
  'studio',
  'auditorium',
];

const FLOOR_IDS = ['1', '2', '3', '9'];

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
const seedLayout = JSON.parse(readFileSync(new URL('../../storage-seed/data/layout.json', import.meta.url), 'utf8'));

function findMainCeilingPlane(group, h) {
  let best = null;
  let bestArea = -1;
  group.traverse((o) => {
    if (!o.isMesh || o.geometry?.type !== 'PlaneGeometry') return;
    if (Math.abs(o.position.y - h) >= 0.05 || Math.abs(o.rotation.x - Math.PI / 2) >= 0.05) return;
    const p = o.geometry.parameters;
    const area = (p?.width || 0) * (p?.height || 0);
    if (area > bestArea) {
      best = o;
      bestArea = area;
    }
  });
  return best;
}

function isVisibleMeshHit(hit) {
  const obj = hit?.object;
  if (!obj || !obj.isMesh) return false;
  for (let cur = obj; cur; cur = cur.parent) {
    if (!cur.visible) return false;
  }
  const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
  return mats.some((m) => m && !(m.transparent && m.opacity === 0));
}

const SKY_DIRS = [
  new THREE.Vector3(0, 1, 0),
  new THREE.Vector3(0.45, 0.89, 0).normalize(),
  new THREE.Vector3(-0.45, 0.89, 0).normalize(),
  new THREE.Vector3(0, 0.89, 0.45).normalize(),
  new THREE.Vector3(0, 0.89, -0.45).normalize(),
];

async function assembleSeedFloor(floorId, roomOverrides = {}) {
  const floorSeed = seedLayout.floors[floorId];
  const ctx = { ...createRoomCtx(THREE), shellScale: floorSeed.shellScale ?? 1 };
  const shellPiece = await loadPiece(url('public', 'floors', floorId, 'shell.js'), { isShell: true });
  const shell = instantiatePiece(THREE, ctx, shellPiece, { id: `floor${floorId}` });
  const rooms = {};
  for (const pl of floorSeed.rooms || []) {
    let piece = await loadPiece(url('public', 'rooms', `${pl.id}.js`), { expectedId: pl.id });
    if (roomOverrides[pl.id]) {
      piece = applyOverride(piece, roomOverrides[pl.id], { expectedId: pl.id });
    }
    rooms[pl.id] = instantiatePiece(THREE, { ...createRoomCtx(THREE), shellScale: floorSeed.shellScale ?? 1 }, piece, { id: pl.id });
  }
  const assembly = assembleFloor(THREE, ctx, { floorId, shell, rooms, floorLayout: floorSeed });
  assembly.group.updateMatrixWorld(true);
  return { assembly, shell, rooms };
}

function findSkyLeaks(assembly) {
  const walkable = assembly.walkable;
  const xs = walkable.map((p) => p[0]);
  const zs = walkable.map((p) => p[1]);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minZ = Math.min(...zs);
  const maxZ = Math.max(...zs);
  const margin = 0.15;
  const insideShrunk = (x, z) =>
    pointInPolygon([x, z], walkable) &&
    pointInPolygon([x - margin, z - margin], walkable) &&
    pointInPolygon([x + margin, z - margin], walkable) &&
    pointInPolygon([x + margin, z + margin], walkable) &&
    pointInPolygon([x - margin, z + margin], walkable);

  const rc = new THREE.Raycaster();
  rc.camera = new THREE.PerspectiveCamera();
  rc.camera.updateMatrixWorld(true);
  const origin = new THREE.Vector3();
  const missed = [];
  let testedPoints = 0;

  for (let x = minX + 1.0; x <= maxX - 1.0; x += 2.0) {
    for (let z = minZ + 1.0; z <= maxZ - 1.0; z += 2.0) {
      if (!insideShrunk(x, z)) continue;
      testedPoints++;
      origin.set(x, 1.6, z);
      for (const dir of SKY_DIRS) {
        rc.set(origin, dir);
        const hit = rc.intersectObject(assembly.group, true).find(isVisibleMeshHit);
        if (!hit) {
          missed.push({
            x: Number(x.toFixed(2)),
            z: Number(z.toFixed(2)),
            dir: [Number(dir.x.toFixed(2)), Number(dir.y.toFixed(2)), Number(dir.z.toFixed(2))],
          });
        }
      }
    }
  }
  return { testedPoints, missed };
}

const FLOOR1_ROOM_IDS = new Set(['atrium', 'lobby1', 'onehub', 'admissions', 'coffee1', 'library']);
const expectedCeilingH = (id) => (FLOOR1_ROOM_IDS.has(id) ? 10.0 : 5.0);

describe.each(ROOM_IDS)('flat ceiling contract for room %s (10.0 m on floor 1, 5.0 m on upper floors)', (id) => {
  const expectedH = expectedCeilingH(id);
  let piece;
  let built;

  beforeAll(async () => {
    piece = await loadPiece(url('public', 'rooms', `${id}.js`), { expectedId: id });
    if (piece.ok) {
      built = piece.build(THREE, createRoomCtx(THREE));
      built.group.updateMatrixWorld(true);
    }
  });

  it(`declares meta.size.h === ${expectedH.toFixed(1)} and passes validateMeta, validateBuild, checkWalkability with 0 errors and 0 warnings`, () => {
    expect(piece.ok).toBe(true);
    expect(piece.meta.size.h).toBe(expectedH);
    expect(validateMeta(piece.meta, { expectedId: id })).toEqual({ errors: [], warnings: [] });
    expect(validateBuild(piece.meta, built, THREE)).toEqual({ errors: [], warnings: [] });
    expect(checkWalkability(piece.meta, built.colliders)).toEqual({ errors: [], warnings: [] });
  });

  it(`keeps bounding box max.y <= ${(expectedH + 0.02).toFixed(2)} (nothing pokes above the ${expectedH.toFixed(1)} m ceiling)`, () => {
    const box = new THREE.Box3().setFromObject(built.group);
    expect(box.max.y).toBeLessThanOrEqual(expectedH + 0.02);
    expect(box.max.y).toBeGreaterThanOrEqual(expectedH - 0.02);
  });

  it('uses #F1F5F9 flat ceiling + LEDs by default and responds to surfaces.ceilingColor while keeping LED panels white', () => {
    const defaultCeil = findMainCeilingPlane(built.group, expectedH);
    expect(defaultCeil).toBeTruthy();
    expect(defaultCeil.material.userData.surface).toBe('ceiling');
    expect(defaultCeil.material.color.getHexString()).toBe('f1f5f9');

    const eff = applyOverride(piece, { surfaces: { ceilingColor: '#E2E8F0' } }, { expectedId: id });
    expect(eff.overrideErrors).toBeUndefined();
    const inst = instantiatePiece(THREE, createRoomCtx(THREE), eff, { id });
    expect(inst.isPlaceholder).toBe(false);
    expect(inst.errors).toEqual([]);

    const overCeil = findMainCeilingPlane(inst.group, expectedH);
    expect(overCeil).toBeTruthy();
    expect(overCeil.material.color.getHexString()).toBe('e2e8f0');

    const leds = inst.group.getObjectByName('ceiling-leds');
    expect(leds).toBeTruthy();
    expect(leds.isMesh).toBe(true);
    expect(leds.material.color.getHexString()).toBe('ffffff');
    expect(leds.material.vertexColors).toBe(true);
    const colAttr = leds.geometry.getAttribute('color');
    expect(colAttr).toBeTruthy();
    expect(colAttr.getX(0)).toBeCloseTo(1, 5);
    expect(colAttr.getY(0)).toBeCloseTo(1, 5);
    expect(colAttr.getZ(0)).toBeCloseTo(1, 5);
  });
});

describe('preserved interior centerpieces vs removed ceiling clutter', () => {
  it('library: bookshelves stay at natural ~3.55 m height (max.y < 3.7), NOT stretched to 5.0 m', async () => {
    const piece = await loadPiece(url('public', 'rooms', 'library.js'), { expectedId: 'library' });
    const built = piece.build(THREE, createRoomCtx(THREE));
    built.group.updateMatrixWorld(true);

    const woodMeshes = [];
    built.group.traverse((o) => {
      if (o.isMesh && o.material?.userData?.surface === 'wood') woodMeshes.push(o);
    });
    expect(woodMeshes.length).toBeGreaterThan(0);
    for (const m of woodMeshes) {
      const box = new THREE.Box3().setFromObject(m);
      expect(box.max.y).toBeGreaterThan(3.4);
      expect(box.max.y).toBeLessThan(3.7);
    }
  });

  it('atrium: removes circular wooden canopy ring & track bulbs near ceiling (y > 4.0)', async () => {
    const piece = await loadPiece(url('public', 'rooms', 'atrium.js'), { expectedId: 'atrium' });
    const built = piece.build(THREE, createRoomCtx(THREE));
    built.group.updateMatrixWorld(true);

    let highTorus = 0;
    let highInstancedBulbs = 0;
    built.group.traverse((o) => {
      if (!o.isMesh) return;
      const box = new THREE.Box3().setFromObject(o);
      if (o.geometry?.type === 'TorusGeometry' && box.max.y > 4.0) highTorus++;
      if (o.isInstancedMesh && o.geometry?.type === 'SphereGeometry' && box.max.y > 4.0) highInstancedBulbs++;
    });
    expect(highTorus).toBe(0);
    expect(highInstancedBulbs).toBe(0);

    // Ray straight up from under old elliptical wood slats (-0.2, 4.2, -5.8) hits only the flat ceiling at y >= 9.99
    const rc = new THREE.Raycaster(new THREE.Vector3(-0.2, 4.2, -5.8), new THREE.Vector3(0, 1, 0));
    const hits = rc.intersectObject(built.group, true).filter(isVisibleMeshHit);
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0].point.y).toBeGreaterThanOrEqual(9.99);
  });

  it('coffee1, auditorium, onehub, admissions: preserve signature interior centerpieces', async () => {
    // coffee1: cylindrical oak canopy & drum (radius > 1.0)
    const coffeePiece = await loadPiece(url('public', 'rooms', 'coffee1.js'), { expectedId: 'coffee1' });
    const coffeeBuilt = coffeePiece.build(THREE, createRoomCtx(THREE));
    coffeeBuilt.group.updateMatrixWorld(true);
    const largeDrums = [];
    coffeeBuilt.group.traverse((o) => {
      if (
        o.isMesh &&
        o.geometry?.type === 'CylinderGeometry' &&
        o.geometry.parameters?.radiusTop > 1.0 &&
        !o.geometry.parameters?.openEnded
      ) {
        largeDrums.push(o);
      }
    });
    expect(largeDrums.length).toBeGreaterThanOrEqual(2);

    // auditorium: stage mesh (with truss) + 6 spotlight cones + animated update
    const audPiece = await loadPiece(url('public', 'rooms', 'auditorium.js'), { expectedId: 'auditorium' });
    const audBuilt = audPiece.build(THREE, createRoomCtx(THREE));
    expect(audBuilt.group.getObjectByName('stage')?.isMesh).toBe(true);
    expect(typeof audBuilt.update).toBe('function');
    let coneCount = 0;
    audBuilt.group.traverse((o) => {
      if (o.isMesh && o.geometry?.type === 'ConeGeometry') coneCount++;
    });
    expect(coneCount).toBe(6);

    // onehub: 12 InstancedMesh globes + animated update
    const hubPiece = await loadPiece(url('public', 'rooms', 'onehub.js'), { expectedId: 'onehub' });
    const hubBuilt = hubPiece.build(THREE, createRoomCtx(THREE));
    expect(typeof hubBuilt.update).toBe('function');
    let globeInstanced = 0;
    hubBuilt.group.traverse((o) => {
      if (o.isInstancedMesh && o.geometry?.type === 'SphereGeometry' && o.count === 12) globeInstanced++;
    });
    expect(globeInstanced).toBeGreaterThanOrEqual(1);

    // admissions: decorative curved beam & pink bows animated in update
    const admPiece = await loadPiece(url('public', 'rooms', 'admissions.js'), { expectedId: 'admissions' });
    const admBuilt = admPiece.build(THREE, createRoomCtx(THREE));
    admBuilt.group.updateMatrixWorld(true);
    expect(typeof admBuilt.update).toBe('function');
    const bows = admBuilt.group.children.filter((o) => o.isMesh && Math.abs(o.position.y - (admPiece.meta.size.h - 0.26)) < 0.05);
    expect(bows).toHaveLength(2);
    admBuilt.update(0.016, 0.7);
    expect(Math.abs(bows[0].rotation.z)).toBeGreaterThan(0);
  });
});

describe('full-floor sky-tightness (zero sky leaks)', () => {
  it.each(FLOOR_IDS)('seed floor %s has 0 missed sky rays across all 2.0 m walkable grid points', async (floorId) => {
    const { assembly } = await assembleSeedFloor(floorId);
    const { testedPoints, missed } = findSkyLeaks(assembly);
    expect(testedPoints).toBeGreaterThan(20);
    expect(missed).toEqual([]);
  });

  it('floor 1 with atrium all 4 walls open has 0 missed sky rays', async () => {
    const { assembly } = await assembleSeedFloor('1', {
      atrium: {
        walls: {
          N: { kind: 'open' },
          E: { kind: 'open' },
          S: { kind: 'open' },
          W: { kind: 'open' },
        },
      },
    });
    const { testedPoints, missed } = findSkyLeaks(assembly);
    expect(testedPoints).toBeGreaterThan(100);
    expect(missed).toEqual([]);
  });
});
