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

  const result = getLimiter().attempt(clientKey(request), () => verifyPassword(password, auth.hash));
  if (result.status === 'locked') return tooManyAttempts(result.retryAfterMs);
  if (result.status === 'bad') return json({ error: 'Sai mật khẩu' }, 401);

  return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie(request, signSession(auth.secret)) });
});
