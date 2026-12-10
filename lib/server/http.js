// Tiện ích dùng chung cho các route: không phụ thuộc Next, chỉ dùng Request/Response chuẩn.
import path from 'node:path';
import { createStore, HttpError } from './store.js';
import { createLimiter, ensureAuth, verifySession, SESSION_TTL_MS } from './auth.js';

export const COOKIE_NAME = 'umt_admin';
const MSG_NO_PASSWORD = 'Chưa đặt ADMIN_PASSWORD';

// Next đóng gói mỗi route riêng, biến cấp module không dùng chung được.
// Kho dữ liệu (kèm khoá ghi) và bộ giới hạn phải là một, nên giữ trên globalThis.
const shared = (globalThis[Symbol.for('umt.server')] ??= { stores: new Map(), limiter: null, passwordLimiter: null });

export function getStore() {
  const root = path.resolve(process.cwd(), process.env.STORAGE_DIR ?? './storage');
  let store = shared.stores.get(root);
  if (!store) {
    store = createStore(root);
    shared.stores.set(root, store);
  }
  return store;
}

export function getLimiter() {
  shared.limiter ??= createLimiter();
  return shared.limiter;
}

export function getPasswordLimiter() {
  shared.passwordLimiter ??= createLimiter();
  return shared.passwordLimiter;
}

export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
  });
}

// Bọc route: lỗi có `status` thành JSON tiếng Việt, lỗi khác thành 500.
// Không dùng instanceof: kho dùng chung có thể ném lỗi từ bản module của route khác.
export function route(fn) {
  return async (request, context) => {
    try {
      return await fn(request, context);
    } catch (e) {
      if (Number.isInteger(e?.status)) return json({ error: e.message }, e.status);
      console.error(e);
      return json({ error: 'Lỗi máy chủ' }, 500);
    }
  };
}

// Đọc thân request có giới hạn, kể cả khi không có Content-Length.
export async function readBody(request, maxBytes) {
  const tooLarge = () => new HttpError(413, 'Dữ liệu gửi lên quá lớn');
  if (Number(request.headers.get('content-length') ?? 0) > maxBytes) throw tooLarge();
  if (!request.body) return new Uint8Array(0);
  const chunks = [];
  let total = 0;
  const reader = request.body.getReader();
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      throw tooLarge();
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks, total);
}

export async function readJsonBody(request, maxBytes = 1024 * 1024, { optional = false } = {}) {
  const bytes = await readBody(request, maxBytes);
  if (optional && bytes.length === 0) return {};
  try {
    return JSON.parse(Buffer.from(bytes).toString('utf8'));
  } catch {
    throw new HttpError(400, 'Dữ liệu JSON không hợp lệ');
  }
}

export const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

export function readCookie(request, name = COOKIE_NAME) {
  for (const part of (request.headers.get('cookie') ?? '').split(';')) {
    const eq = part.indexOf('=');
    if (eq > 0 && part.slice(0, eq).trim() === name) return part.slice(eq + 1).trim();
  }
  return null;
}

function isHttps(request) {
  const proto = request.headers.get('x-forwarded-proto')?.split(',')[0].trim().toLowerCase();
  if (proto) return proto === 'https';
  try {
    return new URL(request.url).protocol === 'https:';
  } catch {
    return false;
  }
}

const cookieAttrs = (request, maxAge) =>
  `HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${isHttps(request) ? '; Secure' : ''}`;

export const sessionCookie = (request, token) =>
  `${COOKIE_NAME}=${token}; ${cookieAttrs(request, Math.floor(SESSION_TTL_MS / 1000))}`;

export const clearSessionCookie = (request) => `${COOKIE_NAME}=; ${cookieAttrs(request, 0)}`;

export const isTrustProxy = () => process.env.TRUST_PROXY === '1' || process.env.TRUST_PROXY === 'true';

// Khoá giới hạn theo từng khách. Next 15 không có request.ip; `next start` luôn điền x-forwarded-for bằng địa chỉ
// socket nếu client không gửi, nên mục CUỐI là mục do hạ tầng (không phải client) thêm vào. Khi bật TRUST_PROXY=1
// (sau reverse proxy tin cậy) thì ưu tiên thêm x-real-ip. Khoá vẫn có thể bị giả, nên các API công khai có thêm trần toàn cục.
export function clientKey(request) {
  if (isTrustProxy()) {
    const real = request.headers.get('x-real-ip')?.trim();
    if (real) return real;
  }
  const last = request.headers.get('x-forwarded-for')?.split(',').at(-1)?.trim();
  return last || 'direct';
}

