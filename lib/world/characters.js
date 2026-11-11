// Danh sách nhân vật khai báo ở TOUR_DATA.characters. Phần này không phụ thuộc three.js để kiểm thử được.

export const CHARACTER_STORAGE_KEY = 'umt-tour-character';

export const hasCharacter = (characters, id) => characters.some((c) => c.id === id);

/** Nhân vật có mã id; mã lạ hoặc rỗng thì lấy nhân vật đầu danh sách */
export const findCharacter = (characters, id) => characters.find((c) => c.id === id) ?? characters[0] ?? null;

export const isFbxUrl = (url) => /\.fbx(\?|#|$)/i.test(url);

/** Vai trò của một hoạt cảnh theo tên clip: 'run' | 'walk' | 'idle' | null */
export const clipRole = (name) => {
  const n = name.toLowerCase();
  if (/run|chay|chạy/.test(n)) return 'run';
  if (/walk|di bo|đi/.test(n)) return 'walk';
  if (/idle|stand|dung|đứng/.test(n)) return 'idle';
  return null;
};

/**
 * Hoạt cảnh Mixamo không chọn "In Place" làm hông tiến dần rồi giật về đầu mỗi vòng lặp.
 * Trừ phần trôi ngang (x, z) của xương hông, giữ nguyên nhún lên xuống và lắc người. Clip lặp khép kín không đổi.
 */
export const removeRootDrift = (clip) => {
  clip.tracks.filter((t) => /hips\.position$/i.test(t.name)).forEach(({ times, values }) => {
    const keys = times.length;
    const span = times[keys - 1] - times[0];
    if (keys < 2 || span <= 0) return;
    [0, 2].forEach((axis) => {
      const drift = values[(keys - 1) * 3 + axis] - values[axis];
      for (let k = 0; k < keys; k++) values[k * 3 + axis] -= (drift * (times[k] - times[0])) / span;
    });
  });
};

/** localStorage có thể bị chặn (duyệt riêng tư, nhúng iframe): khi đó truy cập sẽ ném lỗi */
export const browserStorage = () => {
  try { return window.localStorage; } catch { return null; }
};

export const readSavedCharacterId = (storage) => {
  try { return storage?.getItem(CHARACTER_STORAGE_KEY) ?? null; } catch { return null; }
};

export const saveCharacterId = (storage, id) => {
  try { storage?.setItem(CHARACTER_STORAGE_KEY, id); } catch { /* không lưu được thì lần sau hỏi lại */ }
};
