import { MAX_PASSWORD_LENGTH, verifyPassword, signSession } from '@/lib/server/auth.js';
import {
  clientKey, getAuth, getLimiter, json, noPasswordResponse, originMatches, readObjectBody, route, sessionCookie, tooManyAttempts,
} from '@/lib/server/http.js';

export const POST = route(async (request) => {
  const auth = await getAuth();
  if (!auth) return noPasswordResponse();

  const { password } = await readObjectBody(request, 8 * 1024);
  if (typeof password !== 'string' || !password) return json({ error: 'Thiếu mật khẩu' }, 400);
  if (password.length > MAX_PASSWORD_LENGTH) return json({ error: 'Mật khẩu quá dài' }, 400);
  if (!originMatches(request)) return json({ error: 'Nguồn gửi không hợp lệ' }, 403);

  const limiter = getLimiter();
  const key = clientKey(request);
  // Từ đây tới khi ghi nhận kết quả không có await, nên các request song song không lọt qua bộ giới hạn.
  const state = limiter.check(key);
  if (state.locked) return tooManyAttempts(state.retryAfterMs);

  if (!verifyPassword(password, auth.hash)) {
    limiter.fail(key);
    return json({ error: 'Sai mật khẩu' }, 401);
  }

  limiter.reset(key);
  return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie(request, signSession(auth.secret)) });
});
