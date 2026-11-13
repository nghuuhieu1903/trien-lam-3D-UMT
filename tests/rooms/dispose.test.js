import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { disposeTree } from '../../lib/rooms/dispose.js';
import { disposeGroup } from '../../lib/admin/pieceLoad.js';

function counted(tex) {
  let n = 0;
  tex.addEventListener('dispose', () => { n++; });
  return () => n;
}

describe('disposeTree / disposeGroup', () => {
  for (const [name, fn] of [['disposeTree', disposeTree], ['disposeGroup', disposeGroup]]) {
    it(`${name} keeps shared surface textures and disposes per-piece canvas maps`, () => {
      const ctx = createRoomCtx(THREE);
      const wood = ctx.mat('floorWood'); // map + normalMap dùng chung
      const sharedMap = counted(wood.map);
      const sharedNormal = counted(wood.normalMap);
      const canvasMap = new THREE.CanvasTexture(ctx.createCanvas(8, 8));
      const own = counted(canvasMap);
      const emissiveMap = new THREE.Texture();
      const ownEmissive = counted(emissiveMap);
      const sign = ctx.toon('#fff', { map: canvasMap, emissiveMap });
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), wood));
      g.add(new THREE.Mesh(new THREE.PlaneGeometry(1, 1), sign));
      fn(g);
      expect(sharedMap()).toBe(0);
      expect(sharedNormal()).toBe(0);
      expect(own()).toBe(1);
      expect(ownEmissive()).toBe(1);
    });
  }
});