export function originMatches(request) {
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host')?.split(',')[0].trim() || request.headers.get('host');
  if (!origin || !host) return false;
  try {
    const url = new URL(origin);
    // Dựng lại host theo cùng scheme để so khớp cổng mặc định (a.com:443) và chữ hoa/thường.
    return url.host === new URL(`${url.protocol}//${host}`).host;
  } catch {
    return false;
  }
}

// Endpoint khách công khai: nếu trình duyệt có gửi Origin thì bắt buộc phải khớp Host / URL của server.
export function publicOriginAllowed(request) {
  const origin = request.headers.get('origin');
  if (!origin) return true;
  let host = (isTrustProxy() ? request.headers.get('x-forwarded-host')?.split(',')[0].trim() : '') || request.headers.get('host');
  if (!host) {
    try {
      host = new URL(request.url).host;
    } catch {
      return false;
    }
  }
  try {
    const url = new URL(origin);
    return url.host === new URL(`${url.protocol}//${host}`).host;
  } catch {
    return false;
  }
}

export const getAuth = () => ensureAuth(getStore(), process.env.ADMIN_PASSWORD);

export const noPasswordResponse = () => json({ error: MSG_NO_PASSWORD }, 503);

export const hasSession = (request, auth) => verifySession(readCookie(request), auth.secret);

// Trả về Response lỗi, hoặc null nếu được phép. GET chỉ cần cookie; phương thức ghi cần thêm Origin khớp Host.
export async function requireAdmin(request) {
  const auth = await getAuth();
  if (!auth) return noPasswordResponse();
  if (!hasSession(request, auth)) return json({ error: 'Chưa đăng nhập' }, 401);
  const readOnly = request.method === 'GET' || request.method === 'HEAD';
  if (!readOnly && !originMatches(request)) return json({ error: 'Nguồn gửi không hợp lệ' }, 403);
  return null;
}

export function tooManyAttempts(retryAfterMs) {
  return json(
    { error: 'Sai quá nhiều lần, hãy thử lại sau', retryAfterMs },
    429,
    { 'Retry-After': String(Math.ceil(retryAfterMs / 1000)) },
  );
}

// Không đọc được từ thân request thì báo 400; trả về object đã kiểm tra.
export async function readObjectBody(request, maxBytes, options) {
  const body = await readJsonBody(request, maxBytes, options);
  if (!isPlainObject(body)) throw new HttpError(400, 'Dữ liệu JSON không hợp lệ');
  return body;
}

export function requireRevision(body) {
  if (!Number.isInteger(body.revision) || body.revision < 0) throw new HttpError(400, 'Thiếu revision');
  return body.revision;
}

export function getRateBucket(symbolKey) {
  const sym = Symbol.for(symbolKey);
  return (globalThis[sym] ??= new Map());
}

/** Giới hạn tần suất theo IP trong cửa sổ trượt `windowMs`, tự dọn mục hết hạn khi vượt `maxBuckets`. */
export function checkRateBucket(bucket, ip, maxCount, windowMs = 60000, maxBuckets = 5000) {
  const now = Date.now();
  const record = bucket.get(ip) ?? { count: 0, resetAt: now + windowMs };
  if (now > record.resetAt) {
    record.count = 0;
    record.resetAt = now + windowMs;
  }
  if (record.count >= maxCount) return false;
  record.count++;
  bucket.set(ip, record);
  if (bucket.size > maxBuckets) {
    for (const [k, v] of bucket.entries()) {
      if (now > v.resetAt) bucket.delete(k);
    }
  }
  return true;
}

const GLOBAL_RATE_KEY = '*global*';
const GLOBAL_RATE_FACTOR = 20;

/** Giới hạn theo khoá như `checkRateBucket`, cộng thêm trần toàn cục = 20 × giới hạn theo khoá (chống giả khoá). */
export function checkRateLimit(bucket, key, maxCount, windowMs = 60000, maxBuckets = 5000) {
  if (!checkRateBucket(bucket, key, maxCount, windowMs, maxBuckets)) return false;
  return checkRateBucket(bucket, GLOBAL_RATE_KEY, maxCount * GLOBAL_RATE_FACTOR, windowMs, maxBuckets);
}
