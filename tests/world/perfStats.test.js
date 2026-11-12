import { describe, it, expect } from 'vitest';
import { PERF_STORAGE_KEY, createPerfStats, isTypingTarget, perfForcedByUrl, readPerfPref, savePerfPref } from '../../lib/world/perfStats.js';

const feed = (stats, start, step, n) => {
  let t = start;
  for (let i = 0; i < n; i += 1) { stats.frame(t); t += step; }
  return t - step;
};

describe('createPerfStats', () => {
  it('chưa đủ khung hình thì trả null', () => {
    const s = createPerfStats();
    expect(s.read(0)).toBeNull();
    s.frame(0);
    expect(s.read(0)).toBeNull();
  });

  it('60 khung/giây đều: fps 60, trung bình và tệ nhất 16.7 ms', () => {
    const s = createPerfStats();
    const last = feed(s, 0, 1000 / 60, 120);
    const r = s.read(last);
    expect(r.fps).toBeCloseTo(60, 0);
    expect(r.avgMs).toBeCloseTo(16.67, 1);
    expect(r.worstMs).toBeCloseTo(16.67, 1);
  });

  it('FPS lấy trung bình trong ~0,5 s gần nhất, không tính phần cũ hơn', () => {
    const s = createPerfStats();
    const t = feed(s, 0, 100, 20); // 10 fps, đến t=1900
    const last = feed(s, t + 10, 10, 60); // 100 fps trong 0,6 s
    expect(s.read(last).fps).toBeGreaterThan(95);
  });

  it('thời gian tệ nhất là khung chậm nhất trong 1 s, rồi trôi đi', () => {
    const s = createPerfStats();
    let t = feed(s, 0, 16, 10);
    t += 200; s.frame(t); // khung giật 200 ms
    t = feed(s, t + 16, 16, 10);
    expect(s.read(t).worstMs).toBeCloseTo(200, 0);
    t = feed(s, t + 16, 16, 100); // > 1 s sau
    expect(s.read(t).worstMs).toBeCloseTo(16, 0);
  });
});

describe('lưu / đọc tuỳ chọn', () => {
  const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };
  it('mặc định tắt, nhớ bật/tắt', () => {
    const st = mem();
    expect(readPerfPref(st)).toBe(false);
    savePerfPref(st, true);
    expect(st.getItem(PERF_STORAGE_KEY)).toBe('1');
    expect(readPerfPref(st)).toBe(true);
    savePerfPref(st, false);
    expect(readPerfPref(st)).toBe(false);
  });
  it('trình duyệt chặn lưu trữ thì không ném lỗi', () => {
    const bad = { getItem() { throw new Error('x'); }, setItem() { throw new Error('x'); } };
    expect(readPerfPref(bad)).toBe(false);
    expect(() => savePerfPref(bad, true)).not.toThrow();
    expect(readPerfPref(null)).toBe(false);
  });
});

describe('perfForcedByUrl', () => {
  it('chỉ ?fps=1 mới ép bật', () => {
    expect(perfForcedByUrl('?fps=1')).toBe(true);
    expect(perfForcedByUrl('?debug=1&fps=1')).toBe(true);
    expect(perfForcedByUrl('?fps=0')).toBe(false);
    expect(perfForcedByUrl('')).toBe(false);
  });
});

describe('isTypingTarget', () => {
  it('ô nhập và vùng soạn thảo thì true', () => {
    expect(isTypingTarget({ tagName: 'INPUT' })).toBe(true);
    expect(isTypingTarget({ tagName: 'TEXTAREA' })).toBe(true);
    expect(isTypingTarget({ tagName: 'SELECT' })).toBe(true);
    expect(isTypingTarget({ tagName: 'DIV', isContentEditable: true })).toBe(true);
    expect(isTypingTarget({ tagName: 'BODY' })).toBe(false);
    expect(isTypingTarget(null)).toBe(false);
  });
});
