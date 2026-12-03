// Thiết lập hình ảnh dùng chung cho cảnh 3D (tour và xem thử trong trang quản trị): tone mapping, phản chiếu môi
// trường (PMREM từ RoomEnvironment), anisotropy cho texture bề mặt. Gọi sau khi tạo renderer + scene; hàm trả về dùng
// để giải phóng environment map.
//
// Tone mapping: Khronos PBR Neutral giữ đúng sắc màu nhận diện (xanh / đỏ UMT) hơn ACES / AgX (hai cái này ngả màu
// và làm nhạt màu bão hoà), vẫn nén vùng sáng mềm.
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { setSurfaceAnisotropy, surfaceQuality } from '../rooms/surfaces.js';

export const LOOK = Object.freeze({
  exposure: 1.0,
  envIntensity: 0.25, // phản chiếu + ánh sáng môi trường (nhân với vật liệu); cao hơn thì bóng nắng nhạt đi
  // đèn của tour (CampusWorld3D) sau khi chuyển sang PBR
  hemi: 0.5,
  // mặt đất của đèn bán cầu: xám ấm trung tính (trước là xanh cỏ – trần nhìn xuống ám xanh lá)
  hemiGround: '#cfc8b8',
  sun: 2.9,
  sunColor: '#fff8ec',
  // máy vẽ bằng CPU (surfaceQuality() 'low': vật liệu Lambert, không phản chiếu môi trường) – đèn như trước khi có PBR
  lowHemi: 1.6,
  lowSun: 2.4,
  lowPreviewHemi: 1.5,
  lowPreviewSun: 1.4,
  // đèn của khung xem thử phòng (RoomView3D)
  previewHemi: 0.9,
  previewSun: 1.3,
});

// 4 cấu hình ánh sáng & bầu trời chuẩn UMT dùng cho Tour và trình cấu hình môi trường (/admin)
export const ENV_PRESETS = Object.freeze({
  daylight: Object.freeze({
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
  }),
  exhibition: Object.freeze({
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
  }),
  sunset: Object.freeze({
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
  }),
  'night-gallery': Object.freeze({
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
  }),
});

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;
const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
const isFiniteNum = (v) => typeof v === 'number' && Number.isFinite(v);
const pickHex = (v, fallback) => (typeof v === 'string' && HEX_COLOR_RE.test(v) ? v : fallback);

/**
 * Chuẩn hoá cấu hình môi trường từ preset và tuỳ biến an toàn (kẹp ngưỡng số, lọc màu hex, hỗ trợ chế độ lowQuality).
 */
export function resolveEnvironmentLook(envSettings, lowQuality = surfaceQuality() === 'low') {
  const presetKey = envSettings && typeof envSettings.preset === 'string' && Object.hasOwn(ENV_PRESETS, envSettings.preset)
    ? envSettings.preset
    : 'daylight';
  const base = ENV_PRESETS[presetKey];

  const exposure = isFiniteNum(envSettings?.exposure)
    ? clamp(envSettings.exposure, 0.4, 2.0)
    : base.exposure;

  const hasSun = isFiniteNum(envSettings?.sunIntensity);
  const hasHemi = isFiniteNum(envSettings?.hemiIntensity);
  let sun = hasSun ? clamp(envSettings.sunIntensity, 0, 5) : base.sun;
  let hemi = hasHemi ? clamp(envSettings.hemiIntensity, 0, 3) : base.hemi;

  if (lowQuality) {
    if (presetKey === 'daylight') {
      if (!hasHemi) hemi = LOOK.lowHemi;
      if (!hasSun) sun = LOOK.lowSun;
    } else {
      hemi = Math.max(hemi, 1.1);
    }
  }

  const sunColor = pickHex(envSettings?.sunColor, base.sunColor);
  const skyTopColor = pickHex(envSettings?.skyTopColor, base.skyTopColor);
  const skyBottomColor = pickHex(envSettings?.skyBottomColor, base.skyBottomColor);
  const hasCustomMid = typeof envSettings?.skyMidColor === 'string' && HEX_COLOR_RE.test(envSettings.skyMidColor);
  const skyChanged = skyTopColor !== base.skyTopColor || skyBottomColor !== base.skyBottomColor;
  const skyMidColor = hasCustomMid
    ? envSettings.skyMidColor
    : (skyChanged ? skyBottomColor : base.skyMidColor);
  const fogColor = pickHex(envSettings?.fogColor, base.fogColor);

  return {
    preset: presetKey,
    exposure,
    envIntensity: base.envIntensity,
    hemi,
    hemiGround: base.hemiGround,
    sun,
    sunColor,
    skyTopColor,
    skyMidColor,
    skyBottomColor,
    skyStops: [skyTopColor, skyMidColor, skyBottomColor],
    fogColor,
  };
}

// Cường độ đèn theo chất lượng đang dùng: { hemi, sun, previewHemi, previewSun }
export function lookLights() {
  const low = surfaceQuality() === 'low';
  return {
    hemi: low ? LOOK.lowHemi : LOOK.hemi,
    sun: low ? LOOK.lowSun : LOOK.sun,
    previewHemi: low ? LOOK.lowPreviewHemi : LOOK.previewHemi,
    previewSun: low ? LOOK.lowPreviewSun : LOOK.previewSun,
  };
}

export function applyRenderLook(THREE, renderer, scene, { exposure = LOOK.exposure, envIntensity = LOOK.envIntensity } = {}) {
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = exposure;
  setSurfaceAnisotropy(Math.min(8, renderer.capabilities.getMaxAnisotropy?.() ?? 1));
  if (surfaceQuality() === 'low') return () => {}; // Lambert không dùng scene.environment: khỏi tạo PMREM (chậm trên CPU)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  const env = pmrem.fromScene(room, 0.04).texture;
  room.dispose?.();
  pmrem.dispose();
  scene.environment = env;
  scene.environmentIntensity = envIntensity;
  return () => {
    if (scene.environment === env) scene.environment = null;
    env.dispose();
  };
}
