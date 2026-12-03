// Góc nhìn của tour: thứ ba (camera sau lưng nhân vật, mặc định) hoặc thứ nhất (camera ở tầm mắt, nhân vật ẩn).
// Hàm thuần, không cần three.js; dùng trong components/CampusWorld3D.jsx.

export const THIRD_PERSON = 'third';
export const FIRST_PERSON = 'first';
export const VIEW_STORAGE_KEY = 'umt-tour-view';
export const EYE_HEIGHT = 1.6; // tầm mắt người đứng, tính từ sàn (m)
export const LOOK_PITCH_MAX = (80 * Math.PI) / 180; // ngước / cúi tối đa
export const LOOK_SENSITIVITY = 0.005; // rad mỗi px kéo
// Camera nằm trong vòng va chạm của người chơi (cách tường ≥ PLAYER_CLEARANCE), near nhỏ để khỏi cắt vật sát mặt
export const FIRST_PERSON_NEAR = 0.05;
export const THIRD_PERSON_NEAR = 0.1;

// Camera góc nhìn thứ ba trong nhà (trần phẳng đồng nhất 5,0 m — Phương án A)
export const THIRD_CAM_DEFAULT = { pitch: 0.28, dist: 6.8 };
export const THIRD_PITCH_RANGE = { min: 0.06, max: 0.48 };
export const THIRD_DIST_RANGE = { min: 3.2, max: 9.5 };
export const CEILING_CAM_CLEARANCE = 0.45;

const MODES = [THIRD_PERSON, FIRST_PERSON];

export const isFirstPerson = (mode) => mode === FIRST_PERSON;
export const toggleViewMode = (mode) => (isFirstPerson(mode) ? THIRD_PERSON : FIRST_PERSON);

export const readViewMode = (storage) => {
  try {
    const v = storage?.getItem(VIEW_STORAGE_KEY);
    return MODES.includes(v) ? v : THIRD_PERSON;
  } catch {
    return THIRD_PERSON;
  }
};

export const saveViewMode = (storage, mode) => {
  if (!MODES.includes(mode)) return;
  try { storage?.setItem(VIEW_STORAGE_KEY, mode); } catch { /* trình duyệt chặn: chỉ nhớ trong lượt xem này */ }
};

/**
 * Camera nào điều khiển khung hình: 'seat' (đang ngồi ghế) > 'picker' (đang chọn nhân vật: khung góc ba nhìn vào
 * mặt nhân vật) > chế độ đã chọn.
 */
export function cameraMode({ mode, seated = false, picking = false }) {
  if (seated) return 'seat';
  if (picking) return 'picker';
  return isFirstPerson(mode) ? FIRST_PERSON : THIRD_PERSON;
}

/** Nhân vật có hiện không với camera này */
export const playerVisible = (cam) => cam === THIRD_PERSON || cam === 'picker';

export const clampLookPitch = (p) => Math.max(-LOOK_PITCH_MAX, Math.min(LOOK_PITCH_MAX, p));

/**
 * Kẹp độ cao Y của camera góc nhìn thứ ba dưới trần nhà trừ khoảng hở CEILING_CAM_CLEARANCE.
 * Fallback về 5.0 m nếu ceilingHeight thiếu hoặc không hợp lệ (<= 2.6 m).
 */
export function clampThirdCamY(rawCamY, ceilingHeight = 5.0) {
  const ceil = typeof ceilingHeight === 'number' && Number.isFinite(ceilingHeight) && ceilingHeight > 2.6 ? ceilingHeight : 5.0;
  return Math.min(rawCamY, ceil - CEILING_CAM_CLEARANCE);
}

/**
 * Tư thế camera góc nhìn thứ nhất. yaw theo quy ước state.camYaw (hướng nhìn (−sin yaw, −cos yaw), như camera góc ba
 * nhìn từ sau lưng); pitch dương = ngước lên.
 * -> { eye, dir (vectơ đơn vị), target = eye + dir }
 */
export function firstPersonPose({ x, y = 0, z }, yaw, pitch) {
  const p = clampLookPitch(pitch);
  const c = Math.cos(p);
  const dir = { x: -Math.sin(yaw) * c, y: Math.sin(p), z: -Math.cos(yaw) * c };
  const eye = { x, y: y + EYE_HEIGHT, z };
  return { eye, dir, target: { x: eye.x + dir.x, y: eye.y + dir.y, z: eye.z + dir.z } };
}

/** Kéo dx, dy px → góc nhìn mới. Kéo phải = quay phải, kéo xuống = cúi xuống (cùng chiều góc nhìn thứ ba). */
export function dragLook({ yaw, pitch }, dx, dy, sensitivity = LOOK_SENSITIVITY) {
  return { yaw: yaw - dx * sensitivity, pitch: clampLookPitch(pitch - dy * sensitivity) };
}

// Quả cầu sáng của điểm tham quan / điểm thông tin: ở góc nhìn thứ nhất mắt có thể sát ngay quả cầu (đứng xem điểm
// cách ~1,8 m) – mờ dần khi gần hơn MARKER_FADE_FAR, ẩn hẳn khi gần hơn MARKER_FADE_NEAR (vẫn bấm / nhấn E được).
export const MARKER_FADE_NEAR = 1.2;
export const MARKER_FADE_FAR = 3;
export const markerFade = (distance) => Math.max(0, Math.min(1, (distance - MARKER_FADE_NEAR) / (MARKER_FADE_FAR - MARKER_FADE_NEAR)));
