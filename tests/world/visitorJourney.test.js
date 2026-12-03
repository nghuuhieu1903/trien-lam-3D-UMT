import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { loadPiece, instantiatePiece, withUnityGlbOverride } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { validateBuild } from '../../lib/rooms/contract.js';
import { disposeTree } from '../../lib/rooms/dispose.js';
import { loadUnityExteriorGlb, normalizeUnityGlbScene } from '../../lib/rooms/unityGlb.js';
import { assembleFloor } from '../../lib/world/assembleFloor.js';
import { applyCutaway, floorCuts } from '../../lib/world/cutaway.js';
import { createElevatorMachine } from '../../lib/world/elevator.js';
import { seatView } from '../../lib/world/seats.js';
import { FIRST_PERSON, THIRD_PERSON, cameraMode, playerVisible, toggleViewMode } from '../../lib/world/viewMode.js';
import { listUnityRoomOverrides } from '../../lib/server/unityRooms.js';
import { TOUR_DATA, resolveTourData } from '../../data/tourData.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
const seedLayout = JSON.parse(fs.readFileSync(new URL('../../storage-seed/data/layout.json', import.meta.url), 'utf8'));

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

describe('Role 1 — Visitor Tour Journey (Floors 1, 2, 3, 9 + live coffee1.glb + Elevator + 360 + Seats)', () => {
  it('walks Floor 1 seamlessly with live Unity-edited coffee1.glb, zero sky leaks, full cutaway, and inward CMS frames', async () => {
    const fl = seedLayout.floors['1'];
    const ctx = { ...createRoomCtx(THREE), shellScale: fl.shellScale };
    const shellPiece = await loadPiece(url('public', 'floors', '1', 'shell.js'), { isShell: true });
    const shell = instantiatePiece(THREE, ctx, shellPiece, { id: '1' });

    const rooms = {};
    for (const pl of fl.rooms) {
      let piece = await loadPiece(url('public', 'rooms', `${pl.id}.js`), { expectedId: pl.id });
      if (pl.id === 'coffee1' && fs.existsSync(path.resolve('public/models/rooms/coffee1.glb'))) {
        piece = await withUnityGlbOverride(THREE, piece, '/models/rooms/coffee1.glb', {
          GLTFLoader: parseGlbBufferLoader(path.resolve('public/models/rooms/coffee1.glb')),
          MeshoptDecoder: null,
        });
        expect(piece.isUnityGlb).toBe(true);
      }
      rooms[pl.id] = instantiatePiece(THREE, { ...createRoomCtx(THREE), shellScale: fl.shellScale }, piece, { id: pl.id });
    }

    const a = assembleFloor(THREE, ctx, { floorId: '1', shell, rooms, floorLayout: fl });
    a.group.updateMatrixWorld(true);
    expect(a.issues).toEqual([]);
    expect(a.placeholderRooms).toEqual([]);
    expect(a.frames.length).toBe(67);

    // Check 0 sky leaks inside coffee1
    const rc = new THREE.Raycaster();
    rc.camera = new THREE.PerspectiveCamera();
    rc.camera.updateMatrixWorld(true);
    const coffeePl = fl.rooms.find((r) => r.id === 'coffee1');
    const tRad = (coffeePl.rot * Math.PI) / 180;
    let missed = 0;
    for (let lx = -6; lx <= 6; lx += 3) {
      for (let lz = -5; lz <= 5; lz += 3) {
        const wx = coffeePl.x + lx * Math.cos(tRad) - lz * Math.sin(tRad);
        const wz = coffeePl.z + lx * Math.sin(tRad) + lz * Math.cos(tRad);
        rc.set(new THREE.Vector3(wx, 1.6, wz), new THREE.Vector3(0, 1, 0));
        const hits = rc.intersectObject(a.group, true).filter((h) => h.object?.isMesh && h.object.visible);
        if (hits.length === 0) missed++;
      }
    }
    expect(missed).toBe(0);

    // Check cutaway clips all coffee1 meshes and frames face inward
    const cuts = floorCuts({ shell, rooms, floorLayout: fl });
    const coffeeCut = cuts.find((c) => c.key === 'coffee1');
    const plane = new THREE.Plane(new THREE.Vector3(0, -1, 0), coffeeCut.height);
    applyCutaway(rooms.coffee1.group, plane, new WeakMap());
    rooms.coffee1.group.traverse((o) => {
      if (!o.isMesh || !o.material) return;
      for (const m of [].concat(o.material)) {
        expect(m.clippingPlanes?.[0]).toBe(plane);
      }
    });

    const center = new THREE.Vector3(coffeePl.x, 1.7, coffeePl.z);
    for (const f of a.frames.filter((fr) => fr.key === 'coffee1')) {
      const normal = new THREE.Vector3(0, 0, 1).applyQuaternion(f.mesh.getWorldQuaternion(new THREE.Quaternion())).normalize();
      const toCenter = center.clone().sub(new THREE.Vector3(f.world.x, f.world.y, f.world.z)).normalize();
      expect(normal.dot(toCenter)).toBeGreaterThan(0.5);
    }

    disposeTree(a.group);
  });

  it('loads Floors 2, 3, and 9 cleanly with valid frames, auditorium seating, elevator states, 1st/3rd person view, and 360 nodes', async () => {
    const expectedFrames = { '2': 70, '3': 32, '9': 33 };
    for (const fid of ['2', '3', '9']) {
      const fl = seedLayout.floors[fid];
      const ctx = { ...createRoomCtx(THREE), shellScale: fl.shellScale };
      const shellPiece = await loadPiece(url('public', 'floors', fid, 'shell.js'), { isShell: true });
      const shell = instantiatePiece(THREE, ctx, shellPiece, { id: fid });
      const rooms = {};
      for (const pl of fl.rooms) {
        const piece = await loadPiece(url('public', 'rooms', `${pl.id}.js`), { expectedId: pl.id });
        rooms[pl.id] = instantiatePiece(THREE, { ...createRoomCtx(THREE), shellScale: fl.shellScale }, piece, { id: pl.id });
      }
      const a = assembleFloor(THREE, ctx, { floorId: fid, shell, rooms, floorLayout: fl });
      expect(a.issues).toEqual([]);
      expect(a.placeholderRooms).toEqual([]);
      expect(a.frames.length).toBe(expectedFrames[fid]);
      expect(a.elevators).toHaveLength(1);

      if (fid === '9') {
        expect(a.seats.length).toBe(24);
        const view = seatView(a.seats[0].world);
        expect(Number.isFinite(view.eye.x)).toBe(true);
        expect(Number.isFinite(view.dir.x)).toBe(true);
      }
      disposeTree(a.group);
    }

    // Elevator ride & view modes & 360 panorama data
    const elev = createElevatorMachine();
    elev.update(1.0, { inside: true, near: true });
    elev.update(1.0, { inside: true, near: true });
    elev.select('9');
    expect(elev.target).toBe('9');
    expect(toggleViewMode(THIRD_PERSON)).toBe(FIRST_PERSON);
    expect(playerVisible(cameraMode({ mode: FIRST_PERSON }))).toBe(false);
    expect(playerVisible(cameraMode({ mode: THIRD_PERSON }))).toBe(true);

    const tour360 = resolveTourData(TOUR_DATA);
    expect(tour360.nodes.length).toBeGreaterThan(5);
  });
});

