// Giấy phép UMT phải hiện trên website và khớp với file LICENSE gốc; logo dùng đúng file logo sạch của trường.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { LICENSE_INFO, THIRD_PARTY_NOTICES, copyrightLine } from '../../lib/license.js';
import { TOUR_DATA } from '../../data/tourData.js';

const read = (p) => readFileSync(path.resolve(p), 'utf8');
const pkgLicense = (name) => JSON.parse(read(`node_modules/${name}/package.json`)).license;

describe('lib/license.js', () => {
  it('khớp chủ sở hữu, năm và mã SPDX với file LICENSE', () => {
    const license = read('LICENSE');
    expect(license).toContain(`Copyright (c) ${LICENSE_INFO.year} ${LICENSE_INFO.owner}`);
    expect(license).toContain(LICENSE_INFO.ownerEn);
    expect(license).toContain(`SPDX-License-Identifier: ${LICENSE_INFO.spdx}`);
    expect(LICENSE_INFO.spdx).toBe('LicenseRef-UMT-Proprietary');
  });

  it('dòng bản quyền ngắn gọn, có ký hiệu © và câu bảo lưu mọi quyền', () => {
    expect(copyrightLine()).toBe(`© ${LICENSE_INFO.year} ${LICENSE_INFO.owner} (UMT). Bảo lưu mọi quyền.`);
  });

  it('giấy phép bên thứ ba khớp với package.json của từng thư viện đang cài', () => {
    const deps = Object.keys(JSON.parse(read('package.json')).dependencies);
    const libs = THIRD_PARTY_NOTICES.filter((n) => n.kind === 'npm');
    expect(libs.map((n) => n.name).sort()).toEqual([...deps].sort());
    for (const n of libs) expect([n.name, n.license]).toEqual([n.name, pkgLicense(n.name)]);
  });

  it('ghi nguồn texture CC0 và hoạt ảnh nhân vật Mixamo', () => {
    const assets = THIRD_PARTY_NOTICES.filter((n) => n.kind === 'asset');
    expect(assets.find((n) => n.name.includes('ambientCG'))?.license).toBe('CC0 1.0');
    expect(assets.some((n) => n.name.includes('Mixamo'))).toBe(true);
  });
});

describe('website gắn giấy phép UMT', () => {
  it('metadata trang có tác giả, nhà phát hành và bản quyền UMT', () => {
    const src = read('app/layout.js');
    expect(src).toMatch(/from '@\/lib\/license'/);
    expect(src).toMatch(/authors:/);
    expect(src).toMatch(/publisher:/);
    expect(src).toMatch(/copyright:/);
  });

  it('có trang /license hiển thị giấy phép và chỉ dùng semantic token', () => {
    const src = read('app/license/page.js');
    expect(src).toMatch(/from '@\/lib\/license'/);
    expect(src).toMatch(/THIRD_PARTY_NOTICES/);
    expect(src).toMatch(/umt-logo\.png/);
    expect(src).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(src).not.toMatch(/\b(bg|text)-(white|black)\b|\bbg-(slate|gray)-/);
  });

  it('tour hiện dòng bản quyền và liên kết tới /license', () => {
    for (const f of ['components/CampusWorld3D.jsx', 'components/VirtualTour.jsx']) {
      const src = read(f);
      expect(src, f).toMatch(/copyrightLine\(\)/);
      expect(src, f).toMatch(/href="\/license"/);
    }
  });
});

describe('logo UMT', () => {
  it('logo mặc định của tour là file logo sạch, không phải trang hướng dẫn nhận diện', () => {
    expect(TOUR_DATA.logos.primary).toBe('/panos/umt-logo.png');
    expect(read('components/admin/TourSettings.jsx')).not.toMatch(/logo-primary\.png/);
  });

  it('biểu tượng trang (favicon / apple icon) vuông, dựng từ logo UMT', async () => {
    for (const f of ['app/icon.png', 'app/apple-icon.png']) {
      expect(existsSync(path.resolve(f)), f).toBe(true);
      const { width, height } = await sharp(path.resolve(f)).metadata();
      expect(width, f).toBe(height);
    }
  });
});
