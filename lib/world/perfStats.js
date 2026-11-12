// Thông số khung hình cho bảng FPS (components/world/PerfOverlay.jsx). Hàm thuần, không cần three.js.

export const PERF_STORAGE_KEY = 'umt-tour-perf';
export const FPS_WINDOW_MS = 500; // FPS lấy trung bình trong khoảng này
export const FRAME_WINDOW_MS = 1000; // thời gian khung trung bình / tệ nhất trong khoảng này

/** Bộ đếm khung hình: frame(nowMs) mỗi khung vẽ; read(nowMs) trả { fps, avgMs, worstMs } hoặc null nếu chưa đủ dữ liệu. */
export function createPerfStats() {
  let samples = []; // { t, dt }
  let prev = null;
  return {
    frame(now) {
      if (prev != null) samples.push({ t: now, dt: now - prev });
      prev = now;
      const cut = now - FRAME_WINDOW_MS;
      let i = 0;
      while (i < samples.length && samples[i].t < cut) i += 1;
      if (i > 0) samples = samples.slice(i);
    },
    read(now) {
      const win = samples.filter((s) => s.t >= now - FRAME_WINDOW_MS);
      if (!win.length) return null;
      const recent = win.filter((s) => s.t >= now - FPS_WINDOW_MS);
      const fpsSet = recent.length ? recent : win.slice(-1);
      const fpsSpan = fpsSet.reduce((a, s) => a + s.dt, 0);
      const total = win.reduce((a, s) => a + s.dt, 0);
      return {
        fps: fpsSpan > 0 ? (fpsSet.length * 1000) / fpsSpan : 0,
        avgMs: total / win.length,
        worstMs: win.reduce((m, s) => Math.max(m, s.dt), 0),
      };
    },
    reset() { samples = []; prev = null; },
  };
}

export const readPerfPref = (storage) => {
  try { return storage?.getItem(PERF_STORAGE_KEY) === '1'; } catch { return false; }
};

export const savePerfPref = (storage, on) => {
  try { storage?.setItem(PERF_STORAGE_KEY, on ? '1' : '0'); } catch { /* trình duyệt chặn: chỉ nhớ trong lượt xem này */ }
};

export const perfForcedByUrl = (search) => new URLSearchParams(search || '').get('fps') === '1';

/** Phím tắt không được ăn phím khi đang gõ chữ. */
export const isTypingTarget = (t) => !!t && (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || t.isContentEditable === true);
