import { describe, expect, it } from 'vitest';
import {
  CULTURAL_ENGAGEMENT_ID,
  CULTURAL_SPACE_DATA,
  shouldOpenPortalByDefault,
} from '../../data/culturalSpaceData.js';
import { ID_RE, safeExternalUrl } from '../../lib/data/schema.js';
import {
  addImageComment,
  buildDashboardSummary,
  isSafeImageId,
  toggleImageLike,
} from '../../lib/data/engagement.js';

describe('Dữ liệu Không gian Văn hóa Hồ Chí Minh', () => {
  it('có đúng 6 giai đoạn tiểu sử xếp tăng dần nghiêm ngặt và đã hiệu đính giai đoạn 1954-1969', () => {
    const stages = CULTURAL_SPACE_DATA.biographyStages;
    expect(stages).toHaveLength(6);
    for (let i = 1; i < stages.length; i++) {
      expect(stages[i].startYear).toBeGreaterThan(stages[i - 1].startYear);
    }
    const last = stages[5];
    expect(last.period).toBe('1954 – 1969');
    expect(last.summary + ' ' + last.paragraphs.join(' ')).not.toContain('Điện Biên Phủ');
    expect(last.summary + ' ' + last.paragraphs.join(' ')).toContain('Di chúc');

    const dump = JSON.stringify(CULTURAL_SPACE_DATA);
    expect(dump).not.toContain('Triễn lãm');
    expect(dump).not.toContain('Xác hội');
  });

  it('đủ 05 Bảo vật Quốc gia, 12 sách tư liệu, 07 bài Học Bác mỗi ngày và 09 tư liệu Thanh niên với URL an toàn', () => {
    expect(CULTURAL_SPACE_DATA.nationalTreasures).toHaveLength(5);
    expect(CULTURAL_SPACE_DATA.bookCollection).toHaveLength(12);
    expect(CULTURAL_SPACE_DATA.dailyLessons).toHaveLength(7);
    expect(CULTURAL_SPACE_DATA.youthMedia).toHaveLength(9);

    const urls = [
      ...CULTURAL_SPACE_DATA.introAccordion.map((x) => x.externalUrl).filter(Boolean),
      ...CULTURAL_SPACE_DATA.youthMedia.map((x) => x.externalUrl).filter(Boolean),
      ...CULTURAL_SPACE_DATA.dailyLessons.map((x) => x.externalUrl).filter(Boolean),
    ];
    expect(urls.length).toBeGreaterThanOrEqual(5);
    for (const u of urls) {
      expect(safeExternalUrl(u)).toBe(u);
    }
  });

  it('shouldOpenPortalByDefault tắt Portal khi URL có floor, draft, debug, fps hoặc tour', () => {
    expect(shouldOpenPortalByDefault('')).toBe(true);
    expect(shouldOpenPortalByDefault('?utm_source=fb')).toBe(true);
    expect(shouldOpenPortalByDefault(new URLSearchParams(''))).toBe(true);
    expect(shouldOpenPortalByDefault('?floor=2')).toBe(false);
    expect(shouldOpenPortalByDefault('?draft=1')).toBe(false);
    expect(shouldOpenPortalByDefault('?debug=1')).toBe(false);
    expect(shouldOpenPortalByDefault('?fps=1')).toBe(false);
    expect(shouldOpenPortalByDefault('?tour=1')).toBe(false);
  });

  it('ánh xạ mã kgvh-hcm-cam-nghi an toàn trong engagement và không sinh ảnh /uploads 404 trên Dashboard', () => {
    expect(ID_RE.test(CULTURAL_ENGAGEMENT_ID)).toBe(true);
    expect(isSafeImageId(CULTURAL_ENGAGEMENT_ID)).toBe(true);

    let eng = { items: {}, recent: [] };
    eng = toggleImageLike(eng, { imageId: CULTURAL_ENGAGEMENT_ID, visitorId: 'visitor_123456' }).next;
    eng = addImageComment(eng, {
      imageId: CULTURAL_ENGAGEMENT_ID,
      visitorId: 'visitor_123456',
      authorName: 'Nguyễn Văn A - CNTT K24',
      content: 'Quyết tâm học tập và rèn luyện theo gương Bác.',
    }).next;

    const summary = buildDashboardSummary({
      analytics: { days: {} },
      engagement: eng,
      images: { items: {} },
      exhibits: { frames: {} },
    });

    expect(summary.recentActivity[0].imageTitle).toBe('Sổ vàng Cảm nghĩ – Không gian Văn hóa HCM');
    expect(summary.recentActivity[0].thumbUrl).toBe('/panos/umt-logo.png');
    expect(summary.topExhibits[0].title).toBe('Sổ vàng Cảm nghĩ – Không gian Văn hóa HCM');
    expect(summary.topExhibits[0].thumbUrl).toBe('/panos/umt-logo.png');
  });
});
