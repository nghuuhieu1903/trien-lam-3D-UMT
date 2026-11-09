import { clearSessionCookie, json, originMatches, route } from '@/lib/server/http.js';

// Không đòi phiên còn hạn, để phiên đã hết hạn vẫn xoá được cookie; chỉ chặn request từ trang khác.
export const POST = route(async (request) => {
  if (!originMatches(request)) return json({ error: 'Nguồn gửi không hợp lệ' }, 403);
  return json({ ok: true }, 200, { 'Set-Cookie': clearSessionCookie(request) });
});
