import { describe, it, expect } from 'vitest';
import {
  ENV_PRESETS,
  LOOK,
  applyRenderLook,
  lookLights,
  resolveEnvironmentLook,
} from '../../lib/world/renderLook.js';

describe('LOOK & ENV_PRESETS', () => {
  it('giữ nguyên hằng LOOK và chữ ký mặc định của lookLights / applyRenderLook', () => {
    expect(LOOK.exposure).toBe(1.0);
    expect(LOOK.envIntensity).toBe(0.25);
    expect(LOOK.hemi).toBe(0.5);
    expect(LOOK.hemiGround).toBe('#cfc8b8');
    expect(LOOK.sun).toBe(2.9);
    expect(LOOK.sunColor).toBe('#fff8ec');
    expect(LOOK.lowHemi).toBe(1.6);
    expect(LOOK.lowSun).toBe(2.4);

    const lights = lookLights();
    expect(lights).toHaveProperty('hemi');
    expect(lights).toHaveProperty('sun');
    expect(lights).toHaveProperty('previewHemi');
    expect(lights).toHaveProperty('previewSun');
    expect(typeof applyRenderLook).toBe('function');
  });

  it('ENV_PRESETS có đúng 4 preset chuẩn UMT với thông số khớp quy định', () => {
    expect(Object.keys(ENV_PRESETS)).toEqual(['daylight', 'exhibition', 'sunset', 'night-gallery']);

    expect(ENV_PRESETS.daylight).toMatchObject({
      label: 'Ban ngày UMT',
      exposure: 1.0,
      envIntensity: 0.25,
      hemi: 0.5,
      hemiGround: '#cfc8b8',
      sun: 2.9,
      sunColor: '#fff8ec',
      skyTopColor: '#5cc2ec',
      skyMidColor: '#bfe8fb',
      skyBottomColor: '#eaf8ff',
      fogColor: '#d6f0fb',
    });

    expect(ENV_PRESETS.exhibition).toMatchObject({
      label: 'Triển lãm Nghệ thuật',
      exposure: 1.05,
      envIntensity: 0.42,
      hemi: 0.85,
      hemiGround: '#e5e7eb',
      sun: 1.9,
      sunColor: '#fffdf7',
      skyTopColor: '#94a3b8',
      skyMidColor: '#cbd5e1',
      skyBottomColor: '#f1f5f9',
      fogColor: '#e2e8f0',
    });

    expect(ENV_PRESETS.sunset).toMatchObject({
      label: 'Hoàng hôn Ấm',
      exposure: 0.95,
      envIntensity: 0.3,
      hemi: 0.55,
      hemiGround: '#d6c3b3',
      sun: 2.4,
      sunColor: '#ffd2a6',
      skyTopColor: '#3b4d7a',
      skyMidColor: '#e28f6b',
      skyBottomColor: '#fde6c4',
      fogColor: '#f3c6a5',
    });

    expect(ENV_PRESETS['night-gallery']).toMatchObject({
      label: 'Sự kiện Tối',
      exposure: 0.88,
      envIntensity: 0.45,
      hemi: 0.72,
      hemiGround: '#475569',
      sun: 1.15,
      sunColor: '#dbeafe',
      skyTopColor: '#0b1528',
      skyMidColor: '#1e376c',
      skyBottomColor: '#334155',
      fogColor: '#1e293b',
    });
  });
});

