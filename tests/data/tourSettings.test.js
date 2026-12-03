import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { findInvalidId, normalizeSite } from '../../lib/data/schema.js';
import { resolveTourData } from '../../data/tourData.js';

const seedSite = () => JSON.parse(readFileSync(new URL('../../storage-seed/data/site.json', import.meta.url), 'utf8'));

describe('normalizeSite – settings & bảo toàn seed', () => {
  it('không gắn settings với null, dữ liệu rỗng và giữ nguyên 100% seed', () => {
    const s = seedSite();
    expect(normalizeSite(null)).toEqual({ revision: 0, startFloor: '1', floors: [] });
    expect('settings' in normalizeSite(null)).toBe(false);
    expect(normalizeSite(s)).toEqual(s);
    expect('settings' in normalizeSite(s)).toBe(false);
    expect('settings' in normalizeSite({ settings: {} })).toBe(false);
    expect('settings' in normalizeSite({ settings: { characters: [{ id: 'bad id', name: 'X', url: '/models/a.glb' }] } })).toBe(false);
  });

  it('chuẩn hoá đầy đủ 7 nhóm của site.settings và kẹp ngưỡng hợp lệ', () => {
    const raw = {
      floors: [{ id: '1', label: '1', name: 'Tầng 1', status: 'open', shell: '1' }],
      settings: {
        branding: {
          title: '  ' + 'T'.repeat(150),
          logoUrl: '/uploads/logo-512.webp',
          welcomeTitle: '  Chào mừng\r\nUMT  ',
          welcomeDesc: 'D'.repeat(600),
          showControlsHint: false,
        },
        environment: {
          preset: 'sunset',
          exposure: 5, // kẹp về 2
          sunIntensity: -2, // kẹp về 0
          hemiIntensity: 1.5,
          sunColor: '#ffd2a6',
          skyTopColor: '#3b4d7a',
          skyBottomColor: 'not-hex', // fallback theo preset sunset
          fogColor: '#f3c6a5',
        },
        spawn: {
          floorId: '1',
          roomId: 'atrium',
          yawDeg: 90,
          defaultViewMode: 'first',
        },
        audio: {
          bgmUrl: '/uploads/assets/0123456789ab.mp3',
          volume: 1.8, // kẹp về 1
          autoplay: true,
        },
        graphics: {
          maxDprMobile: 0.5, // kẹp về 1
          shadowsEnabled: false,
        },
        characters: Array.from({ length: 15 }, (_, i) => ({
          id: i === 1 ? 'c0' : `c${i}`, // c0 trùng -> bỏ
          name: `  Nhân vật ${i}  `,
          description: 'M'.repeat(350),
          url: i === 2 ? 'https://evil.com/x.glb' : `/models/c${i}.glb`,
          height: i === 0 ? 5 : 1.7,
          rotationDeg: i === 0 ? 180 : 0,
        })),
        waypoints: Array.from({ length: 35 }, (_, i) => ({
          id: i === 1 ? 'w0' : `w${i}`, // w0 trùng -> bỏ
          label: `  Trạm ${i}  `,
          floorId: '1',
          roomId: i === 0 ? 'atrium' : '',
          x: 12.3456,
          z: -8.5,
          yawDeg: 45,
          dwellSec: i === 0 ? 1 : 99, // kẹp 2..30
          note: 'N'.repeat(350),
        })),
      },
    };

    const norm = normalizeSite(raw);
    expect(norm.settings).toBeDefined();

    // 1. branding
    expect(norm.settings.branding.title).toHaveLength(120);
    expect(norm.settings.branding.logoUrl).toBe('/uploads/logo-512.webp');
    expect(norm.settings.branding.welcomeTitle).toBe('Chào mừng\nUMT');
    expect(norm.settings.branding.welcomeDesc).toHaveLength(500);
    expect(norm.settings.branding.showControlsHint).toBe(false);

    // 2. environment
    expect(norm.settings.environment).toEqual({
      preset: 'sunset',
      exposure: 2,
      sunIntensity: 0,
      hemiIntensity: 1.5,
      sunColor: '#FFD2A6',
      skyTopColor: '#3B4D7A',
      skyBottomColor: '#FDE6C4',
      fogColor: '#F3C6A5',
    });

    // 3. spawn
    expect(norm.settings.spawn).toEqual({
      floorId: '1',
      roomId: 'atrium',
      yawDeg: 90,
      defaultViewMode: 'first',
    });

    // 4. audio
    expect(norm.settings.audio).toEqual({
      bgmUrl: '/uploads/assets/0123456789ab.mp3',
      volume: 1,
      autoplay: true,
    });

    // 5. graphics
    expect(norm.settings.graphics).toEqual({
      maxDprMobile: 1,
      shadowsEnabled: false,
    });

    // 6. characters (tối đa 12, bỏ trùng id và url xấu)
    expect(norm.settings.characters).toHaveLength(12);
    expect(norm.settings.characters[0]).toMatchObject({
      id: 'c0',
      name: 'Nhân vật 0',
      url: '/models/c0.glb',
      height: 3,
      rotationDeg: 180,
    });
    expect(norm.settings.characters[0].description).toHaveLength(300);

    // 7. waypoints (tối đa 30, bỏ trùng id, kẹp dwellSec 2..30)
    expect(norm.settings.waypoints).toHaveLength(30);
    expect(norm.settings.waypoints[0]).toEqual({
      id: 'w0',
      label: 'Trạm 0',
      floorId: '1',
      roomId: 'atrium',
      x: 12.346,
      z: -8.5,
      yawDeg: 45,
      dwellSec: 2,
      note: 'N'.repeat(300),
    });
    expect(norm.settings.waypoints[1].dwellSec).toBe(30);

    // Tích hợp resolveTourData
    const resolved = resolveTourData(norm);
    expect(resolved.logos.primary).toBe('/uploads/logo-512.webp');
    expect(resolved.characters).toHaveLength(12);
    expect(resolved.waypoints).toHaveLength(30);
    expect(resolved.environment.preset).toBe('sunset');
    expect(resolved.spawn.defaultViewMode).toBe('first');
    expect(resolved.audio.autoplay).toBe(true);
    expect(resolved.graphics.shadowsEnabled).toBe(false);
    expect(findInvalidId(norm, { floors: {} })).toBeNull();
  });
});

