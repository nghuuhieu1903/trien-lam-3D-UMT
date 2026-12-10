import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import {
  findInvalidId,
  normalizeSite,
  normalizeLayout,
  normalizeExhibits,
  normalizeImages,
} from '../../lib/data/schema.js';
import { listUnityRoomOverrides } from '../../lib/server/unityRooms.js';
import { TOUR_DATA } from '../../data/tourData.js';
import nextConfig from '../../next.config.mjs';

const readJson = (relPath) => JSON.parse(readFileSync(path.resolve(relPath), 'utf8'));
const publicFile = (webUrl) => path.resolve('public', webUrl.replace(/^\/+/, ''));

describe('production data readiness, clean docs, and asset delivery', () => {
  it('validates storage-seed JSONs cleanly preserving all 4 floors and 11 rooms', () => {
    const site = readJson('storage-seed/data/site.json');
    const layout = readJson('storage-seed/data/layout.json');
    const exhibits = readJson('storage-seed/data/exhibits.json');
    const images = readJson('storage-seed/data/images.json');

    expect(findInvalidId(site, layout)).toBeNull();

    const normSite = normalizeSite(site);
    const normLayout = normalizeLayout(layout);
    const normExhibits = normalizeExhibits(exhibits);
    const normImages = normalizeImages(images);

    expect(normSite.floors.map((f) => f.id)).toEqual(['1', '2', '3', '9']);
    const totalRooms = Object.values(normLayout.floors).reduce(
      (sum, f) => sum + (f.rooms?.length || 0),
      0,
    );
    expect(totalRooms).toBe(11);
    expect(normExhibits.frames).toEqual({});
    expect(normImages.items).toEqual({});
  });

  it('verifies all active public assets exist with zero stray Unity GLBs and no dead pano folders', async () => {
    const layout = readJson('storage-seed/data/layout.json');

    for (const logoUrl of Object.values(TOUR_DATA.logos)) {
      expect(existsSync(publicFile(logoUrl)), logoUrl).toBe(true);
    }
    expect(existsSync(publicFile(TOUR_DATA.floorplan.image)), TOUR_DATA.floorplan.image).toBe(true);

    for (const ch of TOUR_DATA.characters) {
      expect(existsSync(publicFile(ch.url)), ch.url).toBe(true);
    }

    const faces = ['pano_f.jpg', 'pano_r.jpg', 'pano_b.jpg', 'pano_l.jpg', 'pano_u.jpg', 'pano_d.jpg', 'thumb.jpg'];
    for (const node of TOUR_DATA.nodes) {
      for (const f of faces) {
        const rel = `${node.folder}/${f}`;
        expect(existsSync(publicFile(rel)), rel).toBe(true);
      }
    }

    for (const fl of Object.values(layout.floors)) {
      if (fl?.plan?.image) {
        expect(existsSync(publicFile(fl.plan.image)), fl.plan.image).toBe(true);
      }
    }

    const unityRes = await listUnityRoomOverrides(path.resolve('public'));
    expect(unityRes.ignored).toEqual([]);
    expect(existsSync(path.resolve('public/models/rooms/Mesh_4.glb'))).toBe(false);
    expect(existsSync(path.resolve('public/panos/sanh3'))).toBe(false);
    expect(existsSync(path.resolve('public/panos/phonghoc'))).toBe(false);
  });

  it('configures Cache-Control headers for /textures, /panos, and /models while keeping / and /admin uncached', async () => {
    const rules = await nextConfig.headers();
    const bySource = new Map(
      rules.map((r) => [
        r.source,
        Object.fromEntries((r.headers || []).map((h) => [h.key.toLowerCase(), h.value])),
      ]),
    );

    expect(bySource.get('/:path*')?.['x-frame-options']).toBe('SAMEORIGIN');
    expect(bySource.get('/:path*')?.['x-content-type-options']).toBe('nosniff');
    expect(bySource.get('/:path*')?.['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(bySource.get('/')?.['cache-control']).toContain('no-store');
    expect(bySource.get('/admin')?.['cache-control']).toContain('no-store');
    expect(bySource.get('/textures/:path*')?.['cache-control']).toMatch(/max-age=\d+/);
    expect(bySource.get('/panos/:path*')?.['cache-control']).toMatch(/max-age=\d+/);
    expect(bySource.get('/models/:path*')?.['cache-control']).toMatch(/max-age=\d+/);
  });

  it('removes obsolete unused markdown docs/dirs, legacy root scratch files, and enforces UMT LICENSE', () => {
    const obsoletePaths = [
      'PROMPT_virtual_campus_tour.md',
      'production_100ccu_sizing_report.md',
      'prompts',
      'docs/superpowers',
      '.superpowers',
      'gemini-code-1793844477215.js',
      'gemini-code-1793844482532.js',
      'gemini-code-1793844496384.js',
    ];
    for (const p of obsoletePaths) {
      expect(existsSync(path.resolve(p)), `Expected obsolete path removed: ${p}`).toBe(false);
    }

    const rootGeminiScratch = readdirSync(path.resolve('.')).filter((n) => n.startsWith('gemini-code-'));
    expect(rootGeminiScratch).toEqual([]);

    const pkg = readJson('package.json');
    expect(pkg.license).toBe('UNLICENSED');

    const activeDocs = [
      'LICENSE',
      'GEMINI.md',
      'DESIGN.md',
      'README.md',
      'unity/README.md',
      'public/textures/LICENSE.md',
    ];
    for (const p of activeDocs) {
      expect(existsSync(path.resolve(p)), `Expected active doc intact: ${p}`).toBe(true);
    }

    const staleTokens = ['TIEP-TUC.md', 'GEMINI_PROMPT_PHONG_TANG_1.md', 'gemini-code-', 'phonghoc'];
    const docsToCheck = [
      'GEMINI.md',
      'README.md',
      '.agents/subagents/perf-auditor.md',
      'public/rooms/_sample.js',
    ];
    for (const docPath of docsToCheck) {
      const content = readFileSync(path.resolve(docPath), 'utf8');
      for (const tok of staleTokens) {
        expect(content.includes(tok), `${docPath} still contains stale ref "${tok}"`).toBe(false);
      }
    }
  });

  it('enforces semantic Design Tokens with zero forbidden raw Tailwind palette utilities in app/ and components/', () => {
    const forbiddenRe = /\b(bg|text|border|ring)-(white|black|slate|gray|zinc|neutral|stone)\b/;
    const collect = (dir) => {
      const out = [];
      for (const ent of readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, ent.name);
        if (ent.isDirectory()) out.push(...collect(full));
        else if (/\.(js|jsx)$/.test(ent.name)) out.push(full);
      }
      return out;
    };
    const violations = [];
    for (const rootDir of ['app', 'components']) {
      for (const file of collect(path.resolve(rootDir))) {
        const lines = readFileSync(file, 'utf8').split(/\r?\n/);
        lines.forEach((line, idx) => {
          const m = line.match(forbiddenRe);
          if (m) violations.push(`${path.relative(process.cwd(), file)}:${idx + 1} -> ${m[0]}`);
        });
      }
    }
    expect(violations).toEqual([]);
  });
});
