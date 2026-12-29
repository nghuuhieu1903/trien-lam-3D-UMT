import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const read = (p) => readFileSync(path.resolve(p), 'utf8');

describe('CulturalDetailModal, CulturalIcons & CulturalSpacePortal kỷ luật token và bảo mật', () => {
  it('không dùng dangerouslySetInnerHTML, không có mã hex cứng và lọc liên kết ngoài qua safeExternalUrl', () => {
    for (const file of [
      'components/cultural/CulturalIcons.jsx',
      'components/cultural/CulturalDetailModal.jsx',
      'components/cultural/CulturalSpacePortal.jsx',
    ]) {
      const src = read(file);
      expect(src, file).not.toContain('dangerouslySetInnerHTML');
      expect(src, file).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(src, file).not.toMatch(/\b(bg|text|border|ring)-(white|black|slate|gray|zinc|neutral|stone)\b/);
    }
    const modalSrc = read('components/cultural/CulturalDetailModal.jsx');
    expect(modalSrc).toContain('safeExternalUrl');
    expect(modalSrc).toContain('noopener noreferrer');
    expect(modalSrc).toContain('role="dialog"');
    expect(modalSrc).toContain('aria-modal="true"');
  });

  it('CulturalSpacePortal tuân thủ yêu cầu không sử dụng menu (<nav>), có đầy đủ khối Bento v58 và dòng bản quyền /license', () => {
    const portalSrc = read('components/cultural/CulturalSpacePortal.jsx');
    expect(portalSrc).not.toMatch(/<nav\b/i);
    expect(portalSrc).toContain('copyrightLine()');
    expect(portalSrc).toContain('href="/license"');
    for (const testId of [
      'cultural-portal',
      'portal-enter-3d',
      'portal-enter-floor2',
      'portal-open-360',
      'bento-biography',
      'bento-treasures',
      'bento-exhibition',
      'bento-media',
      'bento-youth-stack',
      'open-reflection-btn',
    ]) {
      expect(portalSrc, `Thiếu data-testid="${testId}"`).toContain(`data-testid="${testId}"`);
    }
  });

  it('trang chủ vào thẳng tour 3D, không gắn CulturalSpacePortal, và giữ đúng chuẩn token', () => {
    const layoutSrc = read('app/layout.js');
    expect(layoutSrc).toContain('Không gian Văn hóa Hồ Chí Minh');

    const pageSrc = read('app/page.js');
    expect(pageSrc).toContain('CampusWorld3D');
    expect(pageSrc).not.toContain('CulturalSpacePortal');
    expect(pageSrc).not.toContain('onOpenPortal');
    expect(pageSrc).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(pageSrc).not.toMatch(/\b(bg|text|border|ring)-(white|black|slate|gray|zinc|neutral|stone)\b/);

    const worldSrc = read('components/CampusWorld3D.jsx');
    expect(worldSrc).toContain('portalOpen');
    expect(worldSrc).toContain('data-testid="open-cultural-portal"');
    expect(worldSrc).not.toMatch(/\b(bg|text|border|ring)-(white|black|slate|gray|zinc|neutral|stone)\b/);
  });

  it('không bị Tailwind purge lớp tỉ lệ pill, không bóp hẹp cột giữa ở tablet md và đồng bộ đúng số liệu thật (0% / likesCount)', () => {
    const twSrc = read('tailwind.config.js');
    expect(twSrc).toContain('./data/**/*.{js,jsx}');

    const portalSrc = read('components/cultural/CulturalSpacePortal.jsx');
    expect(portalSrc).toContain('md:col-span-2 xl:col-span-6');
    expect(portalSrc).not.toContain('Math.max(12');

    const modalSrc = read('components/cultural/CulturalDetailModal.jsx');
    expect(modalSrc).not.toContain('Math.max(19');
    expect(modalSrc).not.toContain('useState(19)');
  });
});