describe('Role 2 — 3D Designer Unity <-> Web Round-Trip', () => {
  it('filters stray Mesh_4.glb from active room overrides on real public/', async () => {
    const res = await listUnityRoomOverrides(path.resolve('public'));
    expect(res.overrides.coffee1).toBeTruthy();
    expect(res.overrides.Mesh_4).toBeUndefined();
    if (fs.existsSync(path.resolve('public/models/rooms/Mesh_4.glb'))) {
      expect(res.ignored.some((i) => i.id === 'Mesh_4')).toBe(true);
    }
  });

  const hasUnityExport = fs.existsSync(path.resolve('unity-export/rooms/coffee1.glb'));
  it.skipIf(!hasUnityExport)('round-trips all 11 split rooms, 4 shells, and 9-story exterior back to Web with 0 errors and 0 warnings', async () => {
    const roomIds = ['admissions', 'atrium', 'auditorium', 'coffee1', 'imac', 'libhall', 'library', 'lobby1', 'onehub', 'studio', 'winlab'];
    for (const id of roomIds) {
      const piece = await loadPiece(url('public', 'rooms', `${id}.js`), { expectedId: id });
      const filePath = path.resolve(`unity-export/rooms/${id}.glb`);
      const overridden = await withUnityGlbOverride(THREE, piece, `/models/rooms/${id}.glb`, {
        GLTFLoader: parseGlbBufferLoader(filePath),
        MeshoptDecoder: null,
      });
      expect(overridden.isUnityGlb, id).toBe(true);
      const built = overridden.build(THREE, createRoomCtx(THREE));
      const v = validateBuild(piece.meta, built, THREE);
      expect(v.errors, id).toEqual([]);
      expect(v.warnings, id).toEqual([]);
      disposeTree(built.group);
    }

    for (const fid of ['1', '2', '3', '9']) {
      const piece = await loadPiece(url('public', 'floors', fid, 'shell.js'), { isShell: true });
      const filePath = path.resolve(`unity-export/shells/floor-${fid}-shell.glb`);
      const scale = seedLayout.floors[fid].shellScale ?? 1;
      const overridden = await withUnityGlbOverride(THREE, piece, `/models/shells/${fid}.glb`, {
        allowShell: true,
        shellScale: scale,
        GLTFLoader: parseGlbBufferLoader(filePath),
        MeshoptDecoder: null,
      });
      expect(overridden.isUnityGlb, `shell-${fid}`).toBe(true);
      const built = overridden.build(THREE, { ...createRoomCtx(THREE), shellScale: scale });
      const v = validateBuild(piece.meta, built, THREE);
      expect(v.errors, `shell-${fid}`).toEqual([]);
      expect(v.warnings, `shell-${fid}`).toEqual([]);
      disposeTree(built.group);
    }

    const extPath = path.resolve('unity-export/exterior/umt-campus-exterior.glb');
    if (fs.existsSync(extPath)) {
      const extRes = await loadUnityExteriorGlb(THREE, '/models/exterior/umt-campus-exterior.glb', {
        GLTFLoader: parseGlbBufferLoader(extPath),
        MeshoptDecoder: null,
      });
      expect(extRes.ok).toBe(true);
      expect(extRes.triangles).toBeLessThan(150000);
      disposeTree(extRes.group);
    }

    // Verify normalizeUnityGlbScene handles empty metadata safely
    const g = new THREE.Group();
    g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial()));
    const n = normalizeUnityGlbScene(THREE, g, { id: 'test', frames: [] }, []);
    disposeTree(n.group);
  });
});