describe('findInvalidId – kiểm tra dữ liệu xấu trong site.settings', () => {
  const base = (settings) => ({ floors: [{ id: '1' }], settings });
  const emptyLayout = { floors: {} };

  it('báo lỗi khi settings hoặc các nhóm không phải object / array', () => {
    expect(findInvalidId(base('bad'), emptyLayout)).toMatch(/Cài đặt/);
    expect(findInvalidId(base({ branding: 'x' }), emptyLayout)).toMatch(/thương hiệu/);
    expect(findInvalidId(base({ environment: [] }), emptyLayout)).toMatch(/môi trường/);
    expect(findInvalidId(base({ spawn: 123 }), emptyLayout)).toMatch(/xuất phát/);
    expect(findInvalidId(base({ audio: 'x' }), emptyLayout)).toMatch(/âm thanh/);
    expect(findInvalidId(base({ graphics: 'x' }), emptyLayout)).toMatch(/đồ hoạ/);
    expect(findInvalidId(base({ characters: {} }), emptyLayout)).toMatch(/nhân vật/);
    expect(findInvalidId(base({ waypoints: {} }), emptyLayout)).toMatch(/điểm dừng/);
  });

  it('báo lỗi khi URL tài nguyên, màu hex, mã nhân vật hoặc điểm dừng không hợp lệ', () => {
    expect(findInvalidId(base({ branding: { logoUrl: 'https://evil.com/a.png' } }), emptyLayout)).toMatch(/logo/);
    expect(findInvalidId(base({ audio: { bgmUrl: 'javascript:alert(1)' } }), emptyLayout)).toMatch(/nhạc nền/);
    expect(findInvalidId(base({ environment: { preset: 'unknown' } }), emptyLayout)).toMatch(/Mẫu ánh sáng/);
    expect(findInvalidId(base({ environment: { sunColor: '#123' } }), emptyLayout)).toMatch(/hex/);
    expect(findInvalidId(base({ environment: { fogColor: 'red' } }), emptyLayout)).toMatch(/hex/);
    expect(findInvalidId(base({ spawn: { floorId: '../1' } }), emptyLayout)).toMatch(/tầng xuất phát/);
    expect(findInvalidId(base({ spawn: { roomId: 'bad room' } }), emptyLayout)).toMatch(/phòng xuất phát/);
    expect(findInvalidId(base({ spawn: { defaultViewMode: 'drone' } }), emptyLayout)).toMatch(/Góc nhìn/);

    expect(findInvalidId(base({ characters: [{ id: 'bad id', name: 'A', url: '/models/a.glb' }] }), emptyLayout)).toMatch(/Mã nhân vật/);
    expect(findInvalidId(base({ characters: [{ id: 'c1', name: '   ', url: '/models/a.glb' }] }), emptyLayout)).toMatch(/Tên nhân vật/);
    expect(findInvalidId(base({ characters: [{ id: 'c1', name: 'A', url: '/etc/passwd' }] }), emptyLayout)).toMatch(/mô hình nhân vật/);
    expect(
      findInvalidId(
        base({
          characters: [
            { id: 'c1', name: 'A', url: '/models/a.glb' },
            { id: 'c1', name: 'B', url: '/models/b.glb' },
          ],
        }),
        emptyLayout,
      ),
    ).toMatch(/trùng/);

    expect(findInvalidId(base({ waypoints: [{ id: 'bad id', label: 'A', floorId: '1' }] }), emptyLayout)).toMatch(/Mã điểm dừng/);
    expect(findInvalidId(base({ waypoints: [{ id: 'w1', label: '', floorId: '1' }] }), emptyLayout)).toMatch(/Tên điểm dừng/);
    expect(findInvalidId(base({ waypoints: [{ id: 'w1', label: 'A', floorId: '../1' }] }), emptyLayout)).toMatch(/tầng của điểm dừng/);
    expect(findInvalidId(base({ waypoints: [{ id: 'w1', label: 'A', floorId: '1', roomId: 'a b' }] }), emptyLayout)).toMatch(/phòng của điểm dừng/);
    expect(
      findInvalidId(
        base({
          waypoints: [
            { id: 'w1', label: 'A', floorId: '1' },
            { id: 'w1', label: 'B', floorId: '1' },
          ],
        }),
        emptyLayout,
      ),
    ).toMatch(/trùng/);
  });
});
