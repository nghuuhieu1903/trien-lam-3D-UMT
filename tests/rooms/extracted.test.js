// Phòng tách từ bản HTML của Gemini (umt_3d_virtual_campus_tour_a_kh_ng_gian_3d.html).
// Mỗi đợt tách thêm id vào EXTRACTED_IDS – cùng một bộ kiểm tra chạy cho mọi phòng.
import { describe, it, expect, beforeAll } from 'vitest';
import * as THREE from 'three';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadPiece } from '../../lib/rooms/loader.js';
import { validateMeta, validateBuild, checkWalkability, wallSegments, doorLocal, WALLS } from '../../lib/rooms/contract.js';
import { createRoomCtx } from '../../lib/rooms/ctx.js';

const EXTRACTED_IDS = ['atrium', 'lobby1', 'onehub', 'admissions', 'coffee1', 'library', 'libhall', 'winlab', 'imac', 'studio', 'auditorium'];

// vite-node strips file:// but keeps %20, so decode (project path contains a space).
const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);
const roomFile = (id) => path.resolve('public', 'rooms', `${id}.js`);
const KIT_FILE = path.resolve('public', 'rooms', '_lib', 'umt-kit.js');
const HTML = fs.readFileSync(path.resolve('umt_3d_virtual_campus_tour_a_kh_ng_gian_3d.html'), 'utf8');

