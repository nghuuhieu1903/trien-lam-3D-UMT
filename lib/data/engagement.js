// Quản lý dữ liệu tương tác người dùng (Engagement: Like, Comment) & Thống kê truy cập (Analytics).
// Đảm bảo logic thuần, an toàn XSS, không phụ thuộc môi trường chạy.

export const VISITOR_ID_RE = /^[A-Za-z0-9_-]{6,80}$/;
export const IMAGE_ID_SAFE_RE = /^[A-Za-z0-9_-]{1,80}$/;
export const isVisitorId = (v) => typeof v === 'string' && VISITOR_ID_RE.test(v);
export const isSessionId = (v) => typeof v === 'string' && VISITOR_ID_RE.test(v);
export const isSafeImageId = (v) =>
  typeof v === 'string' && IMAGE_ID_SAFE_RE.test(v) && v !== '__proto__' && v !== 'constructor' && v !== 'prototype';

const MAX_ENGAGEMENT_ITEMS = 5000;
const SPECIAL_ENGAGEMENT_ITEMS = {
  'kgvh-hcm-cam-nghi': {
    title: 'Sổ vàng Cảm nghĩ – Không gian Văn hóa HCM',
    tag: 'Đoàn trường UMT',
    thumbUrl: '/panos/umt-logo.png',
  },
};
const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const hasOwn = (o, k) => o != null && Object.prototype.hasOwnProperty.call(o, k);

function badInput(message) {
  const err = new Error(message);
  err.status = 400;
  return err;
}

export function cleanAuthorName(raw) {
  if (typeof raw !== 'string') return 'Khách tham quan';
  const cleaned = raw.replace(/[\x00-\x1F\x7F]/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Khách tham quan';
  return cleaned.slice(0, 50);
}

export function cleanCommentContent(raw) {
  if (typeof raw !== 'string') return '';
  const cleaned = raw
    .replace(/\r\n?/g, '\n')
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '')
    .trim();
  return cleaned.slice(0, 500);
}

function ensureEngagement(raw) {
  const out = isObj(raw) ? { ...raw } : {};
  const rawItems = isObj(out.items) ? out.items : {};
  const safeItems = {};
  for (const [k, v] of Object.entries(rawItems)) {
    if (isSafeImageId(k) && isObj(v)) safeItems[k] = v;
  }
  out.items = safeItems;
  out.recent = Array.isArray(out.recent) ? [...out.recent] : [];
  return out;
}

function ensureAnalytics(raw) {
  const out = isObj(raw) ? { ...raw } : {};
  out.days = isObj(out.days) ? { ...out.days } : {};
  return out;
}

// Ghi nhận lượt truy cập / nhịp tim / xem tác phẩm vào analytics.json
export function recordAnalyticsHit(rawAnalytics, payload, now = new Date()) {
  const { event, visitorId, sessionId, floorId, durationSec } = payload ?? {};
  if (!isVisitorId(visitorId) || !isSessionId(sessionId)) {
    return rawAnalytics ?? { days: {} };
  }

  const analytics = ensureAnalytics(rawAnalytics);
  const nowDate = now instanceof Date ? now : new Date(now);
  const dayKey = nowDate.toISOString().slice(0, 10);
  const isoNow = nowDate.toISOString();

  const dayData = analytics.days[dayKey]
    ? { ...analytics.days[dayKey] }
    : { pageViews: 0, exhibitViews: 0, visitors: [], sessions: {} };

  dayData.visitors = Array.isArray(dayData.visitors) ? [...dayData.visitors] : [];
  dayData.sessions = isObj(dayData.sessions) ? { ...dayData.sessions } : {};

  if (event === 'visit') {
    dayData.pageViews = (dayData.pageViews || 0) + 1;
  } else if (event === 'exhibit') {
    dayData.exhibitViews = (dayData.exhibitViews || 0) + 1;
  }

  if (!dayData.visitors.includes(visitorId) && dayData.visitors.length < 20000) {
    dayData.visitors.push(visitorId);
  }

  const existingSession = dayData.sessions[sessionId];
  if (existingSession) {
    const updated = { ...existingSession, lastSeenAt: isoNow };
    if (typeof durationSec === 'number' && Number.isFinite(durationSec)) {
      updated.durationSec = Math.max(0, Math.min(7200, Math.round(durationSec)));
    } else if (existingSession.startedAt) {
      const diffSec = Math.round((nowDate.getTime() - new Date(existingSession.startedAt).getTime()) / 1000);
      updated.durationSec = Math.max(0, Math.min(7200, diffSec));
    }
    if (floorId && typeof floorId === 'string' && /^[A-Za-z0-9_-]+$/.test(floorId)) {
      const floors = Array.isArray(existingSession.floors) ? [...existingSession.floors] : [];
      if (!floors.includes(floorId) && floors.length < 20) {
        floors.push(floorId);
      }
      updated.floors = floors;
    }
    dayData.sessions[sessionId] = updated;
  } else if (Object.keys(dayData.sessions).length < 5000) {
    const dur = typeof durationSec === 'number' && Number.isFinite(durationSec)
      ? Math.max(0, Math.min(7200, Math.round(durationSec)))
      : 0;
    const floors = floorId && typeof floorId === 'string' && /^[A-Za-z0-9_-]+$/.test(floorId) ? [floorId] : [];
    dayData.sessions[sessionId] = {
      visitorId,
      startedAt: isoNow,
      lastSeenAt: isoNow,
      durationSec: dur,
      floors,
    };
  }

  analytics.days[dayKey] = dayData;

  const dayKeys = Object.keys(analytics.days).sort();
  if (dayKeys.length > 120) {
    const toRemove = dayKeys.slice(0, dayKeys.length - 120);
    for (const k of toRemove) {
      delete analytics.days[k];
    }
  }

  return analytics;
}

