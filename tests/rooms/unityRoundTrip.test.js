import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { listUnityRoomOverrides } from '../../lib/server/unityRooms.js';
import { fetchUnityOverrides, resolveUnityPieceOverride } from '../../lib/rooms/loader.js';
import * as THREE from 'three';
import { normalizeUnityGlbScene, loadUnityExteriorGlb, EXTERIOR_MAX_TRIANGLES, setExteriorOverheadCutaway } from '../../lib/rooms/unityGlb.js';

describe('Unity Round-Trip Cycle 1: Override scanning, stray filtering, and exterior catalog', () => {
  it('places valid room/shell/exterior .glb files in their buckets and flags stray misnamed .glb in ignored', async () => {
    const tmpRoot = mkdtempSync(path.join(tmpdir(), 'umt-unity-scan-'));
    try {
      mkdirSync(path.join(tmpRoot, 'rooms'), { recursive: true });
      mkdirSync(path.join(tmpRoot, 'floors', '2'), { recursive: true });
      mkdirSync(path.join(tmpRoot, 'models', 'rooms'), { recursive: true });
      mkdirSync(path.join(tmpRoot, 'models', 'shells'), { recursive: true });
      mkdirSync(path.join(tmpRoot, 'models', 'exterior'), { recursive: true });

      writeFileSync(path.join(tmpRoot, 'rooms', 'coffee1.js'), 'export const meta = {};');
      writeFileSync(path.join(tmpRoot, 'floors', '2', 'shell.js'), 'export const meta = {};');

      writeFileSync(path.join(tmpRoot, 'models', 'rooms', 'coffee1.glb'), 'valid-coffee');
      writeFileSync(path.join(tmpRoot, 'models', 'rooms', 'Mesh_4.glb'), 'stray-mesh');
      writeFileSync(path.join(tmpRoot, 'models', 'shells', '2.glb'), 'valid-shell-2');
      writeFileSync(path.join(tmpRoot, 'models', 'shells', '99.glb'), 'stray-shell');
      writeFileSync(path.join(tmpRoot, 'models', 'exterior', 'umt-campus-exterior.glb'), 'valid-exterior');

      const res = await listUnityRoomOverrides(tmpRoot);

      expect(res.overrides.coffee1).toBeTruthy();
      expect(res.overrides.coffee1.url).toMatch(/^\/models\/rooms\/coffee1\.glb\?v=/);
      expect(res.overrides.Mesh_4).toBeUndefined();

      expect(res.shellOverrides['2']).toBeTruthy();
      expect(res.shellOverrides['99']).toBeUndefined();

      expect(res.exteriorOverrides['umt-campus-exterior']).toBeTruthy();
      expect(res.exteriorOverrides['umt-campus-exterior'].url).toMatch(/^\/models\/exterior\/umt-campus-exterior\.glb\?v=/);

      expect(Array.isArray(res.ignored)).toBe(true);
      expect(res.ignored.map((item) => item.id).sort()).toEqual(['99', 'Mesh_4']);
    } finally {
      rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it('fetchUnityOverrides returns { rooms, shells, exterior, ignored } from /api/unity-rooms response', async () => {
    const mockFetch = async () => ({
      ok: true,
      json: async () => ({
        overrides: { coffee1: { id: 'coffee1', url: '/models/rooms/coffee1.glb?v=1' } },
        shellOverrides: { '2': { id: '2', url: '/models/shells/2.glb?v=1' } },
        exteriorOverrides: { 'umt-campus-exterior': { id: 'umt-campus-exterior', url: '/models/exterior/umt-campus-exterior.glb?v=1' } },
        ignored: [{ kind: 'room', id: 'Mesh_4', file: 'public/models/rooms/Mesh_4.glb', reason: 'no matching room' }],
      }),
    });

    const out = await fetchUnityOverrides(mockFetch);
    expect(out.rooms.coffee1.url).toContain('/models/rooms/coffee1.glb');
    expect(out.shells['2'].url).toContain('/models/shells/2.glb');
    expect(out.exterior['umt-campus-exterior'].url).toContain('/models/exterior/umt-campus-exterior.glb');
    expect(out.ignored).toHaveLength(1);
    expect(out.ignored[0].id).toBe('Mesh_4');
  });
});

describe('Unity Round-Trip Cycle 2: Multi-child elevated Y snapping & loadUnityExteriorGlb', () => {
  it('snaps multi-child Unity room exports sitting at Y = 10m down to floor Y = 0', () => {
    const gltfScene = new THREE.Group();
    const partA = new THREE.Mesh(new THREE.BoxGeometry(4, 0.2, 4), new THREE.MeshStandardMaterial());
    partA.position.set(0, 10.1, 0);
    const partB = new THREE.Mesh(new THREE.BoxGeometry(1, 2, 1), new THREE.MeshStandardMaterial());
    partB.position.set(1, 11.0, 0);
    gltfScene.add(partA, partB);

    const out = normalizeUnityGlbScene(THREE, gltfScene, { id: 'studio', frames: [] }, []);
    const box = new THREE.Box3().setFromObject(out.group);
    expect(box.min.y).toBeGreaterThanOrEqual(-0.1);
    expect(box.min.y).toBeLessThanOrEqual(0.1);
  });

  it('loadUnityExteriorGlb accepts /models/exterior/*.glb (< 150k tris), strips stray cameras/lights, and rejects invalid URLs or oversized meshes', async () => {
    expect(EXTERIOR_MAX_TRIANGLES).toBe(150000);

    const badUrl = await loadUnityExteriorGlb(THREE, '/models/rooms/coffee1.glb');
    expect(badUrl.ok).toBe(false);

    const extGroup = new THREE.Group();
    extGroup.position.set(5, 3, -2);
    const body = new THREE.Mesh(new THREE.BoxGeometry(10, 5, 10), new THREE.MeshStandardMaterial());
    const cam = new THREE.PerspectiveCamera();
    const dirLight = new THREE.DirectionalLight();
    const ptLight = new THREE.PointLight();
    extGroup.add(body, cam, dirLight, ptLight);

    const gltfScene = new THREE.Group();
    gltfScene.add(extGroup);

    class MockLoader {
      async loadAsync() {
        return { scene: gltfScene };
      }
    }

    const okRes = await loadUnityExteriorGlb(THREE, '/models/exterior/umt-campus-exterior.glb', {
      GLTFLoader: MockLoader,
      MeshoptDecoder: null,
    });
    expect(okRes.ok).toBe(true);
    expect(okRes.triangles).toBeGreaterThan(0);

    let hasCamera = false;
    let hasDirLight = false;
    okRes.group.traverse((o) => {
      if (o.isCamera) hasCamera = true;
      if (o.isDirectionalLight) hasDirLight = true;
    });
    expect(hasCamera).toBe(false);
    expect(hasDirLight).toBe(false);
    expect(extGroup.position.length()).toBeCloseTo(0, 4);

    // Oversized mesh >= 150,000 tris rejected
    const hugeScene = new THREE.Group();
    const hugeMesh = new THREE.Mesh(new THREE.SphereGeometry(2, 400, 200), new THREE.MeshBasicMaterial());
    hugeScene.add(hugeMesh);
    class HugeLoader {
      async loadAsync() {
        return { scene: hugeScene };
      }
    }
    const tooBig = await loadUnityExteriorGlb(THREE, '/models/exterior/huge.glb', {
      GLTFLoader: HugeLoader,
      MeshoptDecoder: null,
    });
    expect(tooBig.ok).toBe(false);
  });
});

describe('Unity Round-Trip Cycle 3: resolveUnityPieceOverride & exterior cutaway visibility', () => {
  it('resolveUnityPieceOverride resolves room overrides and normalized shell overrides (floor2 or 2)', () => {
    const ov = {
      rooms: { coffee1: { id: 'coffee1', url: '/models/rooms/coffee1.glb?v=1' } },
      shells: { '2': { id: '2', url: '/models/shells/2.glb?v=2' } },
      exterior: {},
      ignored: [],
    };
    expect(resolveUnityPieceOverride(ov, { id: 'coffee1', isShell: false })?.url).toBe('/models/rooms/coffee1.glb?v=1');
    expect(resolveUnityPieceOverride(ov, { id: '2', isShell: true })?.url).toBe('/models/shells/2.glb?v=2');
    expect(resolveUnityPieceOverride(ov, { id: 'floor2', isShell: true })?.url).toBe('/models/shells/2.glb?v=2');
    expect(resolveUnityPieceOverride(ov, { id: 'unknown', isShell: false })).toBeNull();
  });

  it('setExteriorOverheadCutaway hides upper tower groups overhead while keeping podium and front gate visible', () => {
    const ext = new THREE.Group();
    const podium = new THREE.Group(); podium.name = 'Podium_Floor1_Facade';
    const gate = new THREE.Group(); gate.name = 'Campus_Entrance_Wall';
    const f2 = new THREE.Group(); f2.name = 'Tower_Facade_F2';
    const stair = new THREE.Group(); stair.name = 'Tower_StairCore_NW';
    const service = new THREE.Group(); service.name = 'Tower_ServiceCore_SE';
    const crown = new THREE.Group(); crown.name = 'Rooftop_UMT_Crown';
    const garden = new THREE.Group(); garden.name = 'Podium_Hanging_Garden';
    ext.add(podium, gate, f2, stair, service, crown, garden);

    setExteriorOverheadCutaway(ext, true);
    expect(podium.visible).toBe(true);
    expect(gate.visible).toBe(true);
    expect(garden.visible).toBe(true);
    expect(f2.visible).toBe(false);
    expect(stair.visible).toBe(false);
    expect(service.visible).toBe(false);
    expect(crown.visible).toBe(false);

    setExteriorOverheadCutaway(ext, false);
    expect(f2.visible).toBe(true);
    expect(stair.visible).toBe(true);
    expect(crown.visible).toBe(true);
  });
});
