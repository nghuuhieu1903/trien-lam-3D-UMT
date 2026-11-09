import { getAuth, hasSession, json, noPasswordResponse, route } from '@/lib/server/http.js';

export const dynamic = 'force-dynamic';

export const GET = route(async (request) => {
  const auth = await getAuth();
  if (!auth) return noPasswordResponse();
  return json({ loggedIn: hasSession(request, auth) });
});
