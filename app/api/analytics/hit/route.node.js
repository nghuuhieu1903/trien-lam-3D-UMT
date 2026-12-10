import { recordAnalyticsHit, recordExhibitView } from '../../../../lib/data/engagement.js';
import { checkRateBucket, clientKey, getRateBucket, getStore, json, publicOriginAllowed, readObjectBody, route } from '../../../../lib/server/http.js';

export const dynamic = 'force-dynamic';

export const POST = route(async (request) => {
  if (!publicOriginAllowed(request)) {
    return json({ error: 'Nguồn gửi không hợp lệ' }, 403);
  }
  const ip = clientKey(request);
  const hitCounts = getRateBucket('umt.analyticsHitRate');
  if (!checkRateBucket(hitCounts, ip, 120, 60000, 10000)) {
    return json({ error: 'Quá nhiều yêu cầu, vui lòng thử lại sau' }, 429);
  }

  const body = await readObjectBody(request, 16 * 1024);
  const store = getStore();

  await store.update('analytics', (cur) => recordAnalyticsHit(cur, body));

  if (body.event === 'exhibit' && typeof body.imageId === 'string' && body.imageId) {
    await store.update('engagement', (cur) => recordExhibitView(cur, body.imageId));
  }

  return json({ ok: true });
});
