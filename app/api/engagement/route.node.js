import { addImageComment, getPublicEngagement, toggleImageLike } from '../../../lib/data/engagement.js';
import { checkRateBucket, clientKey, getRateBucket, getStore, json, publicOriginAllowed, readObjectBody, route } from '../../../lib/server/http.js';

export const dynamic = 'force-dynamic';

export const GET = route(async (request) => {
  const { searchParams } = new URL(request.url);
  const imageId = searchParams.get('imageId') ?? '';
  const visitorId = searchParams.get('visitorId') ?? '';

  const store = getStore();
  const engagement = await store.readJson('engagement');
  return json(getPublicEngagement(engagement, imageId, visitorId));
});

export const POST = route(async (request) => {
  if (!publicOriginAllowed(request)) {
    return json({ error: 'Nguồn gửi không hợp lệ' }, 403);
  }
  const body = await readObjectBody(request, 32 * 1024);
  const { action } = body;
  const store = getStore();

  if (action === 'like') {
    const ip = clientKey(request);
    const likeRateCounts = getRateBucket('umt.engagementLikeRate');
    if (!checkRateBucket(likeRateCounts, ip, 60, 60000, 5000)) {
      return json({ error: 'Thao tác quá nhanh, vui lòng thử lại sau 1 phút' }, 429);
    }

    const { imageId, visitorId, authorName } = body;
    let resData = null;
    await store.update('engagement', (cur) => {
      const res = toggleImageLike(cur, { imageId, visitorId, authorName });
      resData = { liked: res.liked, likesCount: res.likesCount };
      return res.next;
    });
    return json(resData ?? { ok: true });
  }

  if (action === 'comment') {
    const ip = clientKey(request);
    const commentRateCounts = getRateBucket('umt.engagementCommentRate');
    if (!checkRateBucket(commentRateCounts, ip, 10, 60000, 5000)) {
      return json({ error: 'Gửi bình luận quá nhanh, vui lòng thử lại sau 1 phút' }, 429);
    }

    const { imageId, visitorId, authorName, content } = body;
    let resData = null;
    await store.update('engagement', (cur) => {
      const res = addImageComment(cur, { imageId, visitorId, authorName, content });
      resData = { comment: res.comment };
      return res.next;
    });
    return json(resData ?? { ok: true });
  }

  return json({ error: 'Hành động không hợp lệ' }, 400);
});
