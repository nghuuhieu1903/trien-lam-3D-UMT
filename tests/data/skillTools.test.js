import { afterEach, describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { sliceEquirectToCubemap } from '../../.agents/skills/floorplan-flow-360-builder/scripts/slice-equirect-360.mjs';

const SKILL_DIR = path.resolve('.agents/skills/floorplan-flow-360-builder');
const CALC_SCRIPT = path.join(SKILL_DIR, 'scripts/calc-tour-coords.mjs');
const SLICE_SCRIPT = path.join(SKILL_DIR, 'scripts/slice-equirect-360.mjs');

const tempDirs = [];
function makeTempDir() {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'umt-skill-tools-'));
  tempDirs.push(dir);
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    rmSync(dir, { recursive: true, force: true });
  }
});

async function createQuadrantEquirectPng(filePath, width = 512, height = 256) {
  const buf = Buffer.alloc(width * height * 3);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      // Equirectangular longitude: x=0 -> -180°, x=W/4 -> -90° (Left), x=W/2 -> 0° (Front), x=3W/4 -> +90° (Right), x=W -> +180° (Back)
      let r = 0;
      let g = 0;
      let b = 0;
      if (x >= width * 0.125 && x < width * 0.375) {
        // Left (-90°): Blue
        b = 255;
      } else if (x >= width * 0.375 && x < width * 0.625) {
        // Front (0°): Red
        r = 255;
      } else if (x >= width * 0.625 && x < width * 0.875) {
        // Right (+90°): Green
        g = 255;
      } else {
        // Back (±180°): Yellow
        r = 255;
        g = 255;
      }
      const idx = (y * width + x) * 3;
      buf[idx] = r;
      buf[idx + 1] = g;
      buf[idx + 2] = b;
    }
  }
  await sharp(buf, { raw: { width, height, channels: 3 } }).png().toFile(filePath);
}

async function readCenterPixelRgb(filePath) {
  const { data, info } = await sharp(filePath).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const cx = Math.floor(info.width / 2);
  const cy = Math.floor(info.height / 2);
  const idx = (cy * info.width + cx) * info.channels;
  return [data[idx], data[idx + 1], data[idx + 2]];
}

