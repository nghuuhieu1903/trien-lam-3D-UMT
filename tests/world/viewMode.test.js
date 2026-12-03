import { describe, it, expect } from 'vitest';
import {
  CEILING_CAM_CLEARANCE,
  EYE_HEIGHT,
  FIRST_PERSON,
  LOOK_PITCH_MAX,
  THIRD_CAM_DEFAULT,
  THIRD_DIST_RANGE,
  THIRD_PERSON,
  THIRD_PITCH_RANGE,
  VIEW_STORAGE_KEY,
  cameraMode,
  clampLookPitch,
  clampThirdCamY,
  dragLook,
  firstPersonPose,
  isFirstPerson,
  markerFade,
  MARKER_FADE_FAR,
  MARKER_FADE_NEAR,
  playerVisible,
  readViewMode,
  saveViewMode,
  toggleViewMode,
} from '../../lib/world/viewMode.js';

const memoryStorage = (init = {}) => {
  const data = { ...init };
  return { getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); }, data };
};
const throwing = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };

describe('chế độ góc nhìn – lưu và đọc', () => {
  it('mặc định là góc nhìn thứ ba', () => {
    expect(readViewMode(memoryStorage())).toBe(THIRD_PERSON);
    expect(readViewMode(null)).toBe(THIRD_PERSON);
  });
  it('lưu rồi đọc lại góc nhìn thứ nhất', () => {
    const s = memoryStorage();
    saveViewMode(s, FIRST_PERSON);
    expect(s.data[VIEW_STORAGE_KEY]).toBe(FIRST_PERSON);
    expect(readViewMode(s)).toBe(FIRST_PERSON);
  });
  it('giá trị lạ trong bộ nhớ thì về góc nhìn thứ ba', () => {
    expect(readViewMode(memoryStorage({ [VIEW_STORAGE_KEY]: 'top-down' }))).toBe(THIRD_PERSON);
  });
  it('trình duyệt chặn localStorage: không ném lỗi', () => {
    expect(readViewMode(throwing)).toBe(THIRD_PERSON);
    expect(() => saveViewMode(throwing, FIRST_PERSON)).not.toThrow();
    expect(() => saveViewMode(null, FIRST_PERSON)).not.toThrow();
  });
  it('không lưu giá trị lạ', () => {
    const s = memoryStorage();
    saveViewMode(s, 'xyz');
    expect(s.data[VIEW_STORAGE_KEY]).toBeUndefined();
  });
  it('đổi qua lại giữa hai góc nhìn', () => {
    expect(toggleViewMode(THIRD_PERSON)).toBe(FIRST_PERSON);
    expect(toggleViewMode(FIRST_PERSON)).toBe(THIRD_PERSON);
    expect(toggleViewMode(undefined)).toBe(FIRST_PERSON);
    expect(isFirstPerson(FIRST_PERSON)).toBe(true);
    expect(isFirstPerson(THIRD_PERSON)).toBe(false);
  });
});

describe('camera nào thắng', () => {
  it('đang ngồi: camera ghế thắng mọi chế độ', () => {
    expect(cameraMode({ mode: FIRST_PERSON, seated: true, picking: false })).toBe('seat');
    expect(cameraMode({ mode: THIRD_PERSON, seated: true, picking: true })).toBe('seat');
  });
  it('đang chọn nhân vật: tạm dùng khung hình góc nhìn thứ ba nhìn vào nhân vật', () => {
    expect(cameraMode({ mode: FIRST_PERSON, seated: false, picking: true })).toBe('picker');
  });
  it('còn lại theo chế độ đã chọn', () => {
    expect(cameraMode({ mode: FIRST_PERSON })).toBe(FIRST_PERSON);
    expect(cameraMode({ mode: THIRD_PERSON })).toBe(THIRD_PERSON);
    expect(cameraMode({ mode: 'lạ' })).toBe(THIRD_PERSON);
  });
  it('nhân vật ẩn khi ngồi và khi ở góc nhìn thứ nhất, hiện khi chọn nhân vật', () => {
    expect(playerVisible('seat')).toBe(false);
    expect(playerVisible(FIRST_PERSON)).toBe(false);
    expect(playerVisible('picker')).toBe(true);
    expect(playerVisible(THIRD_PERSON)).toBe(true);
  });
});