// Bật / tắt like cho 1 tác phẩm
export function toggleImageLike(rawEngagement, { imageId, visitorId, authorName }, now = new Date()) {
  if (!isSafeImageId(imageId) || !isVisitorId(visitorId)) {
    throw badInput('Dữ liệu thả tim không hợp lệ');
  }

  const author = cleanAuthorName(authorName);
  const eng = ensureEngagement(rawEngagement);
  if (!hasOwn(eng.items, imageId) && Object.keys(eng.items).length >= MAX_ENGAGEMENT_ITEMS) {
    return { next: eng, liked: false, likesCount: 0 };
  }
  const item = hasOwn(eng.items, imageId) ? { ...eng.items[imageId] } : { likes: [], views: 0, comments: [] };
  const likes = Array.isArray(item.likes) ? [...item.likes] : [];
  const idx = likes.indexOf(visitorId);
  const nowDate = now instanceof Date ? now : new Date(now);
  const isoNow = nowDate.toISOString();

  let liked = false;
  if (idx >= 0) {
    likes.splice(idx, 1);
    liked = false;
  } else {
    if (likes.length < 10000) {
      likes.push(visitorId);
    }
    liked = true;
    const likeActivity = {
      id: `like_${nowDate.getTime()}_${Math.random().toString(36).slice(2, 7)}`,
      type: 'like',
      imageId,
      authorName: author,
      createdAt: isoNow,
    };
    eng.recent = [likeActivity, ...eng.recent].slice(0, 100);
  }

  item.likes = likes;
  eng.items[imageId] = item;
  return { next: eng, liked, likesCount: likes.length };
}

// Thêm bình luận cho 1 tác phẩm
export function addImageComment(rawEngagement, { imageId, visitorId, authorName, content }, now = new Date()) {
  if (!isSafeImageId(imageId) || !isVisitorId(visitorId)) {
    throw badInput('Dữ liệu bình luận không hợp lệ');
  }

  const cleanedContent = cleanCommentContent(content);
  if (!cleanedContent) {
    throw badInput('Nội dung bình luận không được để trống');
  }

  const author = cleanAuthorName(authorName);
  const eng = ensureEngagement(rawEngagement);
  if (!hasOwn(eng.items, imageId) && Object.keys(eng.items).length >= MAX_ENGAGEMENT_ITEMS) {
    throw badInput('Kho tương tác đã đầy');
  }
  const item = hasOwn(eng.items, imageId) ? { ...eng.items[imageId] } : { likes: [], views: 0, comments: [] };
  const comments = Array.isArray(item.comments) ? [...item.comments] : [];
  const nowDate = now instanceof Date ? now : new Date(now);
  const isoNow = nowDate.toISOString();

  const commentId = `c_${nowDate.getTime()}_${Math.random().toString(36).slice(2, 7)}`;
  const comment = {
    id: commentId,
    visitorId,
    authorName: author,
    content: cleanedContent,
    createdAt: isoNow,
    hidden: false,
  };

  item.comments = [comment, ...comments].slice(0, 200);
  eng.items[imageId] = item;

  const commentActivity = {
    id: commentId,
    type: 'comment',
    imageId,
    authorName: author,
    content: cleanedContent,
    createdAt: isoNow,
    hidden: false,
  };
  eng.recent = [commentActivity, ...eng.recent].slice(0, 100);

  return { next: eng, comment };
}

