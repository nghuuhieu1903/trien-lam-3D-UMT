import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm, readdir } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { createStore } from '../../lib/server/store.js';
import {
  recordAnalyticsHit,
  toggleImageLike,
  addImageComment,
  recordExhibitView,
  moderateImageComment,
  getPublicEngagement,
  buildDashboardSummary,
  cleanAuthorName,
  cleanCommentContent,
  isVisitorId,
  isSessionId,
} from '../../lib/data/engagement.js';

describe('Engagement & Analytics pure functions', () => {
  const fixedNow = new Date('2026-11-16T12:00:00.000Z');

  describe('Validation & Sanitization', () => {
    it('isVisitorId và isSessionId kiểm tra định dạng an toàn', () => {
      expect(isVisitorId('abc_123-xyz')).toBe(true);
      expect(isVisitorId('12345')).toBe(false); // Quá ngắn (< 6)
      expect(isVisitorId('a'.repeat(81))).toBe(false); // Quá dài (> 80)
      expect(isVisitorId('bad<script>')).toBe(false);
      expect(isSessionId('session-001_xyz')).toBe(true);
      expect(isSessionId('')).toBe(false);
    });

    it('cleanAuthorName chuẩn hoá tên, lọc ký tự điều khiển, fallback mặc định', () => {
      expect(cleanAuthorName('')).toBe('Khách tham quan');
      expect(cleanAuthorName('   ')).toBe('Khách tham quan');
      expect(cleanAuthorName(null)).toBe('Khách tham quan');
      expect(cleanAuthorName('Nguyễn\x00Văn\x1FA')).toBe('Nguyễn Văn A');
      expect(cleanAuthorName('a'.repeat(60))).toBe('a'.repeat(50));
    });

    it('cleanCommentContent chuẩn hoá nội dung, loại bỏ ký tự điều khiển', () => {
      expect(cleanCommentContent('')).toBe('');
      expect(cleanCommentContent('   \n  ')).toBe('');
      expect(cleanCommentContent('Chào bạn!\r\nTranh rất đẹp\x00')).toBe('Chào bạn!\nTranh rất đẹp');
      expect(cleanCommentContent('c'.repeat(600)).length).toBe(500);
    });
  });

  describe('recordAnalyticsHit', () => {
    it('từ chối payload có visitorId hoặc sessionId không hợp lệ', () => {
      const raw = { days: {} };
      const res = recordAnalyticsHit(raw, { visitorId: 'bad', sessionId: 'ses-valid' });
      expect(res).toEqual(raw);
    });

    it('ghi nhận lượt visit, tăng pageViews, cập nhật session và visitorId', () => {
      let state = { days: {} };
      state = recordAnalyticsHit(
        state,
        {
          event: 'visit',
          visitorId: 'visitor_001',
          sessionId: 'session_001',
          floorId: '1',
          durationSec: 15,
        },
        fixedNow,
      );

      const day = state.days['2026-11-16'];
      expect(day).toBeDefined();
      expect(day.pageViews).toBe(1);
      expect(day.exhibitViews).toBe(0);
      expect(day.visitors).toContain('visitor_001');
      expect(day.sessions['session_001']).toMatchObject({
        visitorId: 'visitor_001',
        durationSec: 15,
        floors: ['1'],
      });
    });

    it('ghi nhận event exhibit và heartbeat', () => {
      let state = { days: {} };
      state = recordAnalyticsHit(
        state,
        {
          event: 'exhibit',
          visitorId: 'visitor_001',
          sessionId: 'session_001',
          floorId: '2',
        },
        fixedNow,
      );
      state = recordAnalyticsHit(
        state,
        {
          event: 'heartbeat',
          visitorId: 'visitor_001',
          sessionId: 'session_001',
          durationSec: 120,
        },
        fixedNow,
      );

      const day = state.days['2026-11-16'];
      expect(day.exhibitViews).toBe(1);
      expect(day.pageViews).toBe(0);
      expect(day.sessions['session_001'].durationSec).toBe(120);
      expect(day.sessions['session_001'].floors).toEqual(['2']);
    });

    it('giới hạn tối đa 120 ngày gần nhất', () => {
      let state = { days: {} };
      for (let i = 0; i < 130; i++) {
        const d = new Date(fixedNow.getTime() - i * 86400000);
        state = recordAnalyticsHit(
          state,
          {
            event: 'visit',
            visitorId: 'visitor_test',
            sessionId: 'session_test',
          },
          d,
        );
      }
      expect(Object.keys(state.days).length).toBe(120);
    });
  });

  describe('toggleImageLike', () => {
    it('thả tim và huỷ tim đúng chu kỳ', () => {
      let state = { items: {}, recent: [] };
      const res1 = toggleImageLike(
        state,
        { imageId: 'img1', visitorId: 'visitor_100', authorName: 'Alice' },
        fixedNow,
      );
      expect(res1.liked).toBe(true);
      expect(res1.likesCount).toBe(1);
      expect(res1.next.items['img1'].likes).toEqual(['visitor_100']);
      expect(res1.next.recent).toHaveLength(1);
      expect(res1.next.recent[0]).toMatchObject({
        type: 'like',
        imageId: 'img1',
        authorName: 'Alice',
      });

      // Bấm lần nữa để bỏ like
      const res2 = toggleImageLike(
        res1.next,
        { imageId: 'img1', visitorId: 'visitor_100' },
        fixedNow,
      );
      expect(res2.liked).toBe(false);
      expect(res2.likesCount).toBe(0);
      expect(res2.next.items['img1'].likes).toEqual([]);
    });

    it('từ chối khi thiếu imageId hoặc visitorId không hợp lệ', () => {
      expect(() => toggleImageLike({}, { imageId: '', visitorId: 'visitor_ok' })).toThrow();
      expect(() => toggleImageLike({}, { imageId: 'img1', visitorId: 'bad' })).toThrow();
    });
  });

  describe('addImageComment & moderateImageComment', () => {
    it('thêm bình luận thành công và lưu vào items và recent', () => {
      let state = { items: {}, recent: [] };
      const res = addImageComment(
        state,
        {
          imageId: 'img1',
          visitorId: 'visitor_200',
          authorName: 'Bảo',
          content: 'Tác phẩm tuyệt vời!',
        },
        fixedNow,
      );

      expect(res.comment).toBeDefined();
      expect(res.comment.authorName).toBe('Bảo');
      expect(res.comment.content).toBe('Tác phẩm tuyệt vời!');
      expect(res.comment.hidden).toBe(false);

      const item = res.next.items['img1'];
      expect(item.comments).toHaveLength(1);
      expect(item.comments[0].id).toBe(res.comment.id);
      expect(res.next.recent[0].id).toBe(res.comment.id);
    });

    it('từ chối khi content rỗng', () => {
      expect(() =>
        addImageComment({}, { imageId: 'img1', visitorId: 'visitor_200', content: '   ' }),
      ).toThrow('Nội dung bình luận không được để trống');
    });

    it('moderateImageComment ẩn, hiện và xoá bình luận đồng bộ', () => {
      let state = { items: {}, recent: [] };
      const { next, comment } = addImageComment(
        state,
        {
          imageId: 'img1',
          visitorId: 'visitor_200',
          authorName: 'Bảo',
          content: 'Cần duyệt',
        },
        fixedNow,
      );

      // Ẩn bình luận (hide)
      const hiddenState = moderateImageComment(next, {
        imageId: 'img1',
        commentId: comment.id,
        action: 'hide',
      }).next;
      expect(hiddenState.items['img1'].comments[0].hidden).toBe(true);
      expect(hiddenState.recent[0].hidden).toBe(true);

      // Hiện lại (show)
      const shownState = moderateImageComment(hiddenState, {
        commentId: comment.id,
        action: 'show',
      }).next;
      expect(shownState.items['img1'].comments[0].hidden).toBe(false);
      expect(shownState.recent[0].hidden).toBe(false);

      // Xoá bình luận (delete)
      const deletedState = moderateImageComment(shownState, {
        imageId: 'img1',
        commentId: comment.id,
        action: 'delete',
      }).next;
      expect(deletedState.items['img1'].comments).toHaveLength(0);
      expect(deletedState.recent).toHaveLength(0);
    });
  });

  describe('getPublicEngagement', () => {
    it('không truyền imageId trả về bảng counts tóm tắt', () => {
      const raw = {
        items: {
          img1: { likes: ['v1', 'v2'], comments: [{ id: 'c1', hidden: false }, { id: 'c2', hidden: true }] },
          img2: { likes: ['v1'], comments: [] },
        },
      };
      const res = getPublicEngagement(raw, '');
      expect(res).toEqual({
        counts: {
          img1: { likesCount: 2, commentsCount: 1 },
          img2: { likesCount: 1, commentsCount: 0 },
        },
      });
    });

    it('truyền imageId trả về chi tiết công khai, ẩn bình luận bị hidden', () => {
      const raw = {
        items: {
          img1: {
            likes: ['v1'],
            views: 42,
            comments: [
              { id: 'c1', authorName: 'Nam', content: 'Đẹp', createdAt: '2026-11-16T10:00:00Z', hidden: false },
              { id: 'c2', authorName: 'Spam', content: 'Xấu', createdAt: '2026-11-16T10:05:00Z', hidden: true },
            ],
          },
        },
      };

      const resLiked = getPublicEngagement(raw, 'img1', 'v1');
      expect(resLiked.liked).toBe(true);
      expect(resLiked.likesCount).toBe(1);
      expect(resLiked.views).toBe(42);
      expect(resLiked.comments).toHaveLength(1);
      expect(resLiked.comments[0].id).toBe('c1');

      const resNotLiked = getPublicEngagement(raw, 'img1', 'v2');
      expect(resNotLiked.liked).toBe(false);
    });
  });

  describe('buildDashboardSummary', () => {
    it('tính toán đầy đủ KPIs, series 7d/30d/90d, recentActivity, topExhibits và storage', () => {
      const analytics = {
        days: {
          '2026-11-16': {
            pageViews: 100,
            exhibitViews: 50,
            visitors: ['v1', 'v2', 'v3'],
            sessions: {
              s1: { visitorId: 'v1', durationSec: 120 },
              s2: { visitorId: 'v2', durationSec: 240 },
            },
          },
          '2026-11-15': {
            pageViews: 80,
            exhibitViews: 30,
            visitors: ['v1', 'v4'],
            sessions: {
              s3: { visitorId: 'v4', durationSec: 180 },
            },
          },
        },
      };

      const engagement = {
        items: {
          img1: {
            likes: ['v1', 'v2'],
            views: 60,
            comments: [{ id: 'c1', authorName: 'Hoa', content: 'Hay', createdAt: '2026-11-16T08:00:00Z', hidden: false }],
          },
        },
        recent: [
          { id: 'l1', type: 'like', imageId: 'img1', authorName: 'Hoa', createdAt: '2026-11-16T08:00:00Z' },
          { id: 'c1', type: 'comment', imageId: 'img1', authorName: 'Hoa', content: 'Hay', createdAt: '2026-11-16T08:00:00Z', hidden: false },
        ],
      };

      const images = {
        items: {
          img1: { title: 'Tác phẩm 1', tag: 'Công nghệ', small: '/uploads/img1-512.webp' },
        },
      };

      const exhibits = {
        frames: {
          room1: { f1: { imageId: 'img1' } },
        },
      };

      const layout = { floors: {} };
      const storageBytes = { totalBytes: 1000, uploadsBytes: 600, dataBytes: 300, backupsBytes: 100 };

      const summary = buildDashboardSummary(
        { analytics, engagement, images, exhibits, layout, storageBytes },
        fixedNow,
      );

      // Kiểm tra KPIs
      expect(summary.kpis.totalVisitors).toBe(4);
      expect(summary.kpis.totalPageViews).toBe(180);
      expect(summary.kpis.totalLikes).toBe(2);
      expect(summary.kpis.totalComments).toBe(1);
      expect(summary.kpis.assignedFrames).toBe(1);
      expect(summary.kpis.totalImages).toBe(1);
      expect(summary.kpis.fillRatePct).toBe(100);
      expect(summary.kpis.visitorsSparkline).toHaveLength(7);
      expect(summary.kpis.likesSparkline).toHaveLength(7);

      // Kiểm tra Series
      expect(summary.series['7d']).toHaveLength(7);
      expect(summary.series['30d']).toHaveLength(30);
      expect(summary.series['90d']).toHaveLength(90);
      expect(summary.series['7d'].at(-1)).toMatchObject({
        date: '2026-11-16',
        sessions: 2,
        pageViews: 100,
        exhibitViews: 50,
      });

      // Kiểm tra recentActivity
      expect(summary.recentActivity).toHaveLength(2);
      expect(summary.recentActivity[0].imageTitle).toBe('Tác phẩm 1');

      // Kiểm tra topExhibits
      expect(summary.topExhibits).toHaveLength(1);
      expect(summary.topExhibits[0].imageId).toBe('img1');
      // score = 2 * 3 + 1 * 5 + 60 = 71
      expect(summary.topExhibits[0].score).toBe(71);

      // Kiểm tra storage
      expect(summary.storage).toEqual(storageBytes);
    });
  });
});

