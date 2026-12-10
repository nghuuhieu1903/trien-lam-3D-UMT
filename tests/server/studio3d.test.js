import { mkdtemp, mkdir, readFile, realpath, rm, stat, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import sharp from 'sharp';
import * as THREE from 'three';
import { afterEach, describe, expect, it } from 'vitest';
import { createRoomCtx } from '../../lib/rooms/ctx.js';
import { checkWalkability, validateBuild, validateMeta } from '../../lib/rooms/contract.js';
import { disposeTree } from '../../lib/rooms/dispose.js';
import { sliceEquirectBufferToCubemap } from '../../lib/server/equirectSlicer.js';
import { generateRoomModuleSource, normalizeStudioRoomSpec } from '../../lib/server/roomGenerator.js';
import { listBlueprintJobs, saveBlueprintJob, writeUnitySyncBundle } from '../../lib/server/studio3d.js';

const tempDirs = [];

async function makeTempDir(prefix = 'studio3d-test-') {
  const dir = await realpath(await mkdtemp(path.join(os.tmpdir(), prefix)));
  tempDirs.push(dir);
  return dir;
}

async function makeTestEquirectBuffer(w, h) {
  const raw = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const lon = ((x + 0.5) / w) * 2 - 1; // -1..1
      if (lon < -0.5) {
        raw[idx] = 20; raw[idx + 1] = 80; raw[idx + 2] = 220; raw[idx + 3] = 255;
      } else if (lon < 0) {
        raw[idx] = 220; raw[idx + 1] = 40; raw[idx + 2] = 40; raw[idx + 3] = 255;
      } else if (lon < 0.5) {
        raw[idx] = 40; raw[idx + 1] = 190; raw[idx + 2] = 60; raw[idx + 3] = 255;
      } else {
        raw[idx] = 235; raw[idx + 1] = 210; raw[idx + 2] = 30; raw[idx + 3] = 255;
      }
    }
  }
  return sharp(raw, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
}

afterEach(async () => {
  while (tempDirs.length) {
    const dir = tempDirs.pop();
    await rm(dir, { recursive: true, force: true });
  }
});

describe('lib/server/equirectSlicer.js', () => {
  it('cắt buffer ảnh 360° 512x256 ra đủ 6 mặt cubemap + thumb.jpg và xử lý --pad cho ảnh sai tỉ lệ', async () => {
    const dir = await makeTempDir();
    const out1 = path.join(dir, 'ok-2to1');
    const buf2to1 = await makeTestEquirectBuffer(512, 256);
    const res1 = await sliceEquirectBufferToCubemap(buf2to1, out1, { faceSize: 128 });
    expect(res1.padded).toBe(false);
    expect(res1.files).toEqual([
      'pano_f.jpg', 'pano_r.jpg', 'pano_b.jpg', 'pano_l.jpg', 'pano_u.jpg', 'pano_d.jpg', 'thumb.jpg',
    ]);
    for (const f of res1.files) {
      const st = await stat(path.join(out1, f));
      expect(st.size).toBeGreaterThan(200);
    }

    const bufPhone = await makeTestEquirectBuffer(400, 120);
    await expect(
      sliceEquirectBufferToCubemap(bufPhone, path.join(dir, 'fail-ratio'), { faceSize: 128, pad: false }),
    ).rejects.toThrow(/2:1/);

    const outPad = path.join(dir, 'ok-pad');
    const resPad = await sliceEquirectBufferToCubemap(bufPhone, outPad, { faceSize: 128, pad: true });
    expect(resPad.padded).toBe(true);
    expect(resPad.files).toHaveLength(7);
  });
});

