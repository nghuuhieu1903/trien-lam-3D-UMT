import { MAX_PASSWORD_LENGTH, hashPassword, newSecret, signSession, verifyPassword } from '@/lib/server/auth.js';
import {
  clientKey, getAuth, getPasswordLimiter, getStore, json, readObjectBody, requireAdmin, route, sessionCookie, tooManyAttempts,
} from '@/lib/server/http.js';

const MIN_LENGTH = 8;

export const POST = route(async (request) => {
  const denied = await requireAdmin(request);
  if (denied) return denied;

  const { current, next } = await readObjectBody(request, 8 * 1024);
  if (typeof next !== 'string' || next.length < MIN_LENGTH) {
    return json({ error: `Mật khẩu mới phải có ít nhất ${MIN_LENGTH} ký tự` }, 400);
  }
  if (next.length > MAX_PASSWORD_LENGTH) {
    return json({ error: `Mật khẩu mới không được vượt quá ${MAX_PASSWORD_LENGTH} ký tự` }, 400);
  }

  const auth = await getAuth();
  const limiter = getPasswordLimiter();
  const key = clientKey(request);
  const state = limiter.check(key);
  if (state.locked) return tooManyAttempts(state.retryAfterMs);
  if (!verifyPassword(current, auth.hash)) {
    limiter.fail(key);
    return json({ error: 'Mật khẩu hiện tại không đúng' }, 403);
  }
  limiter.reset(key);

  // Đổi cả secret: mọi phiên cũ mất hiệu lực, chỉ phiên vừa cấp dùng được.
  const rotated = { hash: hashPassword(next), secret: newSecret() };
  await getStore().update('auth', () => rotated);
  return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie(request, signSession(rotated.secret)) });
});
