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
