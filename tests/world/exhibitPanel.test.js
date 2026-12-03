import { describe, it, expect, vi } from 'vitest';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ExhibitPanel from '../../components/world/ExhibitPanel.jsx';
import {
  VISITOR_ID_RE,
  getVisitorId,
  getSessionId,
  getSavedAuthorName,
  saveAuthorName,
  sendAnalyticsHit,
} from '../../lib/data/visitorClient.js';

describe('ExhibitPanel popup', () => {
  it('không render khi image null', () => {
    expect(renderToStaticMarkup(React.createElement(ExhibitPanel, { image: null }))).toBe('');
  });

  it('render dialog căn giữa với đầy đủ thông tin, tag, mô tả chi tiết, phóng to và link https an toàn', () => {
    const html = renderToStaticMarkup(
      React.createElement(ExhibitPanel, {
        image: {
          title: 'Thiết kế 3D <script>x</script>',
          tag: 'Đồ án sinh viên',
          author: 'Nguyễn Văn A · Khoa CNTT',
          year: '2025',
          caption: 'Mô tả dự án',
          description: 'Nội dung chi tiết <b>test</b>\nĐoạn 2',
          credit: 'Ảnh: Truyền thông UMT',
          achievement: 'Giải Nhất\nCấp trường',
          link: 'https://umt.edu.vn/du-an',
        },
        imageUrl: '/uploads/abc123-1600.webp',
        items: [{ frameId: 's1' }, { frameId: 's2' }],
        index: 0,
        onSelectIndex: () => {},
        onClose: () => {},
      }),
    );
    expect(html).toContain('data-testid="exhibit-panel"');
    expect(html).toContain('role="dialog"');
    expect(html).toContain('aria-modal="true"');
    expect(html).toContain('md:min-h-[420px]');
    expect(html).toContain('Đồ án sinh viên');
    expect(html).toContain('Thiết kế 3D &lt;script&gt;x&lt;/script&gt;');
    expect(html).not.toContain('<script>x</script>');
    expect(html).toContain('Nguyễn Văn A · Khoa CNTT');
    expect(html).toContain('2025');
    expect(html).toContain('Mô tả dự án');
    expect(html).toContain('data-testid="exhibit-description"');
    expect(html).toContain('Nội dung mô tả');
    expect(html).toContain('Nội dung chi tiết &lt;b&gt;test&lt;/b&gt;\nĐoạn 2');
    expect(html).toContain('Thành tích');
    expect(html).toContain('Giải Nhất\nCấp trường');
    expect(html).toContain('Ảnh: Truyền thông UMT');
    expect(html).toContain('data-testid="exhibit-zoom-btn"');
    expect(html).toContain('Phóng to');
    expect(html).toContain('data-testid="exhibit-link"');
    expect(html).toContain('href="https://umt.edu.vn/du-an"');
    expect(html).toContain('1 / 2');
    expect(html).not.toContain('data-testid="exhibit-empty-desc"');
  });

  it('hiển thị fallback trống khi chưa có caption, description và achievement', () => {
    const html = renderToStaticMarkup(
      React.createElement(ExhibitPanel, {
        image: {
          title: 'Tác phẩm A',
        },
        imageUrl: '/uploads/abc123-1600.webp',
        onClose: () => {},
      }),
    );
    expect(html).toContain('Trưng bày');
    expect(html).toContain('data-testid="exhibit-empty-desc"');
    expect(html).toContain('Chưa có nội dung mô tả chi tiết cho tác phẩm này.');
    expect(html).not.toContain('data-testid="exhibit-description"');
  });

  it('chặn URL nguy hiểm (javascript:)', () => {
    const html = renderToStaticMarkup(
      React.createElement(ExhibitPanel, {
        image: {
          title: 'Tranh A',
          link: 'javascript:alert(1)',
        },
        imageUrl: '/uploads/abc123-1600.webp',
        onClose: () => {},
      }),
    );
    expect(html).not.toContain('data-testid="exhibit-link"');
    expect(html).not.toContain('javascript:');
  });

  it('render nút Thả tim và khu vực bình luận tương tác với imageId="img_1"', () => {
    const html = renderToStaticMarkup(
      React.createElement(ExhibitPanel, {
        imageId: 'img_1',
        image: {
          title: 'Tranh sơn dầu',
          author: 'Lê Văn B',
        },
        imageUrl: '/uploads/img_1-1600.webp',
        onClose: () => {},
      }),
    );

    // Kiểm tra nút Thả tim
    expect(html).toContain('data-testid="exhibit-like-btn"');
    expect(html).toContain('Thích');

    // Kiểm tra khu vực bình luận & form
    expect(html).toContain('data-testid="exhibit-comments"');
    expect(html).toContain('data-testid="exhibit-comment-submit"');
    expect(html).toContain('Tên của bạn (tuỳ chọn)');
    expect(html).toContain('Viết cảm nhận về tác phẩm…');
    expect(html).toContain('Hãy là người đầu tiên để lại cảm nhận cho tác phẩm này.');
  });
});

describe('visitorClient helper', () => {
  it('tạo visitorId và sessionId khớp chuẩn regex', () => {
    const vid = getVisitorId();
    const sid = getSessionId();
    expect(typeof vid).toBe('string');
    expect(VISITOR_ID_RE.test(vid)).toBe(true);
    expect(typeof sid).toBe('string');
    expect(VISITOR_ID_RE.test(sid)).toBe(true);
  });

  it('lưu và đọc lại tên khách tham quan an toàn', () => {
    saveAuthorName('  Nguyễn Văn Khách  ');
    expect(getSavedAuthorName()).toBe('Nguyễn Văn Khách');

    // Cắt tối đa 50 ký tự
    const longName = 'A'.repeat(80);
    saveAuthorName(longName);
    expect(getSavedAuthorName().length).toBe(50);
  });

  it('sendAnalyticsHit không ném lỗi trong môi trường test', async () => {
    await expect(sendAnalyticsHit({ event: 'visit' })).resolves.not.toThrow();
  });
});