describe('Store integration for Analytics & Engagement', () => {
  let root;
  let store;

  beforeEach(async () => {
    root = await mkdtemp(path.join(os.tmpdir(), 'umt-store-eng-'));
    store = createStore(root);
  });

  afterEach(async () => {
    await rm(root, { recursive: true, force: true });
  });

  it('update analytics và engagement không đẻ file thừa trong backups/', async () => {
    for (let i = 0; i < 5; i++) {
      await store.update('analytics', (cur) =>
        recordAnalyticsHit(cur, {
          event: 'visit',
          visitorId: `visitor_${i}`,
          sessionId: `session_${i}`,
        }),
      );
      await store.update('engagement', (cur) => {
        const res = toggleImageLike(cur, {
          imageId: 'img1',
          visitorId: `visitor_${i}`,
        });
        return res.next;
      });
    }

    const backupDir = path.join(store.dataDir, 'backups');
    const backups = await readdir(backupDir);
    const analyticsBackups = backups.filter((f) => f.startsWith('analytics-'));
    const engagementBackups = backups.filter((f) => f.startsWith('engagement-'));

    expect(analyticsBackups).toEqual([]);
    expect(engagementBackups).toEqual([]);

    const savedAnalytics = await store.readJson('analytics');
    const savedEngagement = await store.readJson('engagement');
    expect(savedAnalytics.revision).toBe(5);
    expect(savedEngagement.revision).toBe(5);
    expect(savedEngagement.items['img1'].likes).toHaveLength(5);
  });
});

