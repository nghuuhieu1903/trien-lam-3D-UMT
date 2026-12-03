import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadPiece, instantiatePiece, applyOverride } from '../../lib/rooms/loader.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';

const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);

describe('Standee & dynamic frame support across floor shells and rooms', () => {
  const ctx = createRoomCtx(THREE);

  it('Floor 1 shell supports wall frames and standee frames via override', async () => {
    const rawPiece = await loadPiece(url('public', 'floors', '1', 'shell.js'), { isShell: true });
    expect(rawPiece.ok).toBe(true);

    const override = {
      frames: [
        ...rawPiece.meta.frames,
        { id: 'f1_custom_wall', x: 5, z: 5, rot: 0, y: 1.7, w: 1.2, h: 1.0, kind: 'wall' },
        { id: 'f1_custom_standee', x: 2, z: 2, rot: 45, y: 1.3, w: 0.8, h: 2.0, kind: 'standee' },
      ],
    };

    const piece = applyOverride(rawPiece, override, { isShell: true });
    const built = instantiatePiece(THREE, ctx, piece, { id: 'floor1' });

    expect(built.isPlaceholder).toBe(false);
    expect(built.errors).toEqual([]);

    const wallMesh = built.group.getObjectByName('frame:f1_custom_wall');
    expect(wallMesh).toBeTruthy();
    expect(wallMesh.isMesh).toBe(true);

    const standeeMesh = built.group.getObjectByName('frame:f1_custom_standee');
    expect(standeeMesh).toBeTruthy();
    expect(standeeMesh.isMesh).toBe(true);

    const standeeCollider = built.colliders.find(
      (c) => Math.abs(c.x - 2) < 1e-4 && Math.abs(c.z - 2) < 1e-4 && Math.abs(c.w - 1.0) < 1e-4,
    );
    expect(standeeCollider).toBeTruthy();
    expect(standeeCollider.d).toBe(0.45);
    expect(standeeCollider.rot).toBe(45);
  });

  it('Floor 2 shell supports adding wall and standee frames via override', async () => {
    const rawPiece = await loadPiece(url('public', 'floors', '2', 'shell.js'), { isShell: true });
    expect(rawPiece.ok).toBe(true);

    const override = {
      frames: [
        ...rawPiece.meta.frames,
        { id: 'f2_new_wall', x: 0, z: -10, rot: 0, y: 1.7, w: 1.0, h: 1.4, kind: 'wall' },
        { id: 'f2_new_standee', x: 1, z: 1, rot: 90, y: 1.3, w: 0.8, h: 2.0, kind: 'standee' },
      ],
    };

    const piece = applyOverride(rawPiece, override, { isShell: true });
    const built = instantiatePiece(THREE, ctx, piece, { id: 'floor2' });

    expect(built.isPlaceholder).toBe(false);
    expect(built.errors).toEqual([]);

    expect(built.group.getObjectByName('frame:f2_new_wall')?.isMesh).toBe(true);
    expect(built.group.getObjectByName('frame:f2_new_standee')?.isMesh).toBe(true);

    const standeeCollider = built.colliders.find(
      (c) => Math.abs(c.x - 1) < 1e-4 && Math.abs(c.z - 1) < 1e-4,
    );
    expect(standeeCollider).toBeTruthy();
    expect(standeeCollider.w).toBe(1.0);
    expect(standeeCollider.d).toBe(0.45);
  });

  it('Floor 3 shell builds wall frames and standees when added via override', async () => {
    const rawPiece = await loadPiece(url('public', 'floors', '3', 'shell.js'), { isShell: true });
    expect(rawPiece.ok).toBe(true);
    expect(rawPiece.meta.frames.length).toBe(0);

    const override = {
      frames: [
        { id: 'f3_wall_1', x: 2, z: 0, rot: 0, y: 1.7, w: 1.0, h: 1.4, kind: 'wall' },
        { id: 'f3_standee_1', x: 3, z: 1, rot: 180, y: 1.3, w: 0.8, h: 2.0, kind: 'standee' },
      ],
    };

    const piece = applyOverride(rawPiece, override, { isShell: true });
    const built = instantiatePiece(THREE, ctx, piece, { id: 'floor3' });

    expect(built.isPlaceholder).toBe(false);
    expect(built.errors).toEqual([]);

    expect(built.group.getObjectByName('frame:f3_wall_1')?.isMesh).toBe(true);
    expect(built.group.getObjectByName('frame:f3_standee_1')?.isMesh).toBe(true);

    const standeeCollider = built.colliders.find(
      (c) => Math.abs(c.x - 3) < 1e-4 && Math.abs(c.z - 1) < 1e-4,
    );
    expect(standeeCollider).toBeTruthy();
    expect(standeeCollider.w).toBe(1.0);
    expect(standeeCollider.d).toBe(0.45);
  });

  it('Floor 9 shell builds added standees alongside wall frames', async () => {
    const rawPiece = await loadPiece(url('public', 'floors', '9', 'shell.js'), { isShell: true });
    expect(rawPiece.ok).toBe(true);

    const override = {
      frames: [
        ...rawPiece.meta.frames,
        { id: 'f9_standee_1', x: 2, z: -5, rot: 0, y: 1.3, w: 0.8, h: 2.0, kind: 'standee' },
      ],
    };

    const piece = applyOverride(rawPiece, override, { isShell: true });
    const built = instantiatePiece(THREE, ctx, piece, { id: 'floor9' });

    expect(built.isPlaceholder).toBe(false);
    expect(built.errors).toEqual([]);

    expect(built.group.getObjectByName('frame:f9_standee_1')?.isMesh).toBe(true);
    const standeeCollider = built.colliders.find(
      (c) => Math.abs(c.x - 2) < 1e-4 && Math.abs(c.z - -5) < 1e-4,
    );
    expect(standeeCollider).toBeTruthy();
    expect(standeeCollider.w).toBe(1.0);
  });

  it('Room lobby1 builds standees and registers colliders via override', async () => {
    const rawPiece = await loadPiece(url('public', 'rooms', 'lobby1.js'), { expectedId: 'lobby1' });
    expect(rawPiece.ok).toBe(true);

    const baseCollidersCount = (rawPiece.build(THREE, ctx).colliders || []).length;

    const override = {
      frames: [
        ...rawPiece.meta.frames,
        { id: 'lobby_standee_1', kind: 'standee', x: 0, z: 0, rot: 90, w: 0.8, h: 2.0 },
      ],
    };

    const piece = applyOverride(rawPiece, override, { expectedId: 'lobby1' });
    const built = instantiatePiece(THREE, ctx, piece, { id: 'lobby1' });

    expect(built.isPlaceholder).toBe(false);
    expect(built.errors).toEqual([]);

    const standeeMesh = built.group.getObjectByName('frame:lobby_standee_1');
    expect(standeeMesh).toBeTruthy();
    expect(standeeMesh.isMesh).toBe(true);

    const standeeCollider = built.colliders.find(
      (c) => Math.abs(c.x - 0) < 1e-4 && Math.abs(c.z - 0) < 1e-4 && Math.abs(c.w - 1.0) < 1e-4,
    );
    expect(standeeCollider).toBeTruthy();
    expect(standeeCollider.d).toBe(0.45);
    expect(standeeCollider.rot).toBe(90);
    expect(built.colliders.length).toBe(baseCollidersCount + 1);
  });
});
