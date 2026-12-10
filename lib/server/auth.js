// Mật khẩu admin, phiên ký HMAC và giới hạn số lần đăng nhập sai.
import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

export const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
export const LOCK_MS = 15 * 60 * 1000;
export const MAX_PASSWORD_LENGTH = 256;
const MAX_FAILS = 5;
const MAX_GLOBAL_FAILS = 20;
const KEY_LEN = 32;

export function hashPassword(password) {
  if (typeof password !== 'string' || password.length === 0 || password.length > MAX_PASSWORD_LENGTH) {
    throw new Error('Độ dài mật khẩu không hợp lệ');
  }
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, KEY_LEN).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

export function verifyPassword(password, stored) {
  if (typeof password !== 'string' || password.length > MAX_PASSWORD_LENGTH || typeof stored !== 'string') return false;
  const [scheme, salt, hash, extra] = stored.split('$');
  if (scheme !== 'scrypt' || !salt || !hash || extra !== undefined) return false;
  const expected = Buffer.from(hash, 'hex');
  if (expected.length !== KEY_LEN) return false;
  return timingSafeEqual(scryptSync(password, salt, KEY_LEN), expected);
}

const hmac = (secret, payload) => createHmac('sha256', secret).update(payload).digest('hex');

export function signSession(secret, now = Date.now()) {
  const exp = String(now + SESSION_TTL_MS);
  return `${exp}.${hmac(secret, exp)}`;
}

export function verifySession(token, secret, now = Date.now()) {
  if (typeof token !== 'string') return false;
  const m = /^(\d{1,16})\.([a-f0-9]{64})$/.exec(token);
  if (!m) return false;
  const expected = Buffer.from(hmac(secret, m[1]), 'hex');
  if (!timingSafeEqual(Buffer.from(m[2], 'hex'), expected)) return false;
  return now < Number(m[1]);
}

// Mỗi khoá (IP): sai 5 lần thì khoá 15 phút. Toàn hệ thống: 20 lần sai trong 15 phút thì khoá mọi khoá.
// Khi đã khoá thì không ghi nhận thêm, nên cả hai bảng đều không phình ra được.
export function createLimiter() {
  const keys = new Map();
  let globalFails = [];

  const pruneGlobal = (now) => {
    globalFails = globalFails.filter((t) => now - t < LOCK_MS);
  };

  const pruneKeys = (now) => {
    for (const [key, entry] of keys) {
      const until = entry.lockedUntil ?? entry.firstAt + LOCK_MS;
      if (now >= until) keys.delete(key);
    }
  };

  function check(key, now = Date.now()) {
    pruneGlobal(now);
    const entry = keys.get(key);
    let retryAfterMs = 0;
    if (entry?.lockedUntil && now < entry.lockedUntil) retryAfterMs = entry.lockedUntil - now;
    if (globalFails.length >= MAX_GLOBAL_FAILS) retryAfterMs = Math.max(retryAfterMs, globalFails[0] + LOCK_MS - now);
    return { locked: retryAfterMs > 0, retryAfterMs };
  }

  function fail(key, now = Date.now()) {
    pruneGlobal(now);
    pruneKeys(now);
    globalFails.push(now);
    let entry = keys.get(key);
    if (!entry) {
      entry = { count: 0, firstAt: now, lockedUntil: null };
      keys.set(key, entry);
    }
    entry.count += 1;
    if (entry.count >= MAX_FAILS) {
      entry.lockedUntil = now + LOCK_MS;
      return { locked: true, retryAfterMs: LOCK_MS };
    }
    return { locked: false, retryAfterMs: 0 };
  }

  const reset = (key) => {
    keys.delete(key);
  };

  return { check, fail, reset };
}

export const newSecret = () => randomBytes(32).toString('hex');

const isValidAuth = (a) => typeof a?.hash === 'string' && typeof a?.secret === 'string';

// Đọc auth.json, lần đầu tạo từ ADMIN_PASSWORD. Không có cả hai thì trả null.
export async function ensureAuth(store, password) {
  const current = await store.readJson('auth');
  if (isValidAuth(current)) return current;
  if (!password) return null;
  const { data } = await store.update('auth', (cur) =>
    isValidAuth(cur) ? cur : { hash: hashPassword(password), secret: newSecret() },
  );
  return data;
}