// Number of `id:` entries inside ROOM_HOTSPOTS.<id> (block runs from "<id>: [" to the closing "]" at the same indent).
function hotspotCount(id) {
  const start = HTML.indexOf('const ROOM_HOTSPOTS = {');
  if (start < 0) throw new Error('ROOM_HOTSPOTS not found');
  const re = new RegExp(`\\n( +)${id}: \\[`, 'g');
  re.lastIndex = start;
  const m = re.exec(HTML);
  if (!m) throw new Error(`ROOM_HOTSPOTS.${id} not found`);
  const end = HTML.indexOf(`\n${m[1]}]`, m.index + m[0].length);
  const block = HTML.slice(m.index + m[0].length, end);
  return (block.match(/^\s*id:\s*['"]/gm) || []).length;
}

describe('hotspotCount helper', () => {
  it('counts the hotspots of a known block', () => {
    expect(hotspotCount('atrium')).toBe(5);
    expect(hotspotCount('lobby1')).toBe(6);
  });
});

describe.each(EXTRACTED_IDS)('chữ hiện cho khách của phòng %s', (id) => {
  it('không lộ tên file nội bộ (pano_, thumb_) trong điểm thông tin', async () => {
    const { meta } = await loadPiece(url('public', 'rooms', `${id}.js`), { expectedId: id });
    const leaks = (meta.points || []).flatMap((p) =>
      [p.title, p.tag, p.desc, ...(p.specs || []).flatMap((s) => [s.label, String(s.value)])]
        .filter((t) => typeof t === 'string' && /pano_|thumb_/i.test(t))
        .map((t) => `${p.id}: ${t}`),
    );
    expect(leaks).toEqual([]);
  });
});

describe.each(EXTRACTED_IDS)('phòng tách %s', (id) => {
  let piece;
  let result;
  beforeAll(async () => {
    piece = await loadPiece(url('public', 'rooms', `${id}.js`), { expectedId: id });
    if (piece.ok) result = piece.build(THREE, createRoomCtx(THREE));
  });

  it('loadPiece → ok', () => {
    expect(piece.errors).toEqual([]);
    expect(piece.ok).toBe(true);
  });

  it('validateMeta và validateBuild không lỗi', () => {
    expect(validateMeta(piece.meta, { expectedId: id }).errors).toEqual([]);
    expect(validateBuild(piece.meta, result, THREE).errors).toEqual([]);
  });

  it('checkWalkability không lỗi', () => {
    expect(checkWalkability(piece.meta, result.colliders).errors).toEqual([]);
  });

  it('có 4–10 khung tường và cửa main rộng 2.0 m', () => {
    const wallFrames = piece.meta.frames.filter((f) => (f.kind || 'wall') === 'wall');
    expect(wallFrames.length).toBeGreaterThanOrEqual(4);
    expect(wallFrames.length).toBeLessThanOrEqual(10);
    const main = piece.meta.doors.find((d) => d.id === 'main');
    expect(main).toBeTruthy();
    expect(main.width).toBe(2.0);
  });

  it('số điểm thông tin bằng số điểm trong ROOM_HOTSPOTS', () => {
    expect(piece.meta.points.length).toBe(hotspotCount(id));
  });

  it('mã nguồn không còn màu 002D74 và không dùng document', () => {
    const src = fs.readFileSync(roomFile(id), 'utf8');
    expect(src).not.toMatch(/002D74/i);
    expect(src).not.toContain('document.getElementById');
    expect(src).not.toMatch(/\bdocument\./);
  });
});

describe('umt-kit', () => {
  it('mã nguồn kit không còn màu 002D74 và không dùng document', () => {
    const src = fs.readFileSync(KIT_FILE, 'utf8');
    expect(src).not.toMatch(/002D74/i);
    expect(src).not.toMatch(/\bdocument\./);
  });

  it('createUmtWallpaperTexture: asset tồn tại và trả về CanvasTexture sRGB anisotropy 8', async () => {
    const assetPath = path.resolve('public', 'rooms', '_assets', 'umt-screen-wallpaper.png');
    expect(fs.existsSync(assetPath)).toBe(true);
    const stat = fs.statSync(assetPath);
    expect(stat.size).toBeGreaterThan(10 * 1024);

    const kit = await import(url('public', 'rooms', '_lib', 'umt-kit.js'));
    const ctx = createRoomCtx(THREE);
    const tex = kit.createUmtWallpaperTexture(THREE, ctx);
    expect(tex).toBeInstanceOf(THREE.CanvasTexture);
    expect(tex.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(tex.anisotropy).toBe(8);
  });

  it('buildWalls: các mảng tường liền khối khớp điểm đầu/cuối và độ dài wallSegments', async () => {
    const kit = await import(url('public', 'rooms', '_lib', 'umt-kit.js'));
    const { meta } = await import(url('public', 'rooms', 'lobby1.js'));
    const ctx = createRoomCtx(THREE);
    const { group, pieces } = kit.buildWalls(THREE, ctx, meta, { glassWalls: ['E'] });
    const full = pieces.filter((p) => p.y0 === 0);
    const segs = wallSegments(meta);
    expect(full).toHaveLength(segs.length);
    full.forEach((p, i) => {
      const [ax, az, bx, bz] = segs[i];
      const [kax, kaz] = kit.wallPoint(meta, p.wall, p.a);
      const [kbx, kbz] = kit.wallPoint(meta, p.wall, p.b);
      expect(kax).toBeCloseTo(ax, 6);
      expect(kaz).toBeCloseTo(az, 6);
      expect(kbx).toBeCloseTo(bx, 6);
      expect(kbz).toBeCloseTo(bz, 6);
      expect(p.b - p.a).toBeCloseTo(Math.hypot(bx - ax, bz - az), 6);
    });
    // lintels sit exactly over each door hole (door centre from contract doorLocal)
    for (const dr of meta.doors) {
      const lintel = pieces.find((p) => p.door === dr.id);
      const [lx, lz] = kit.wallPoint(meta, lintel.wall, (lintel.a + lintel.b) / 2);
      const dl = doorLocal(meta, dr);
      expect(lx).toBeCloseTo(dl.x, 6);
      expect(lz).toBeCloseTo(dl.z, 6);
    }
    // pieces are emitted wall by wall in WALLS order
    expect([...new Set(full.map((p) => p.wall))]).toEqual(WALLS.filter((w) => full.some((p) => p.wall === w)));
    // one lintel per door (room is taller than the doors)
    expect(pieces.filter((p) => p.y0 > 0)).toHaveLength(meta.doors.length);
    // every piece has a mesh in the group
    let wallMeshes = 0;
    group.traverse((o) => {
      if (o.isMesh && o.userData.wallPiece) wallMeshes++;
    });
    expect(wallMeshes).toBe(pieces.length);
  });

  it('ceilingLedGrid & createCeiling: sinh lưới đèn cân đối theo W × L, đèn gộp thành BufferGeometry quay xuống dưới mặt trần PlaneGeometry', async () => {
    const kit = await import(url('public', 'rooms', '_lib', 'umt-kit.js'));
    const ctx = createRoomCtx(THREE);

    expect(kit.FLOOR_H).toBe(5.0);
    expect(kit.CEILING_COLOR).toBe('#F1F5F9');

    const small = kit.ceilingLedGrid(10, 10);
    const large = kit.ceilingLedGrid(28, 28);
    expect(small.length).toBeGreaterThanOrEqual(4);
    expect(large.length).toBeGreaterThan(small.length * 3);
    for (const l of large) {
      expect(Math.abs(l.x) + l.w / 2).toBeLessThanOrEqual(14 - 1.0);
      expect(Math.abs(l.z) + l.d / 2).toBeLessThanOrEqual(14 - 1.0);
    }
    const meanX = large.reduce((s, l) => s + l.x, 0) / large.length;
    const meanZ = large.reduce((s, l) => s + l.z, 0) / large.length;
    expect(meanX).toBeCloseTo(0, 6);
    expect(meanZ).toBeCloseTo(0, 6);

    const g = kit.createCeiling(THREE, ctx, 12, 10, 5.0);
    const meshes = g.children.filter((c) => c.isMesh);
    expect(meshes).toHaveLength(2);
    expect(meshes[0].geometry.type).toBe('PlaneGeometry');
    expect(meshes[0].position.y).toBe(5.0);
    expect(meshes[0].rotation.x).toBeCloseTo(Math.PI / 2, 6);
    expect(meshes[0].material.userData.surface).toBe('ceiling');
    expect(meshes[1].geometry.type).toBe('BufferGeometry');
    expect(meshes[1].material.polygonOffset).toBe(true);

    const noLedMeshes = kit.createCeiling(THREE, ctx, 12, 10, 5.0, { leds: [] }).children.filter((c) => c.isMesh);
    expect(noLedMeshes).toHaveLength(1);
  });
});

describe('nối lobby1 ↔ onehub', () => {
  it('lobby1.hub và onehub.main cùng bề rộng 2.0 m', async () => {
    const lobby = await import(url('public', 'rooms', 'lobby1.js'));
    const hub = await import(url('public', 'rooms', 'onehub.js'));
    const a = lobby.meta.doors.find((d) => d.id === 'hub');
    const b = hub.meta.doors.find((d) => d.id === 'main');
    expect(a).toBeTruthy();
    expect(b).toBeTruthy();
    expect(a.width).toBe(2.0);
    expect(b.width).toBe(a.width);
    expect(b.height).toBe(a.height);
  });
});