describe('firstPersonPose – camera ở tầm mắt', () => {
  it('mắt cao 1,6 m ngay trên chỗ đứng', () => {
    expect(EYE_HEIGHT).toBeCloseTo(1.6, 6);
    const p = firstPersonPose({ x: 3, z: -2 }, 0, 0);
    expect(p.eye).toEqual({ x: 3, y: EYE_HEIGHT, z: -2 });
  });
  it('yaw theo quy ước state.camYaw: nhìn về (−sin, −cos)', () => {
    // camYaw 0: camera góc ba ở phía +Z của người chơi, nhìn về −Z → góc nhất cũng nhìn về −Z
    const a = firstPersonPose({ x: 0, z: 0 }, 0, 0);
    expect(a.dir.x).toBeCloseTo(0, 9);
    expect(a.dir.y).toBeCloseTo(0, 9);
    expect(a.dir.z).toBeCloseTo(-1, 9);
    // camYaw −π/2 (SPAWN_VIEW): nhìn về +X (Đông)
    const b = firstPersonPose({ x: 0, z: 0 }, -Math.PI / 2, 0);
    expect(b.dir.x).toBeCloseTo(1, 9);
    expect(b.dir.z).toBeCloseTo(0, 9);
  });
  it('pitch dương ngước lên, âm cúi xuống; hướng nhìn là vectơ đơn vị; target = eye + dir', () => {
    const up = firstPersonPose({ x: 1, z: 1 }, 0.7, 0.4);
    expect(up.dir.y).toBeCloseTo(Math.sin(0.4), 9);
    expect(Math.hypot(up.dir.x, up.dir.y, up.dir.z)).toBeCloseTo(1, 9);
    expect(up.target.x).toBeCloseTo(up.eye.x + up.dir.x, 9);
    expect(up.target.y).toBeCloseTo(up.eye.y + up.dir.y, 9);
    expect(up.target.z).toBeCloseTo(up.eye.z + up.dir.z, 9);
    expect(firstPersonPose({ x: 0, z: 0 }, 0, -0.3).dir.y).toBeLessThan(0);
  });
  it('sàn cao hơn 0 thì mắt cao theo sàn', () => {
    expect(firstPersonPose({ x: 0, y: 0.5, z: 0 }, 0, 0).eye.y).toBeCloseTo(0.5 + EYE_HEIGHT, 9);
  });
  it('pitch vượt giới hạn thì bị kẹp', () => {
    const p = firstPersonPose({ x: 0, z: 0 }, 0, 3);
    expect(p.dir.y).toBeCloseTo(Math.sin(LOOK_PITCH_MAX), 9);
  });
});

describe('dragLook – kéo chuột / vuốt để nhìn', () => {
  it('giới hạn ngước / cúi khoảng ±80°', () => {
    expect(LOOK_PITCH_MAX).toBeCloseTo((80 * Math.PI) / 180, 6);
    expect(clampLookPitch(2)).toBeCloseTo(LOOK_PITCH_MAX, 9);
    expect(clampLookPitch(-2)).toBeCloseTo(-LOOK_PITCH_MAX, 9);
    expect(clampLookPitch(0.2)).toBeCloseTo(0.2, 9);
  });
  it('kéo sang phải thì quay phải (cùng chiều góc nhìn thứ ba: yaw giảm)', () => {
    const r = dragLook({ yaw: 0, pitch: 0 }, 100, 0);
    expect(r.yaw).toBeLessThan(0);
    expect(r.pitch).toBe(0);
    // hướng nhìn mới lệch về bên phải (rx = cos yaw, rz = −sin yaw) của hướng cũ
    const d = firstPersonPose({ x: 0, z: 0 }, r.yaw, 0).dir;
    expect(d.x * Math.cos(0) + d.z * -Math.sin(0)).toBeGreaterThan(0);
  });
  it('kéo xuống thì cúi xuống, kéo lên thì ngước lên', () => {
    expect(dragLook({ yaw: 0, pitch: 0 }, 0, 50).pitch).toBeLessThan(0);
    expect(dragLook({ yaw: 0, pitch: 0 }, 0, -50).pitch).toBeGreaterThan(0);
  });
  it('kéo rất xa vẫn không quá giới hạn pitch', () => {
    expect(dragLook({ yaw: 0, pitch: 0 }, 0, -100000).pitch).toBeCloseTo(LOOK_PITCH_MAX, 9);
    expect(dragLook({ yaw: 0, pitch: 0 }, 0, 100000).pitch).toBeCloseTo(-LOOK_PITCH_MAX, 9);
  });
  it('độ nhạy chỉnh được', () => {
    expect(dragLook({ yaw: 1, pitch: 0 }, 10, 0, 0.01).yaw).toBeCloseTo(0.9, 9);
  });
});