describe('API Routes Integration', () => {
  let root;
  let originalStorageDir;
  let originalPassword;

  beforeEach(async () => {
    root = await mkdtemp(path.join(os.tmpdir(), 'umt-route-eng-'));
    originalStorageDir = process.env.STORAGE_DIR;
    originalPassword = process.env.ADMIN_PASSWORD;
    process.env.STORAGE_DIR = root;
    process.env.ADMIN_PASSWORD = 'admin_secret_pass';
  });

  afterEach(async () => {
    process.env.STORAGE_DIR = originalStorageDir;
    process.env.ADMIN_PASSWORD = originalPassword;
    await rm(root, { recursive: true, force: true });
  });

  it('POST /api/analytics/hit ghi nhận hit và trả về 200', async () => {
    const { POST } = await import('../../app/api/analytics/hit/route.node.js');
    const req = new Request('http://localhost:3000/api/analytics/hit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-real-ip': '127.0.0.1' },
      body: JSON.stringify({
        event: 'visit',
        visitorId: 'visitor_api_1',
        sessionId: 'session_api_1',
        floorId: '1',
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.ok).toBe(true);
  });

  it('GET & POST /api/engagement cho khách like và bình luận', async () => {
    const { GET, POST } = await import('../../app/api/engagement/route.node.js');

    // Thả tim
    const likeReq = new Request('http://localhost:3000/api/engagement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'like',
        imageId: 'img_test_1',
        visitorId: 'visitor_api_2',
        authorName: 'Khách Test',
      }),
    });
    const likeRes = await POST(likeReq);
    expect(likeRes.status).toBe(200);
    const likeData = await likeRes.json();
    expect(likeData.liked).toBe(true);
    expect(likeData.likesCount).toBe(1);

    // Gửi bình luận
    const commentReq = new Request('http://localhost:3000/api/engagement', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-real-ip': '127.0.0.2' },
      body: JSON.stringify({
        action: 'comment',
        imageId: 'img_test_1',
        visitorId: 'visitor_api_2',
        authorName: 'Khách Test',
        content: 'Bình luận qua API',
      }),
    });
    const commentRes = await POST(commentReq);
    expect(commentRes.status).toBe(200);
    const commentData = await commentRes.json();
    expect(commentData.comment.content).toBe('Bình luận qua API');

    // GET lấy dữ liệu công khai
    const getReq = new Request('http://localhost:3000/api/engagement?imageId=img_test_1&visitorId=visitor_api_2');
    const getRes = await GET(getReq);
    expect(getRes.status).toBe(200);
    const getData = await getRes.json();
    expect(getData.liked).toBe(true);
    expect(getData.likesCount).toBe(1);
    expect(getData.comments).toHaveLength(1);
  });

  it('GET & PATCH /api/admin/dashboard yêu cầu quyền admin và trả về summary hoặc cập nhật', async () => {
    const { GET, PATCH } = await import('../../app/api/admin/dashboard/route.node.js');
    const { ensureAuth, signSession } = await import('../../lib/server/auth.js');
    const { getStore, COOKIE_NAME } = await import('../../lib/server/http.js');

    // Chưa đăng nhập thì 401
    const unauthReq = new Request('http://localhost:3000/api/admin/dashboard');
    const unauthRes = await GET(unauthReq);
    expect(unauthRes.status).toBe(401);

    // Đăng nhập hợp lệ
    const auth = await ensureAuth(getStore(), 'admin_secret_pass');
    const token = signSession(auth.secret);
    const cookieHeader = `${COOKIE_NAME}=${token}`;

    const authGetReq = new Request('http://localhost:3000/api/admin/dashboard', {
      headers: { cookie: cookieHeader },
    });
    const authGetRes = await GET(authGetReq);
    expect(authGetRes.status).toBe(200);
    const summary = await authGetRes.json();
    expect(summary.kpis).toBeDefined();
    expect(summary.series['7d']).toHaveLength(7);
    expect(summary.storage).toBeDefined();

    // PATCH kiểm duyệt bình luận
    const patchReq = new Request('http://localhost:3000/api/admin/dashboard', {
      method: 'PATCH',
      headers: {
        cookie: cookieHeader,
        Origin: 'http://localhost:3000',
        Host: 'localhost:3000',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'hide',
        imageId: 'img_test_1',
        commentId: 'c_non_existent',
      }),
    });
    const patchRes = await PATCH(patchReq);
    expect(patchRes.status).toBe(200);
    const patchData = await patchRes.json();
    expect(patchData.ok).toBe(true);

    // PATCH action không hợp lệ trả 400 (không phải 500)
    const badPatchReq = new Request('http://localhost:3000/api/admin/dashboard', {
      method: 'PATCH',
      headers: {
        cookie: cookieHeader,
        Origin: 'http://localhost:3000',
        Host: 'localhost:3000',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action: 'drop_table',
        imageId: 'img_test_1',
        commentId: 'c_1',
      }),
    });
    const badPatchRes = await PATCH(badPatchReq);
    expect(badPatchRes.status).toBe(400);
  });

  it('POST /api/engagement trả 400 cho dữ liệu sai / prototype pollution & GET chặn __proto__', async () => {
    const { GET, POST } = await import('../../app/api/engagement/route.node.js');

    for (const payload of [
      { action: 'like', imageId: 'img_test_1', visitorId: 'bad' },
      { action: 'like', imageId: '__proto__', visitorId: 'visitor_api_3' },
      { action: 'comment', imageId: 'img_test_1', visitorId: 'visitor_api_3', content: '   ' },
      { action: 'comment', imageId: 'constructor', visitorId: 'visitor_api_3', content: 'hi' },
    ]) {
      const res = await POST(new Request('http://localhost:3000/api/engagement', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-real-ip': '127.0.0.9' },
        body: JSON.stringify(payload),
      }));
      expect(res.status).toBe(400);
    }

    const protoGet = await GET(new Request('http://localhost:3000/api/engagement?imageId=__proto__&visitorId=visitor_api_3'));
    expect(protoGet.status).toBe(200);
    const protoData = await protoGet.json();
    expect(protoData).toEqual({ imageId: '', likesCount: 0, liked: false, views: 0, comments: [] });
  });

  it('clientKey bỏ qua X-Real-IP khi chưa bật TRUST_PROXY và publicOriginAllowed chặn Origin chéo miền', async () => {
    const { clientKey } = await import('../../lib/server/http.js');
    const { POST: postEng } = await import('../../app/api/engagement/route.node.js');
    const { POST: postHit } = await import('../../app/api/analytics/hit/route.node.js');

    const prevTrust = process.env.TRUST_PROXY;
    try {
      delete process.env.TRUST_PROXY;
      const spoofed = new Request('http://localhost:3000/api/engagement', {
        headers: { 'x-real-ip': '203.0.113.55', 'x-forwarded-for': '198.51.100.9' },
      });
      expect(clientKey(spoofed)).toBe('198.51.100.9'); // x-real-ip bị bỏ qua, khoá = mục cuối x-forwarded-for

      process.env.TRUST_PROXY = '1';
      expect(clientKey(spoofed)).toBe('203.0.113.55');
    } finally {
      if (prevTrust === undefined) delete process.env.TRUST_PROXY;
      else process.env.TRUST_PROXY = prevTrust;
    }

    const crossEng = await postEng(new Request('http://localhost:3000/api/engagement', {
      method: 'POST',
      headers: {
        Origin: 'https://evil.example',
        Host: 'localhost:3000',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ action: 'like', imageId: 'img_test_1', visitorId: 'visitor_api_3' }),
    }));
    expect(crossEng.status).toBe(403);

    const crossHit = await postHit(new Request('http://localhost:3000/api/analytics/hit', {
      method: 'POST',
      headers: {
        Origin: 'https://evil.example',
        Host: 'localhost:3000',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ event: 'visit', visitorId: 'visitor_api_3', sessionId: 'session_api_3', floorId: '1' }),
    }));
    expect(crossHit.status).toBe(403);
  });
});
