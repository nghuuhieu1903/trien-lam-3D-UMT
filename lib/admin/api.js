// Gọi API quản trị. Lỗi ném dưới dạng ApiError { status, message } với thông báo tiếng Việt.

export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

function defaultMessage(status, data) {
  if (status === 401) return 'Phiên đăng nhập đã hết hạn, hãy đăng nhập lại';
  if (status === 409) return 'Có người vừa sửa, tải lại để xem';
  if (status === 413) return 'Dữ liệu gửi lên quá lớn';
  if (status === 415) return 'File không phải ảnh WebP, JPEG hoặc PNG';
  if (status === 429) {
    const ms = Number(data?.retryAfterMs);
    const min = Number.isFinite(ms) && ms > 0 ? Math.max(1, Math.ceil(ms / 60000)) : 1;
    return `Thử sai quá nhiều lần, hãy đợi khoảng ${min} phút rồi thử lại`;
  }
  return `Có lỗi xảy ra (mã ${status})`;
}

let onUnauthorized = null;
// AdminApp đăng ký để quay về form đăng nhập khi phiên hết hạn giữa chừng.
export function setUnauthorizedHandler(fn) {
  onUnauthorized = fn;
}

// fetch tiêm được để test (mặc định dùng fetch toàn cục).
let fetchImpl = null;
export function setFetchForTest(fn) {
  fetchImpl = fn;
}

const TIMEOUT_JSON_MS = 30_000;
const TIMEOUT_UPLOAD_MS = 180_000;

async function request(url, { method = 'GET', body, form, cache, quiet401 = false, timeoutMs } = {}) {
  const init = { method, credentials: 'same-origin' };
  if (cache) init.cache = cache;
  if (form) {
    init.body = form;
  } else if (body !== undefined) {
    init.headers = { 'Content-Type': 'application/json' };
    init.body = JSON.stringify(body);
  }
  const controller = new AbortController();
  init.signal = controller.signal;
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs ?? (form ? TIMEOUT_UPLOAD_MS : TIMEOUT_JSON_MS));
  let res;
  let text;
  try {
    res = await (fetchImpl || fetch)(url, init);
    text = await res.text();
  } catch {
    throw timedOut
      ? new ApiError(0, 'Máy chủ không phản hồi, vui lòng thử lại')
      : new ApiError(0, 'Không kết nối được máy chủ, kiểm tra mạng rồi thử lại');
  } finally {
    clearTimeout(timer);
  }
  let data = null;
  let parsed = true;
  if (text && text.trim()) {
    try {
      data = JSON.parse(text);
    } catch {
      parsed = false;
    }
  }
  if (!res.ok) {
    const message = (typeof data?.error === 'string' && data.error) || defaultMessage(res.status, data);
    if (res.status === 401 && !quiet401) onUnauthorized?.();
    throw new ApiError(res.status, message);
  }
  if (!parsed) throw new ApiError(res.status, 'Máy chủ trả về dữ liệu không hợp lệ');
  return data;
}

export const getSession = () => request('/api/session', { cache: 'no-store' });
export const login = (password) => request('/api/login', { method: 'POST', body: { password }, quiet401: true });
export const logout = () => request('/api/logout', { method: 'POST' });
export const changePassword = (current, next) => request('/api/password', { method: 'POST', body: { current, next } });

export function uploadImage({ large, small, meta = {} }) {
  const form = new FormData();
  form.append('large', large, 'large.webp');
  form.append('small', small, 'small.webp');
  for (const k of ['title', 'tag', 'caption', 'description', 'credit', 'achievement', 'author', 'year', 'link', 'folder', 'w', 'h']) {
    if (meta[k] !== undefined && meta[k] !== null) form.append(k, String(meta[k]));
  }
  return request('/api/upload', { method: 'POST', form });
}

export function uploadAssetImage({ large, small, w, h }) {
  const form = new FormData();
  form.append('assetOnly', '1');
  form.append('large', large, 'large.webp');
  form.append('small', small, 'small.webp');
  if (w !== undefined && w !== null) form.append('w', String(w));
  if (h !== undefined && h !== null) form.append('h', String(h));
  return request('/api/upload', { method: 'POST', form });
}

export function uploadBinaryAsset(file) {
  const form = new FormData();
  form.append('file', file);
  return request('/api/assets', { method: 'POST', form });
}
export const updateImage = (id, patch) => request(`/api/images/${encodeURIComponent(id)}`, { method: 'PUT', body: patch });
export const deleteImage = (id) => request(`/api/images/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const deleteImagesBulk = (ids) =>
  request('/api/images/bulk-delete', { method: 'POST', body: { ids } });

// /data có max-age=60: admin phải luôn thấy dữ liệu mới.
export async function getPublic() {
  const [images, exhibits, site, layout] = await Promise.all(
    ['images', 'exhibits', 'site', 'layout'].map((n) => request(`/data/${n}.json`, { cache: 'no-store' })),
  );
  return { images, exhibits, site, layout };
}
export const saveExhibits = (data) => request('/api/exhibits', { method: 'PUT', body: data });
export const getDraft = () => request('/api/layout/draft', { cache: 'no-store' });
export const saveDraft = ({ revision, site, layout }) => request('/api/layout/draft', { method: 'PUT', body: { revision, site, layout } });
export const publish = (revision) => request('/api/layout/publish', { method: 'POST', body: revision === undefined ? {} : { revision } });
export const listPieces = () => request('/api/rooms', { cache: 'no-store' });
export const listBackups = (name) => request(`/api/backups${name ? `?name=${encodeURIComponent(name)}` : ''}`, { cache: 'no-store' });
export const restoreBackup = (name) => request(`/api/backups/${encodeURIComponent(name)}/restore`, { method: 'POST' });
export const getDashboard = () => request('/api/admin/dashboard', { cache: 'no-store' });
export const moderateComment = (body) => request('/api/admin/dashboard', { method: 'PATCH', body });
export const listStudioBlueprints = () => request('/api/studio-3d/blueprints', { cache: 'no-store' });
export const buildStudio3DRoom = (form) => request('/api/studio-3d/build', { method: 'POST', form });
export const syncStudio3DToUnity = (body) => request('/api/studio-3d/unity-sync', { method: 'POST', body, timeoutMs: 180_000 });
