import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, getSession, syncStudio3DToUnity, setFetchForTest, uploadBinaryAsset } from '../../lib/admin/api.js';

// fetch thật reject với AbortError khi signal bị abort; giả lập đúng như vậy.
const hangingFetch = (onInit) => (url, init) => {
  onInit?.(init);
  return new Promise((_, reject) => {
    init.signal.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
  });
};

const jsonRes = (status, text) => ({ ok: status >= 200 && status < 300, status, text: async () => text });

describe('request: timeout, lỗi mạng, JSON hỏng', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    setFetchForTest(null);
    vi.useRealTimers();
  });

  it('hết 30 giây → ApiError status 0 và abort fetch', async () => {
    let signal;
    setFetchForTest(hangingFetch((init) => { signal = init.signal; }));
    const p = getSession().catch((e) => e);
    await vi.advanceTimersByTimeAsync(29_999);
    expect(signal.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(2);
    const err = await p;
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(0);
    expect(err.message).toBe('Máy chủ không phản hồi, vui lòng thử lại');
    expect(signal.aborted).toBe(true);
  });

  it('syncStudio3DToUnity (≈35 MB) không hết giờ ở 30 giây', async () => {
    let signal;
    setFetchForTest(hangingFetch((init) => { signal = init.signal; }));
    const p = syncStudio3DToUnity({ a: 1 }).catch((e) => e);
    await vi.advanceTimersByTimeAsync(30_001);
    expect(signal.aborted).toBe(false);
    await vi.advanceTimersByTimeAsync(150_000);
    expect(signal.aborted).toBe(true);
    expect(await p).toBeInstanceOf(ApiError);
  });

  it('upload (form) chờ tới 180 giây', async () => {
    setFetchForTest(hangingFetch());
    const p = uploadBinaryAsset(new Blob(['x'])).catch((e) => e);
    await vi.advanceTimersByTimeAsync(100_000);
    let settled = false;
    p.then(() => { settled = true; });
    await vi.advanceTimersByTimeAsync(0);
    expect(settled).toBe(false);
    await vi.advanceTimersByTimeAsync(80_001);
    expect((await p).message).toBe('Máy chủ không phản hồi, vui lòng thử lại');
  });

  it('fetch reject → thông báo lỗi mạng', async () => {
    setFetchForTest(() => Promise.reject(new TypeError('Failed to fetch')));
    const err = await getSession().catch((e) => e);
    expect(err.status).toBe(0);
    expect(err.message).toBe('Không kết nối được máy chủ, kiểm tra mạng rồi thử lại');
  });

  it('2xx nhưng thân không phải JSON → dữ liệu không hợp lệ', async () => {
    setFetchForTest(async () => jsonRes(200, '<html>oops</html>'));
    const err = await getSession().catch((e) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err.status).toBe(200);
    expect(err.message).toBe('Máy chủ trả về dữ liệu không hợp lệ');
  });

  it('2xx thân rỗng → null', async () => {
    setFetchForTest(async () => jsonRes(204, ''));
    expect(await getSession()).toBeNull();
  });

  it('2xx JSON hợp lệ → dữ liệu', async () => {
    setFetchForTest(async () => jsonRes(200, '{"a":1}'));
    expect(await getSession()).toEqual({ a: 1 });
  });

  it('lỗi 4xx thân không phải JSON vẫn ra thông báo mặc định', async () => {
    setFetchForTest(async () => jsonRes(409, 'x'));
    const err = await getSession().catch((e) => e);
    expect(err.status).toBe(409);
    expect(err.message).toBe('Có người vừa sửa, tải lại để xem');
  });
});
