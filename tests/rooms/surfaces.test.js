import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { SURFACE_KINDS, SOFTWARE_GL_RE, surfaceTexture, setSurfaceAnisotropy, setSurfaceQuality, surfaceQuality } from '../../lib/rooms/surfaces.js';
import { applyWorldUVs } from '../../lib/rooms/worldUV.js';

describe('ctx.toon is a PBR material now', () => {
  it('returns a shared MeshStandardMaterial without gradientMap', () => {
    const ctx = createRoomCtx(THREE);
    const a = ctx.toon('#ff0000');
    expect(a).toBeInstanceOf(THREE.MeshStandardMaterial);
    expect(a.gradientMap).toBeUndefined();
    expect(a.metalness).toBe(0);
    expect(a.roughness).toBeGreaterThan(0.5);
    expect(ctx.toon('#ff0000')).toBe(a);
  });
  it('drops toon-only options harmlessly and keeps vertexColors / glass / emissive options', () => {
    const ctx = createRoomCtx(THREE);
    const g = ctx.toon('#9cf', { transparent: true, opacity: 0.4, depthWrite: false, gradientMap: new THREE.Texture() });
    expect(g).toBeInstanceOf(THREE.MeshStandardMaterial);
    expect(g.gradientMap).toBeUndefined();
    expect(g.transparent).toBe(true);
    expect(g.opacity).toBeCloseTo(0.4);
    expect(g.depthWrite).toBe(false);
    expect(ctx.toon('#fff', { vertexColors: true }).vertexColors).toBe(true);
    expect(ctx.toon('#fff', { emissive: '#ff0000' }).emissive.getHexString()).toBe('ff0000');
  });
});