describe('lib/server/roomGenerator.js', () => {
  it('sinh module phòng 3D hợp chuẩn Vanilla Three.js đạt 0 lỗi, 0 cảnh báo trên mọi hướng cửa', async () => {
    const dir = await makeTempDir();
    const libDir = path.join(dir, '_lib');
    await mkdir(libDir, { recursive: true });
    const kitSrc = await readFile(
      path.join(process.cwd(), 'public', 'rooms', '_lib', 'umt-kit.js'),
      'utf8',
    );
    await writeFile(path.join(libDir, 'umt-kit.js'), kitSrc, 'utf8');

    for (const doorWall of ['S', 'N', 'E', 'W']) {
      const spec = normalizeStudioRoomSpec({
        roomId: `studio-room-${doorWall.toLowerCase()}`,
        roomName: `Phòng Mẫu ${doorWall}`,
        w: 12,
        d: 9,
        h: 4.0,
        doorWall,
        theme: doorWall === 'N' ? 'go-am' : doorWall === 'E' ? 'cong-nghe' : 'sang-hien-dai',
        targetNode360: `pano-${doorWall.toLowerCase()}`,
      });
      const code = generateRoomModuleSource(spec, { kitImportPath: './_lib/umt-kit.js' });
      expect(code).not.toMatch(/import\s+.*['"]three['"]/);

      const modFile = path.join(dir, `${spec.roomId}.js`);
      await writeFile(modFile, code, 'utf8');
      const mod = await import(/* @vite-ignore */ `${pathToFileURL(modFile).href}?t=${Date.now()}`);

      const metaCheck = validateMeta(mod.meta, 'room');
      expect(metaCheck.errors).toEqual([]);
      expect(metaCheck.warnings).toEqual([]);

      const ctx = createRoomCtx(THREE);
      const built = mod.build(THREE, ctx);
      const buildCheck = validateBuild(mod.meta, built, THREE);
      const walkCheck = checkWalkability(mod.meta, built.colliders);
      expect(buildCheck.errors).toEqual([]);
      expect(buildCheck.warnings).toEqual([]);
      expect(walkCheck.errors).toEqual([]);
      expect(walkCheck.warnings).toEqual([]);
      expect(built.group.getObjectByName('zone-group:standee-1')).toBeTruthy();
      expect(built.group.getObjectByName('frame:standee-1')).toBeTruthy();
      expect(mod.meta.points[0].targetNode360).toBe(`pano-${doorWall.toLowerCase()}`);

      disposeTree(built.group);
    }
  });

  it('từ chối roomId nguy hiểm hoặc trùng tên hệ thống (_sample, ../hack)', () => {
    expect(() => normalizeStudioRoomSpec({ roomId: '../hack', roomName: 'Bad' })).toThrow();
    expect(() => normalizeStudioRoomSpec({ roomId: '_sample', roomName: 'System' })).toThrow();
  });
});

describe('lib/server/studio3d.js', () => {
  it('lưu & liệt kê gói AI Blueprint, bảo vệ ghi đè phòng có sẵn và xuất gói Unity an toàn', async () => {
    const dir = await makeTempDir();
    const storageDir = path.join(dir, 'storage');
    const projectRoot = path.join(dir, 'project');
    const unityDir = path.join(dir, 'MyUnityProject');
    await mkdir(path.join(unityDir, 'Assets'), { recursive: true });
    await mkdir(path.join(unityDir, 'ProjectSettings'), { recursive: true });

    const imgBuf = await makeTestEquirectBuffer(64, 32);
    const saved = await saveBlueprintJob({
      storageDir,
      roomId: 'demo-gallery',
      roomName: 'Phòng Trưng Bày Demo',
      floorId: '1',
      spec: { w: 12, d: 9, h: 4, doorWall: 'S', theme: 'sang-hien-dai', x: 0, z: 0, rot: 0 },
      planImage: { buf: imgBuf, ext: 'png', originalName: 'sa-ban.png' },
      pano360Image: { buf: imgBuf, ext: 'png', originalName: 'pano.png' },
      refImages: [{ buf: imgBuf, ext: 'png', originalName: 'goc-1.png' }],
      published: true,
    });
    expect(saved.jobId).toMatch(/^demo-gallery-/);
    expect(saved.aiPrompt).toContain('demo-gallery');

    const jobs = await listBlueprintJobs(storageDir);
    expect(jobs).toHaveLength(1);
    expect(jobs[0].roomId).toBe('demo-gallery');
    expect(jobs[0].refCount).toBe(1);
    expect(jobs[0].has360).toBe(true);
    expect(jobs[0].hasPlan).toBe(true);

    // Non-Unity directory must be rejected
    const fakeDir = path.join(dir, 'not-unity');
    await mkdir(fakeDir, { recursive: true });
    await expect(
      writeUnitySyncBundle({
        projectRoot,
        roomId: 'demo-gallery',
        floorId: '1',
        glbBuffer: Buffer.from('glTF\x02\x00\x00\x00\x0c\x00\x00\x00'),
        manifest: { id: 'demo-gallery', frames: [] },
        unityProjectPath: fakeDir,
        triggerFilename: 'webtour-auto-sync-trigger.json',
        projectSlug: 'web-tour-3d',
      }),
    ).rejects.toThrow(/Unity/);

    // Valid Unity directory receives Temp trigger + unity-export files
    const syncRes = await writeUnitySyncBundle({
      projectRoot,
      roomId: 'demo-gallery',
      floorId: '1',
      glbBuffer: Buffer.from('glTF\x02\x00\x00\x00\x0c\x00\x00\x00'),
      manifest: { id: 'demo-gallery', frames: [] },
      unityProjectPath: unityDir,
      triggerFilename: 'webtour-auto-sync-trigger.json',
      projectSlug: 'web-tour-3d',
    });
    expect(syncRes.glbRelPath).toBe('unity-export/rooms/demo-gallery.glb');
    expect(syncRes.triggeredUnity).toBe(true);
    const triggerJson = JSON.parse(
      await readFile(path.join(unityDir, 'Temp', 'webtour-auto-sync-trigger.json'), 'utf8'),
    );
    expect(triggerJson.manifestPath).toContain('project-campus.unity.json');
    expect(triggerJson.projectSlug).toBe('web-tour-3d');
  });

  it('dựng cùng một phòng nhiều lần trong cùng 1 giây: mỗi lần một gói riêng, không ghi đè nhau', async () => {
    const storageDir = path.join(await makeTempDir(), 'storage');
    const save = (name) =>
      saveBlueprintJob({
        storageDir,
        roomId: 'demo-gallery',
        roomName: 'Phòng Demo',
        floorId: '1',
        spec: {},
        refImages: [{ buf: Buffer.from(name), ext: 'png', originalName: `${name}.png` }],
      });
    const saved = await Promise.all([save('a'), save('b'), save('c')]);
    expect(new Set(saved.map((s) => s.jobId)).size).toBe(3);
    for (const s of saved) expect(s.jobId).toMatch(/^demo-gallery-[A-Za-z0-9_-]+$/);

    const jobs = await listBlueprintJobs(storageDir);
    expect(jobs).toHaveLength(3);
    const refs = await Promise.all(
      saved.map((s) => readFile(path.join(storageDir, 'ai-blueprints', s.jobId, 'ref-1.png'), 'utf8')),
    );
    expect(refs.sort()).toEqual(['a', 'b', 'c']);
  });
});