describe('floorplan-flow-360-builder skill tools & references', () => {
  it('slices a 512x256 equirectangular PNG into 6 oriented 128x128 cubemap faces + 480x270 thumb.jpg', async () => {
    const tmp = makeTempDir();
    const inputPath = path.join(tmp, 'equirect.png');
    const outDir = path.join(tmp, 'pano-out');
    await createQuadrantEquirectPng(inputPath, 512, 256);

    const res = await sliceEquirectToCubemap({ inputPath, outDir, faceSize: 128 });
    expect(res.width).toBe(512);
    expect(res.height).toBe(256);
    expect(res.padded).toBe(false);
    expect(res.faceSize).toBe(128);
    expect(res.files).toHaveLength(7);

    const cubeFaces = ['pano_f.jpg', 'pano_r.jpg', 'pano_b.jpg', 'pano_l.jpg', 'pano_u.jpg', 'pano_d.jpg'];
    for (const face of cubeFaces) {
      const full = path.join(outDir, face);
      expect(existsSync(full), face).toBe(true);
      const meta = await sharp(full).metadata();
      expect(meta.width).toBe(128);
      expect(meta.height).toBe(128);
      expect(meta.format).toBe('jpeg');
    }

    const thumbPath = path.join(outDir, 'thumb.jpg');
    expect(existsSync(thumbPath)).toBe(true);
    const thumbMeta = await sharp(thumbPath).metadata();
    expect(thumbMeta.width).toBe(480);
    expect(thumbMeta.height).toBe(270);
    expect(thumbMeta.format).toBe('jpeg');

    const [fR, fG, fB] = await readCenterPixelRgb(path.join(outDir, 'pano_f.jpg'));
    expect(fR).toBeGreaterThan(200);
    expect(fG).toBeLessThan(60);
    expect(fB).toBeLessThan(60);

    const [rR, rG, rB] = await readCenterPixelRgb(path.join(outDir, 'pano_r.jpg'));
    expect(rG).toBeGreaterThan(200);
    expect(rR).toBeLessThan(60);
    expect(rB).toBeLessThan(60);

    const [bR, bG, bB] = await readCenterPixelRgb(path.join(outDir, 'pano_b.jpg'));
    expect(bR).toBeGreaterThan(200);
    expect(bG).toBeGreaterThan(200);
    expect(bB).toBeLessThan(60);

    const [lR, lG, lB] = await readCenterPixelRgb(path.join(outDir, 'pano_l.jpg'));
    expect(lB).toBeGreaterThan(200);
    expect(lR).toBeLessThan(60);
    expect(lG).toBeLessThan(60);

    // Verify yawOffsetDeg (+90° shifts Front pano_f to sample the +90° Green quadrant)
    const offsetOut = path.join(tmp, 'pano-offset-90');
    await sliceEquirectToCubemap({ inputPath, outDir: offsetOut, faceSize: 64, yawOffsetDeg: 90 });
    const [offR, offG, offB] = await readCenterPixelRgb(path.join(offsetOut, 'pano_f.jpg'));
    expect(offG).toBeGreaterThan(200);
    expect(offR).toBeLessThan(60);
    expect(offB).toBeLessThan(60);
  });

  it('rejects non-2:1 panorama without --pad and pads cleanly when pad: true (including CLI execution)', async () => {
    const tmp = makeTempDir();
    const wideInput = path.join(tmp, 'wide-400x120.png');
    await createQuadrantEquirectPng(wideInput, 400, 120);

    const rejectOut = path.join(tmp, 'out-reject');
    await expect(sliceEquirectToCubemap({ inputPath: wideInput, outDir: rejectOut, faceSize: 64 }))
      .rejects.toThrow(/2:1[\s\S]*--pad|--pad[\s\S]*2:1/);

    const paddedOut = path.join(tmp, 'out-padded');
    const res = await sliceEquirectToCubemap({
      inputPath: wideInput,
      outDir: paddedOut,
      faceSize: 64,
      pad: true,
    });
    expect(res.padded).toBe(true);
    expect(res.files).toHaveLength(7);
    for (const f of ['pano_f.jpg', 'pano_r.jpg', 'pano_b.jpg', 'pano_l.jpg', 'pano_u.jpg', 'pano_d.jpg', 'thumb.jpg']) {
      expect(existsSync(path.join(paddedOut, f)), f).toBe(true);
    }

    // Verify horizontal padding branch when width / height < 2 (e.g., 120x120)
    const narrowInput = path.join(tmp, 'narrow-120x120.png');
    await createQuadrantEquirectPng(narrowInput, 120, 120);
    const narrowOut = path.join(tmp, 'out-narrow');
    const narrowRes = await sliceEquirectToCubemap({
      inputPath: narrowInput,
      outDir: narrowOut,
      faceSize: 64,
      pad: true,
    });
    expect(narrowRes.padded).toBe(true);
    expect(narrowRes.files).toHaveLength(7);

    // Verify CLI mode exits 1 with Vietnamese stderr when non-2:1 lacks --pad
    let cliFailed = false;
    try {
      execFileSync(process.execPath, [SLICE_SCRIPT, wideInput, '--out', rejectOut], {
        encoding: 'utf8',
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (err) {
      cliFailed = true;
      expect(err.status).toBe(1);
      expect(String(err.stderr)).toMatch(/2:1/);
      expect(String(err.stderr)).toMatch(/--pad/);
    }
    expect(cliFailed).toBe(true);

    // Verify CLI mode exits 0 and prints JSON summary
    const cliOut = path.join(tmp, 'out-cli');
    const stdout = execFileSync(
      process.execPath,
      [SLICE_SCRIPT, wideInput, '--out', cliOut, '--size', '64', '--pad'],
      { encoding: 'utf8' },
    );
    const cliSummary = JSON.parse(stdout);
    expect(cliSummary.padded).toBe(true);
    expect(cliSummary.faceSize).toBe(64);
    expect(cliSummary.files).toHaveLength(7);
  });

  it('parses UTF-8 BOM prefixed JSON specs in calc-tour-coords.mjs and outputs rooms, plan, and hotspots', () => {
    const tmp = makeTempDir();
    const specPath = path.join(tmp, 'bom-spec.json');
    const spec = {
      image: '/panos/campus-map.jpg',
      imageW: 1600,
      imageH: 1200,
      originPx: [800, 600],
      pxPerMeterRaw: 20,
      shellScale: 1.5,
      outlinePx: [[100, 100], [1500, 100], [1500, 1100], [100, 1100]],
      roomsPx: [{ id: 'lobby-main', px: 900, py: 700, rot: 90 }],
      nodes360: [
        { id: 'gate', roomId: null, px: 800, py: 1000, heading: 0, targets: ['lobby'] },
        { id: 'lobby', roomId: 'lobby-main', px: 900, py: 700, heading: 90, targets: ['gate'] },
      ],
    };
    writeFileSync(specPath, `\uFEFF${JSON.stringify(spec, null, 2)}`, 'utf8');

    const stdout = execFileSync(process.execPath, [CALC_SCRIPT, specPath], { encoding: 'utf8' });
    const parsed = JSON.parse(stdout);

    expect(parsed.layoutPlan).toMatchObject({
      image: '/panos/campus-map.jpg',
      imageW: 1600,
      imageH: 1200,
    });
    expect(parsed.layoutRoomsWorld).toHaveLength(1);
    expect(parsed.layoutRoomsWorld[0].id).toBe('lobby-main');
    expect(parsed.tour360Nodes).toHaveLength(2);
    expect(parsed.tour360Nodes[0].hotspots).toHaveLength(1);
    expect(parsed.tour360Nodes[0].hotspots[0].targetId).toBe('lobby');
  });

  it('documents sa-ban + Unity round-trip workflow and links slice-equirect-360.mjs in SKILL.md', () => {
    const skillMd = readFileSync(path.join(SKILL_DIR, 'SKILL.md'), 'utf8');
    const archMd = readFileSync(path.join(SKILL_DIR, 'references/architecture-and-templates.md'), 'utf8');
    const sabanPath = path.join(SKILL_DIR, 'references/sa-ban-and-unity-roundtrip.md');

    expect(existsSync(sabanPath)).toBe(true);
    const sabanMd = readFileSync(sabanPath, 'utf8');

    expect(skillMd).toContain('slice-equirect-360.mjs');
    expect(skillMd).toContain('sa-ban-and-unity-roundtrip.md');
    expect(archMd).toContain('slice-equirect-360.mjs');
    expect(archMd).toContain('data/projectConfig.js');
    expect(sabanMd).toContain('kind: "campus"');
    expect(sabanMd).toContain('kind: "interior"');
    expect(sabanMd).toContain('buildCampusExterior');
    expect(sabanMd).toContain('WebTourUnityBridge.cs');
    expect(sabanMd).toContain('40,000');
    expect(sabanMd).toContain('150,000');
  });
});