describe('ctx.mat(kind)', () => {
  const kinds = ['floorTile', 'floorWood', 'floorCarpet', 'wallPaint', 'ceiling', 'fabric', 'wood', 'metal', 'glass', 'plastic', 'screen'];
  it('defines every named surface kind', () => {
    for (const k of kinds) expect(SURFACE_KINDS[k], k).toBeTruthy();
  });
  it('returns tuned MeshStandardMaterials for every kind, also in Node without a DOM', () => {
    const ctx = createRoomCtx(THREE);
    for (const k of kinds) {
      const m = ctx.mat(k);
      expect(m, k).toBeInstanceOf(THREE.MeshStandardMaterial);
      expect(m.roughness, k).toBeGreaterThanOrEqual(0);
      expect(m.roughness, k).toBeLessThanOrEqual(1);
    }
    expect(ctx.mat('metal').metalness).toBeGreaterThan(0.5);
    expect(ctx.mat('glass').transparent).toBe(true);
    expect(ctx.mat('glass').depthWrite).toBe(false);
    expect(ctx.mat('glass').roughness).toBeLessThan(0.2);
    expect(ctx.mat('floorCarpet').roughness).toBeGreaterThan(ctx.mat('floorTile').roughness);
  });
  it('ceiling surface uses #F1F5F9 colour and emissive #F1F5F9 @ 0.32 in high quality', () => {
    setSurfaceQuality(null);
    const ctx = createRoomCtx(THREE);
    const ceil = ctx.mat('ceiling');
    expect(ceil).toBeInstanceOf(THREE.MeshStandardMaterial);
    expect(ceil.color.getHexString()).toBe('f1f5f9');
    expect(ceil.emissive.getHexString()).toBe('f1f5f9');
    expect(ceil.emissiveIntensity).toBeCloseTo(0.32, 5);
  });
  it('caches by kind + colour, gives a fresh material when other options are passed', () => {
    const ctx = createRoomCtx(THREE);
    const a = ctx.mat('fabric', { color: '#1d4ed8' });
    expect(ctx.mat('fabric', { color: 0x1d4ed8 })).toBe(a);
    expect(ctx.mat('fabric', { color: '#ff0000' })).not.toBe(a);
    expect(ctx.mat('wood')).not.toBe(a);
    expect(ctx.mat('wood')).toBe(ctx.mat('wood'));
    const glass = ctx.mat('glass', { opacity: 0.2 });
    expect(glass).not.toBe(ctx.mat('glass', { opacity: 0.2 }));
    expect(glass.opacity).toBeCloseTo(0.2);
    expect(ctx.mat('glass').opacity).not.toBeCloseTo(0.2);
    // materials of different ctx are separate (cutaway planes are per piece)
    expect(createRoomCtx(THREE).mat('wood')).not.toBe(ctx.mat('wood'));
  });
  it('uses the kind default colour, or the given colour', () => {
    const ctx = createRoomCtx(THREE);
    expect(ctx.mat('fabric', { color: '#1d4ed8' }).color.getHexString()).toBe(new THREE.Color('#1d4ed8').getHexString());
    expect(ctx.mat('wallPaint').color.getHexString()).toBe(new THREE.Color(ctx.palette.wall).getHexString());
  });
  it('unknown kind throws a clear error', () => {
    expect(() => createRoomCtx(THREE).mat('lava')).toThrow(/lava/);
  });
  it('textured kinds get shared stub textures in Node, repeated per metre and flagged for world UVs', () => {
    const ctx = createRoomCtx(THREE);
    const m = ctx.mat('floorWood');
    expect(m.normalMap).toBeInstanceOf(THREE.Texture);
    expect(m.normalMap.userData.shared).toBe(true);
    expect(m.normalMap.wrapS).toBe(THREE.RepeatWrapping);
    expect(m.normalMap.colorSpace).not.toBe(THREE.SRGBColorSpace);
    expect(m.map.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(m.userData.worldUV).toBe(true);
    expect(m.normalMap.repeat.x).toBeCloseTo(1 / SURFACE_KINDS.floorWood.size);
    // the same image is shared between ctxs (one GPU upload)
    expect(createRoomCtx(THREE).mat('floorWood').normalMap.source).toBe(m.normalMap.source);
    expect(surfaceTexture(THREE, 'wood-floor', 'normal')).toBe(surfaceTexture(THREE, 'wood-floor', 'normal'));
  });
  it('with a canvas map the detail maps follow the map repeat (or opts.repeat), no world UVs', () => {
    const ctx = createRoomCtx(THREE);
    const map = new THREE.Texture();
    map.repeat.set(5, 3);
    const m = ctx.mat('floorTile', { map });
    expect(m.map).toBe(map);
    expect(m.userData.worldUV).toBeFalsy();
    expect(m.normalMap.repeat.x).toBeCloseTo(5);
    expect(m.normalMap.repeat.y).toBeCloseTo(3);
    const c = ctx.mat('floorCarpet', { map, repeat: [12, 8] });
    expect(c.map).toBe(map);
    expect(c.normalMap.repeat.x).toBeCloseTo(12);
  });
  it('anisotropy is applied to the shared textures', () => {
    const t = surfaceTexture(THREE, 'tile', 'normal');
    setSurfaceAnisotropy(8);
    expect(t.anisotropy).toBe(8);
    expect(createRoomCtx(THREE).mat('floorTile').normalMap.anisotropy).toBe(8);
    setSurfaceAnisotropy(1);
  });
});

describe('applyWorldUVs', () => {
  it('maps box faces to metres so a 4 m wall repeats the texture 4 times', () => {
    const ctx = createRoomCtx(THREE);
    const g = new THREE.Group();
    const wall = new THREE.Mesh(new THREE.BoxGeometry(4, 3, 0.2), ctx.mat('wood', { size: 1 }));
    g.add(wall);
    applyWorldUVs(g);
    const uv = wall.geometry.attributes.uv;
    let minU = Infinity;
    let maxU = -Infinity;
    // +Z face (index 4 of BoxGeometry groups): vertices 16..19
    for (let i = 16; i < 20; i++) { minU = Math.min(minU, uv.getX(i)); maxU = Math.max(maxU, uv.getX(i)); }
    expect(maxU - minU).toBeCloseTo(4);
    expect(wall.geometry.userData.worldUV).toBe(true);
  });
  it('leaves geometries alone that also carry a non-world-UV texture, or untextured materials', () => {
    const ctx = createRoomCtx(THREE);
    const g = new THREE.Group();
    const geo = new THREE.BoxGeometry(4, 3, 0.2);
    const before = Array.from(geo.attributes.uv.array);
    g.add(new THREE.Mesh(geo, ctx.mat('wood')));
    g.add(new THREE.Mesh(geo, ctx.toon('#fff', { map: new THREE.Texture() })));
    const plain = new THREE.BoxGeometry(2, 2, 2);
    const plainUV = Array.from(plain.attributes.uv.array);
    g.add(new THREE.Mesh(plain, ctx.toon('#fff')));
    applyWorldUVs(g);
    expect(Array.from(geo.attributes.uv.array)).toEqual(before);
    expect(Array.from(plain.attributes.uv.array)).toEqual(plainUV);
  });
});

describe('low quality (software GL) fallback', () => {
  it('Node defaults to high quality', () => {
    setSurfaceQuality(null);
    expect(surfaceQuality()).toBe('high');
  });
  it('recognises software renderers', () => {
    expect(SOFTWARE_GL_RE.test('ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)')).toBe(true);
    expect(SOFTWARE_GL_RE.test('llvmpipe (LLVM 15.0.7, 256 bits)')).toBe(true);
    expect(SOFTWARE_GL_RE.test('ANGLE (NVIDIA, NVIDIA GeForce RTX 5060 Ti Direct3D11 vs_5_0 ps_5_0, D3D11)')).toBe(false);
    expect(SOFTWARE_GL_RE.test('ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11)')).toBe(false);
  });
  it('low quality gives Lambert materials that keep colour, maps, glass and vertex colours', () => {
    setSurfaceQuality('low');
    try {
      const ctx = createRoomCtx(THREE);
      const a = ctx.toon('#ff0000');
      expect(a).toBeInstanceOf(THREE.MeshLambertMaterial);
      expect(a.color.getHexString()).toBe('ff0000');
      const glass = ctx.mat('glass', { opacity: 0.3 });
      expect(glass).toBeInstanceOf(THREE.MeshLambertMaterial);
      expect(glass.transparent).toBe(true);
      expect(glass.depthWrite).toBe(false);
      expect(ctx.mat('fabric', { color: '#fff', vertexColors: true }).vertexColors).toBe(true);
      const map = new THREE.Texture();
      expect(ctx.mat('floorTile', { map }).map).toBe(map);
      expect(ctx.mat('wood').normalMap).toBeFalsy();
      // ảnh màu của loại vẫn giữ (sàn gỗ không thành trắng trơn), uv theo mét
      expect(ctx.mat('floorWood').map).toBeTruthy();
      expect(ctx.mat('floorWood').userData.worldUV).toBe(true);
      const ceil = ctx.mat('ceiling');
      expect(ceil).toBeInstanceOf(THREE.MeshLambertMaterial);
      expect(ceil.color.getHexString()).toBe('f1f5f9');
      expect(ceil.emissive.getHexString()).toBe('f1f5f9');
      expect(ceil.emissiveIntensity).toBeCloseTo(0.32, 5);
    } finally {
      setSurfaceQuality(null);
    }
  });
});