// Tăng lượt xem của tác phẩm
export function recordExhibitView(rawEngagement, imageId) {
  if (!isSafeImageId(imageId)) return rawEngagement;
  const eng = ensureEngagement(rawEngagement);
  if (!hasOwn(eng.items, imageId) && Object.keys(eng.items).length >= MAX_ENGAGEMENT_ITEMS) {
    return eng;
  }
  const item = hasOwn(eng.items, imageId) ? { ...eng.items[imageId] } : { likes: [], views: 0, comments: [] };
  item.views = (item.views || 0) + 1;
  eng.items[imageId] = item;
  return eng;
}

// Kiểm duyệt bình luận: hide | show | delete
export function moderateImageComment(rawEngagement, { imageId, commentId, action }) {
  if (!commentId || typeof commentId !== 'string' || !['hide', 'show', 'delete'].includes(action)) {
    throw badInput('Thao tác kiểm duyệt không hợp lệ');
  }

  const eng = ensureEngagement(rawEngagement);
  let targetImageId = isSafeImageId(imageId) ? imageId : '';

  if (!targetImageId) {
    const act = eng.recent.find((r) => r.id === commentId);
    if (act?.imageId && isSafeImageId(act.imageId)) {
      targetImageId = act.imageId;
    } else {
      for (const [imgId, itm] of Object.entries(eng.items)) {
        if (Array.isArray(itm?.comments) && itm.comments.some((c) => c.id === commentId)) {
          targetImageId = imgId;
          break;
        }
      }
    }
  }

  if (targetImageId && hasOwn(eng.items, targetImageId)) {
    const item = { ...eng.items[targetImageId] };
    let comments = Array.isArray(item.comments) ? [...item.comments] : [];
    if (action === 'delete') {
      comments = comments.filter((c) => c.id !== commentId);
    } else if (action === 'hide') {
      comments = comments.map((c) => (c.id === commentId ? { ...c, hidden: true } : c));
    } else if (action === 'show') {
      comments = comments.map((c) => (c.id === commentId ? { ...c, hidden: false } : c));
    }
    item.comments = comments;
    eng.items[targetImageId] = item;
  }

  if (action === 'delete') {
    eng.recent = eng.recent.filter((r) => r.id !== commentId);
  } else if (action === 'hide') {
    eng.recent = eng.recent.map((r) => (r.id === commentId ? { ...r, hidden: true } : r));
  } else if (action === 'show') {
    eng.recent = eng.recent.map((r) => (r.id === commentId ? { ...r, hidden: false } : r));
  }

  return { next: eng };
}

// Lấy thông tin tương tác công khai cho khách tham quan
export function getPublicEngagement(rawEngagement, imageId, visitorId = '') {
  const safeEng = ensureEngagement(rawEngagement);
  if (!imageId) {
    const counts = {};
    for (const [id, item] of Object.entries(safeEng.items)) {
      if (!item) continue;
      const likesCount = Array.isArray(item.likes) ? item.likes.length : 0;
      const commentsCount = Array.isArray(item.comments)
        ? item.comments.filter((c) => !c.hidden).length
        : 0;
      counts[id] = { likesCount, commentsCount };
    }
    return { counts };
  }

  if (!isSafeImageId(imageId)) {
    return { imageId: '', likesCount: 0, liked: false, views: 0, comments: [] };
  }

  const item = hasOwn(safeEng.items, imageId) ? safeEng.items[imageId] : { likes: [], views: 0, comments: [] };
  const likes = Array.isArray(item.likes) ? item.likes : [];
  const comments = Array.isArray(item.comments) ? item.comments : [];
  const likesCount = likes.length;
  const liked = Boolean(visitorId && likes.includes(visitorId));
  const views = item.views ?? 0;
  const publicComments = comments
    .filter((c) => !c.hidden)
    .map((c) => ({
      id: c.id,
      authorName: c.authorName || 'Khách tham quan',
      content: c.content,
      createdAt: c.createdAt,
    }));

  return { imageId, likesCount, liked, views, comments: publicComments };
}

function getDateStr(d, offsetDays = 0) {
  const target = new Date(d.getTime() - offsetDays * 86400000);
  return target.toISOString().slice(0, 10);
}

function getLabel(d, offsetDays = 0) {
  const target = new Date(d.getTime() - offsetDays * 86400000);
  const day = String(target.getUTCDate()).padStart(2, '0');
  const month = String(target.getUTCMonth() + 1).padStart(2, '0');
  return `${day}/${month}`;
}