describe('markerFade – quả cầu sáng sát mắt mờ dần (góc nhìn thứ nhất)', () => {
  it('xa thì rõ hẳn, sát mắt thì ẩn, ở giữa mờ dần tăng theo khoảng cách', () => {
    expect(markerFade(10)).toBe(1);
    expect(markerFade(MARKER_FADE_FAR)).toBe(1);
    expect(markerFade(MARKER_FADE_NEAR)).toBe(0);
    expect(markerFade(0.2)).toBe(0);
    const mid = markerFade((MARKER_FADE_NEAR + MARKER_FADE_FAR) / 2);
    expect(mid).toBeGreaterThan(0);
    expect(mid).toBeLessThan(1);
    expect(markerFade(MARKER_FADE_NEAR + 0.1)).toBeLessThan(markerFade(MARKER_FADE_NEAR + 0.5));
  });
  it('đứng xem điểm (cách ~1,8 m) thì quả cầu đã mờ bớt', () => {
    expect(markerFade(1.8)).toBeLessThan(0.6);
  });
});

describe('camera góc nhìn thứ ba trong nhà (Phương án A)', () => {
  it('hằng số mặc định, dải pitch/dist và khoảng hở trần đúng đặc tả', () => {
    expect(THIRD_CAM_DEFAULT).toEqual({ pitch: 0.28, dist: 6.8 });
    expect(THIRD_PITCH_RANGE).toEqual({ min: 0.06, max: 0.48 });
    expect(THIRD_DIST_RANGE).toEqual({ min: 3.2, max: 9.5 });
    expect(CEILING_CAM_CLEARANCE).toBe(0.45);
  });

  it('độ cao mặc định nằm thoải mái dưới trần 5,0 m và không bị cắt bởi clampThirdCamY', () => {
    const defY = 1.4 + Math.sin(THIRD_CAM_DEFAULT.pitch) * THIRD_CAM_DEFAULT.dist;
    expect(defY).toBeGreaterThan(2.5);
    expect(defY).toBeLessThan(5.0 - CEILING_CAM_CLEARANCE);
    expect(clampThirdCamY(defY, 5.0)).toBeCloseTo(defY, 9);
  });

  it('kẹp độ cao camera tối đa xuống trần trừ khoảng hở (4,55 m với trần 5,0 m)', () => {
    const maxRawY = 1.4 + Math.sin(THIRD_PITCH_RANGE.max) * THIRD_DIST_RANGE.max;
    expect(clampThirdCamY(maxRawY, 5.0)).toBeCloseTo(4.55, 6);
  });

  it('fallback về trần 5,0 m khi ceilingHeight là null, undefined, NaN hoặc <= 2,6; giữ nguyên khi thấp hơn trần', () => {
    expect(clampThirdCamY(6.2, null)).toBeCloseTo(4.55, 6);
    expect(clampThirdCamY(6.2, undefined)).toBeCloseTo(4.55, 6);
    expect(clampThirdCamY(6.2)).toBeCloseTo(4.55, 6);
    expect(clampThirdCamY(6.2, Number.NaN)).toBeCloseTo(4.55, 6);
    expect(clampThirdCamY(6.2, Number.POSITIVE_INFINITY)).toBeCloseTo(4.55, 6);
    expect(clampThirdCamY(6.2, 2.6)).toBeCloseTo(4.55, 6);
    expect(clampThirdCamY(6.2, 1.8)).toBeCloseTo(4.55, 6);
    expect(clampThirdCamY(2.2, 5.0)).toBe(2.2);
    expect(clampThirdCamY(6.2, 4.0)).toBeCloseTo(4.0 - CEILING_CAM_CLEARANCE, 6);
  });
});
