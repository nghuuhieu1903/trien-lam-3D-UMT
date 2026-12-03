// Client helper quản lý danh tính khách tham quan (Visitor/Session ID) và gửi tương tác (Like, Comment, Analytics).
// Hoạt động an toàn trong cả môi trường SSR, trình duyệt chặn cookie/storage và môi trường test Node.js.

export const VISITOR_ID_RE = /^[A-Za-z0-9_-]{6,80}$/;

let memoryVisitorId = null;
let memorySessionId = null;
let memoryAuthorName = '';

function getStorage(type) {
  try {
    if (typeof window !== 'undefined' && window[type]) {
      return window[type];
    }
  } catch {
    // Trình duyệt chặn quyền truy cập storage (private mode / iframe sandbox)
  }
  return null;
}

function generateRandomId(prefix) {
  const ts = Date.now().toString(36);
  const rand = Math.random().toString(36).slice(2, 10);
  const tail = Math.random().toString(36).slice(2, 6);
  return `${prefix}_${ts}_${rand}${tail}`;
}

export function getVisitorId() {
  const storage = getStorage('localStorage');
  if (storage) {
    try {
      const existing = storage.getItem('umt_visitor_id');
      if (existing && VISITOR_ID_RE.test(existing)) {
        return existing;
      }
      const newId = generateRandomId('v');
      storage.setItem('umt_visitor_id', newId);
      return newId;
    } catch {
      // Fallback xuống memory
    }
  }
  if (!memoryVisitorId || !VISITOR_ID_RE.test(memoryVisitorId)) {
    memoryVisitorId = generateRandomId('v');
  }
  return memoryVisitorId;
}

export function getSessionId() {
  const storage = getStorage('sessionStorage');
  if (storage) {
    try {
      const existing = storage.getItem('umt_session_id');
      if (existing && VISITOR_ID_RE.test(existing)) {
        return existing;
      }
      const newId = generateRandomId('s');
      storage.setItem('umt_session_id', newId);
      return newId;
    } catch {
      // Fallback xuống memory
    }
  }
  if (!memorySessionId || !VISITOR_ID_RE.test(memorySessionId)) {
    memorySessionId = generateRandomId('s');
  }
  return memorySessionId;
}

export function getSavedAuthorName() {
  const storage = getStorage('localStorage');
  if (storage) {
    try {
      return (storage.getItem('umt_visitor_name') || '').trim();
    } catch {
      // Fallback xuống memory
    }
  }
  return memoryAuthorName;
}

export function saveAuthorName(name) {
  const cleaned = typeof name === 'string' ? name.trim().slice(0, 50) : '';
  memoryAuthorName = cleaned;
  const storage = getStorage('localStorage');
  if (storage) {
    try {
      if (cleaned) {
        storage.setItem('umt_visitor_name', cleaned);
      } else {
        storage.removeItem('umt_visitor_name');
      }
    } catch {
      // Bỏ qua lỗi storage
    }
  }
  return cleaned;
}

export function sendAnalyticsHit(payload) {
  if (typeof fetch !== 'function') {
    return Promise.resolve(null);
  }
  try {
    const visitorId = getVisitorId();
    const sessionId = getSessionId();
    return fetch('/api/analytics/hit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ visitorId, sessionId, ...payload }),
      keepalive: true,
    }).catch(() => null);
  } catch {
    return Promise.resolve(null);
  }
}

export async function fetchExhibitEngagement(imageId) {
  if (!imageId || typeof imageId !== 'string' || typeof fetch !== 'function') {
    return null;
  }
  try {
    const visitorId = getVisitorId();
    const res = await fetch(
      `/api/engagement?imageId=${encodeURIComponent(imageId)}&visitorId=${encodeURIComponent(visitorId)}`,
    );
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

export async function toggleExhibitLike(imageId, authorName) {
  if (!imageId || typeof imageId !== 'string') {
    throw new Error('Thiếu imageId');
  }
  if (typeof fetch !== 'function') {
    return { ok: false };
  }
  const visitorId = getVisitorId();
  const res = await fetch('/api/engagement', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'like', imageId, visitorId, authorName }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Không thể thả tim');
  }
  return await res.json();
}

export async function submitExhibitComment(imageId, authorName, content) {
  if (!imageId || typeof imageId !== 'string') {
    throw new Error('Thiếu imageId');
  }
  if (typeof fetch !== 'function') {
    return { ok: false };
  }
  const visitorId = getVisitorId();
  const res = await fetch('/api/engagement', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action: 'comment', imageId, visitorId, authorName, content }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || 'Không thể gửi bình luận');
  }
  return await res.json();
}