// Tổng hợp báo cáo Dashboard cho Admin
export function buildDashboardSummary({ analytics, engagement, images, exhibits, layout, storageBytes }, now = new Date()) {
  const nowDate = now instanceof Date ? now : new Date(now);

  const generateSeries = (daysCount) => {
    const list = [];
    for (let i = daysCount - 1; i >= 0; i--) {
      const dateStr = getDateStr(nowDate, i);
      const label = getLabel(nowDate, i);
      const dayData = analytics?.days?.[dateStr];
      const sessions = dayData?.sessions ? Object.keys(dayData.sessions).length : 0;
      const pageViews = dayData?.pageViews ?? 0;
      const exhibitViews = dayData?.exhibitViews ?? 0;
      list.push({ date: dateStr, label, sessions, pageViews, exhibitViews });
    }
    return list;
  };

  const series = {
    '7d': generateSeries(7),
    '30d': generateSeries(30),
    '90d': generateSeries(90),
  };

  const allDays = Object.values(analytics?.days ?? {});
  const uniqueVisitorsSet = new Set();
  let totalPageViews = 0;
  let totalSessionsCount = 0;
  let totalDurationSec = 0;

  for (const d of allDays) {
    totalPageViews += d.pageViews || 0;
    if (Array.isArray(d.visitors)) {
      for (const vid of d.visitors) uniqueVisitorsSet.add(vid);
    }
    if (d.sessions) {
      for (const s of Object.values(d.sessions)) {
        totalSessionsCount++;
        totalDurationSec += s.durationSec || 0;
      }
    }
  }
  const totalVisitors = uniqueVisitorsSet.size;
  const uniqueVisitorsTotal = totalVisitors;

  const visitors7dSet = new Set();
  const visitorsPrev7dSet = new Set();
  const visitorsSparkline = [];
  for (let i = 6; i >= 0; i--) {
    const dStr = getDateStr(nowDate, i);
    const dData = analytics?.days?.[dStr];
    const count = dData?.visitors?.length || 0;
    visitorsSparkline.push(count);
    if (Array.isArray(dData?.visitors)) {
      for (const vid of dData.visitors) visitors7dSet.add(vid);
    }
  }
  for (let i = 13; i >= 7; i--) {
    const dStr = getDateStr(nowDate, i);
    const dData = analytics?.days?.[dStr];
    if (Array.isArray(dData?.visitors)) {
      for (const vid of dData.visitors) visitorsPrev7dSet.add(vid);
    }
  }

  const newVisitors7d = visitors7dSet.size;
  const vCurr = visitors7dSet.size;
  const vPrev = visitorsPrev7dSet.size;
  const visitorsDeltaPct = vPrev > 0
    ? Math.round(((vCurr - vPrev) / vPrev) * 1000) / 10
    : (vCurr > 0 ? 100 : 0);

  let dur7d = 0;
  let count7d = 0;
  let durPrev7d = 0;
  let countPrev7d = 0;
  for (let i = 6; i >= 0; i--) {
    const dStr = getDateStr(nowDate, i);
    const dData = analytics?.days?.[dStr];
    if (dData?.sessions) {
      for (const s of Object.values(dData.sessions)) {
        count7d++;
        dur7d += s.durationSec || 0;
      }
    }
  }
  for (let i = 13; i >= 7; i--) {
    const dStr = getDateStr(nowDate, i);
    const dData = analytics?.days?.[dStr];
    if (dData?.sessions) {
      for (const s of Object.values(dData.sessions)) {
        countPrev7d++;
        durPrev7d += s.durationSec || 0;
      }
    }
  }

  const avgSessionMin = totalSessionsCount > 0
    ? Math.round((totalDurationSec / totalSessionsCount / 60) * 10) / 10
    : 0;
  const avg7d = count7d > 0 ? dur7d / count7d : 0;
  const avgPrev7d = countPrev7d > 0 ? durPrev7d / countPrev7d : 0;
  const avgSessionDeltaPct = avgPrev7d > 0
    ? Math.round(((avg7d - avgPrev7d) / avgPrev7d) * 1000) / 10
    : (avg7d > 0 ? 100 : 0);

  let pv7d = 0;
  let pvPrev7d = 0;
  for (let i = 6; i >= 0; i--) {
    pv7d += analytics?.days?.[getDateStr(nowDate, i)]?.pageViews || 0;
  }
  for (let i = 13; i >= 7; i--) {
    pvPrev7d += analytics?.days?.[getDateStr(nowDate, i)]?.pageViews || 0;
  }
  const pageViewsDeltaPct = pvPrev7d > 0
    ? Math.round(((pv7d - pvPrev7d) / pvPrev7d) * 1000) / 10
    : (pv7d > 0 ? 100 : 0);

  let totalLikes = 0;
  let totalComments = 0;
  let pendingOrHiddenComments = 0;
  const engItems = engagement?.items ?? {};
  for (const item of Object.values(engItems)) {
    if (!item) continue;
    totalLikes += Array.isArray(item.likes) ? item.likes.length : 0;
    if (Array.isArray(item.comments)) {
      totalComments += item.comments.length;
      pendingOrHiddenComments += item.comments.filter((c) => c.hidden).length;
    }
  }

  const todayStr = getDateStr(nowDate, 0);
  let likesToday = 0;
  let commentsToday = 0;
  const recentList = Array.isArray(engagement?.recent) ? engagement.recent : [];
  for (const act of recentList) {
    const actDate = act.createdAt ? act.createdAt.slice(0, 10) : '';
    if (actDate === todayStr) {
      if (act.type === 'like') likesToday++;
      if (act.type === 'comment') commentsToday++;
    }
  }

  const likesSparkline = [];
  for (let i = 6; i >= 0; i--) {
    const dStr = getDateStr(nowDate, i);
    const count = recentList.filter((r) => r.type === 'like' && r.createdAt?.slice(0, 10) === dStr).length;
    likesSparkline.push(count);
  }

  let assignedFrames = 0;
  const frameMap = exhibits?.frames ?? {};
  for (const piece of Object.values(frameMap)) {
    if (piece && typeof piece === 'object') {
      for (const f of Object.values(piece)) {
        if (f?.imageId) assignedFrames++;
      }
    }
  }
  const totalImages = Object.keys(images?.items ?? {}).length;
  const fillRatePct = totalImages > 0 ? Math.min(100, Math.round((assignedFrames / totalImages) * 100)) : 0;

  const kpis = {
    totalVisitors,
    visitorsDeltaPct,
    newVisitors7d,
    visitorsSparkline,
    avgSessionMin,
    avgSessionDeltaPct,
    totalPageViews,
    pageViewsDeltaPct,
    uniqueVisitorsTotal,
    totalLikes,
    likesToday,
    likesSparkline,
    totalComments,
    commentsToday,
    pendingOrHiddenComments,
    assignedFrames,
    totalImages,
    fillRatePct,
  };

  const recentActivity = (Array.isArray(engagement?.recent) ? engagement.recent : [])
    .slice(0, 25)
    .map((act) => {
      const img = images?.items?.[act.imageId];
      const special = !img && hasOwn(SPECIAL_ENGAGEMENT_ITEMS, act.imageId)
        ? SPECIAL_ENGAGEMENT_ITEMS[act.imageId]
        : null;
      const imageTitle = img?.title || special?.title || 'Tác phẩm';
      const thumbUrl = img?.thumbUrl || img?.small || special?.thumbUrl || `/uploads/${act.imageId}-512.webp`;
      return {
        ...act,
        imageTitle,
        thumbUrl,
      };
    });

  const allImageIds = new Set([
    ...Object.keys(images?.items ?? {}),
    ...Object.keys(engagement?.items ?? {}),
  ]);
  const topList = [];
  for (const imageId of allImageIds) {
    const img = images?.items?.[imageId];
    const special = !img && hasOwn(SPECIAL_ENGAGEMENT_ITEMS, imageId)
      ? SPECIAL_ENGAGEMENT_ITEMS[imageId]
      : null;
    const eng = engagement?.items?.[imageId];
    const likesCount = Array.isArray(eng?.likes) ? eng.likes.length : 0;
    const commentsCount = Array.isArray(eng?.comments) ? eng.comments.filter((c) => !c.hidden).length : 0;
    const views = eng?.views ?? 0;
    const score = likesCount * 3 + commentsCount * 5 + views;
    topList.push({
      imageId,
      title: img?.title || special?.title || 'Tác phẩm',
      tag: img?.tag || special?.tag || '',
      thumbUrl: img?.thumbUrl || img?.small || special?.thumbUrl || `/uploads/${imageId}-512.webp`,
      likesCount,
      commentsCount,
      views,
      score,
    });
  }
  topList.sort((a, b) => b.score - a.score);
  const topExhibits = topList.slice(0, 8);

  const storage = {
    totalBytes: storageBytes?.totalBytes ?? 0,
    uploadsBytes: storageBytes?.uploadsBytes ?? 0,
    dataBytes: storageBytes?.dataBytes ?? 0,
    backupsBytes: storageBytes?.backupsBytes ?? 0,
  };

  return { kpis, series, recentActivity, topExhibits, storage };
}