describe('resolveEnvironmentLook', () => {
  it('mặc định hoặc preset không hợp lệ thì rơi về daylight', () => {
    for (const input of [undefined, null, {}, { preset: 'unknown' }, { preset: 'toString' }]) {
      const res = resolveEnvironmentLook(input, false);
      expect(res).toEqual({
        preset: 'daylight',
        exposure: 1.0,
        envIntensity: 0.25,
        hemi: 0.5,
        hemiGround: '#cfc8b8',
        sun: 2.9,
        sunColor: '#fff8ec',
        skyTopColor: '#5cc2ec',
        skyMidColor: '#bfe8fb',
        skyBottomColor: '#eaf8ff',
        skyStops: ['#5cc2ec', '#bfe8fb', '#eaf8ff'],
        fogColor: '#d6f0fb',
      });
    }
  });

  it('trả đúng thông số cho cả 4 preset khi lowQuality = false', () => {
    for (const key of Object.keys(ENV_PRESETS)) {
      const p = ENV_PRESETS[key];
      const res = resolveEnvironmentLook({ preset: key }, false);
      expect(res.preset).toBe(key);
      expect(res.exposure).toBe(p.exposure);
      expect(res.envIntensity).toBe(p.envIntensity);
      expect(res.hemi).toBe(p.hemi);
      expect(res.hemiGround).toBe(p.hemiGround);
      expect(res.sun).toBe(p.sun);
      expect(res.sunColor).toBe(p.sunColor);
      expect(res.skyStops).toEqual([p.skyTopColor, p.skyMidColor, p.skyBottomColor]);
      expect(res.fogColor).toBe(p.fogColor);
    }
  });

  it('kẹp biên exposure [0.4, 2.0], sunIntensity [0, 5], hemiIntensity [0, 3] và bỏ qua giá trị lỗi', () => {
    const low = resolveEnvironmentLook(
      { preset: 'exhibition', exposure: 0.1, sunIntensity: -2, hemiIntensity: -0.5 },
      false
    );
    expect(low.exposure).toBe(0.4);
    expect(low.sun).toBe(0);
    expect(low.hemi).toBe(0);

    const high = resolveEnvironmentLook(
      { preset: 'exhibition', exposure: 5.5, sunIntensity: 99, hemiIntensity: 10 },
      false
    );
    expect(high.exposure).toBe(2.0);
    expect(high.sun).toBe(5);
    expect(high.hemi).toBe(3);

    const invalid = resolveEnvironmentLook(
      { preset: 'sunset', exposure: Number.NaN, sunIntensity: Infinity, hemiIntensity: '1.5' },
      false
    );
    expect(invalid.exposure).toBe(ENV_PRESETS.sunset.exposure);
    expect(invalid.sun).toBe(ENV_PRESETS.sunset.sun);
    expect(invalid.hemi).toBe(ENV_PRESETS.sunset.hemi);
  });

  it('lọc mã màu hex hợp lệ (/^#[0-9A-Fa-f]{6}$/) và xử lý skyMidColor hài hoà khi đổi bầu trời', () => {
    const custom = resolveEnvironmentLook(
      {
        preset: 'daylight',
        sunColor: '#AABBCC',
        skyTopColor: '#112233',
        skyBottomColor: '#445566',
        fogColor: '#778899',
      },
      false
    );
    expect(custom.sunColor).toBe('#AABBCC');
    expect(custom.skyTopColor).toBe('#112233');
    expect(custom.skyBottomColor).toBe('#445566');
    expect(custom.skyMidColor).toBe('#445566');
    expect(custom.skyStops).toEqual(['#112233', '#445566', '#445566']);
    expect(custom.fogColor).toBe('#778899');

    const withMid = resolveEnvironmentLook(
      {
        preset: 'daylight',
        skyTopColor: '#112233',
        skyMidColor: '#223344',
        skyBottomColor: '#445566',
      },
      false
    );
    expect(withMid.skyMidColor).toBe('#223344');
    expect(withMid.skyStops).toEqual(['#112233', '#223344', '#445566']);

    const badColors = resolveEnvironmentLook(
      {
        preset: 'night-gallery',
        sunColor: '#fff',
        skyTopColor: 'red',
        skyBottomColor: '123456',
        fogColor: '#12345g',
      },
      false
    );
    expect(badColors.sunColor).toBe(ENV_PRESETS['night-gallery'].sunColor);
    expect(badColors.skyTopColor).toBe(ENV_PRESETS['night-gallery'].skyTopColor);
    expect(badColors.skyMidColor).toBe(ENV_PRESETS['night-gallery'].skyMidColor);
    expect(badColors.skyBottomColor).toBe(ENV_PRESETS['night-gallery'].skyBottomColor);
    expect(badColors.fogColor).toBe(ENV_PRESETS['night-gallery'].fogColor);
  });

  it('áp dụng chế độ lowQuality đúng cho daylight và các preset khác', () => {
    const lowDaylight = resolveEnvironmentLook({ preset: 'daylight' }, true);
    expect(lowDaylight.hemi).toBe(LOOK.lowHemi);
    expect(lowDaylight.sun).toBe(LOOK.lowSun);

    const lowDaylightCustom = resolveEnvironmentLook(
      { preset: 'daylight', hemiIntensity: 2.1 },
      true
    );
    expect(lowDaylightCustom.hemi).toBe(2.1);
    expect(lowDaylightCustom.sun).toBe(LOOK.lowSun);

    for (const key of ['exhibition', 'sunset', 'night-gallery']) {
      const res = resolveEnvironmentLook({ preset: key }, true);
      expect(res.hemi).toBe(1.1);
      expect(res.sun).toBe(ENV_PRESETS[key].sun);
    }

    const brightOther = resolveEnvironmentLook({ preset: 'sunset', hemiIntensity: 1.8 }, true);
    expect(brightOther.hemi).toBe(1.8);
  });
});
