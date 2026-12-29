import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  buildChartPaths,
  exportDashboardCsv,
  formatBytes,
  formatRelativeTime,
} from '../../components/admin/DashboardPanel.jsx';

describe('DashboardPanel Helpers', () => {
  describe('formatBytes', () => {
    it('xử lý 0 và các giá trị không hợp lệ', () => {
      expect(formatBytes(0)).toBe('0 B');
      expect(formatBytes(-10)).toBe('0 B');
      expect(formatBytes(null)).toBe('0 B');
      expect(formatBytes(undefined)).toBe('0 B');
      expect(formatBytes(NaN)).toBe('0 B');
    });

    it('định dạng đúng các mức B, KB, MB, GB', () => {
      expect(formatBytes(512)).toBe('512 B');
      expect(formatBytes(1024)).toBe('1.0 KB');
      expect(formatBytes(1536)).toBe('1.5 KB');
      expect(formatBytes(1048576)).toBe('1.0 MB');
      expect(formatBytes(5242880)).toBe('5.0 MB');
      expect(formatBytes(1073741824)).toBe('1.00 GB');
      expect(formatBytes(2684354560)).toBe('2.50 GB');
    });
  });

  describe('formatRelativeTime', () => {
    const baseNow = new Date('2026-11-16T12:00:00Z');

    it('xử lý chuỗi rỗng / null', () => {
      expect(formatRelativeTime('')).toBe('');
      expect(formatRelativeTime(null)).toBe('');
    });

    it('dưới 1 phút là Vừa xong', () => {
      const t = new Date('2026-11-16T11:59:45Z').toISOString();
      expect(formatRelativeTime(t, baseNow)).toBe('Vừa xong');
    });

    it('dưới 1 giờ là X phút trước', () => {
      const t = new Date('2026-11-16T11:45:00Z').toISOString();
      expect(formatRelativeTime(t, baseNow)).toBe('15 phút trước');
    });

    it('dưới 24 giờ là X giờ trước', () => {
      const t = new Date('2026-11-16T07:00:00Z').toISOString();
      expect(formatRelativeTime(t, baseNow)).toBe('5 giờ trước');
    });

    it('1 ngày trước là Hôm qua', () => {
      const t = new Date('2026-11-15T10:00:00Z').toISOString();
      expect(formatRelativeTime(t, baseNow)).toBe('Hôm qua');
    });

    it('nhiều ngày trước', () => {
      const t = new Date('2026-11-12T10:00:00Z').toISOString();
      expect(formatRelativeTime(t, baseNow)).toBe('4 ngày trước');
    });
  });

  describe('buildChartPaths', () => {
    it('mảng rỗng trả về cấu trúc an toàn không lỗi', () => {
      const res = buildChartPaths([]);
      expect(res.linePath1).toBe('');
      expect(res.areaPath1).toBe('');
      expect(res.points1).toEqual([]);
      expect(res.xLabels).toEqual([]);
      expect(res.yTicks.length).toBeGreaterThan(0);
    });

    it('mảng toàn 0 sinh đường path hợp lệ không chứa NaN', () => {
      const sample = [
        { date: '2026-11-10', label: '10/11', pageViews: 0, sessions: 0 },
        { date: '2026-11-11', label: '11/11', pageViews: 0, sessions: 0 },
      ];
      const res = buildChartPaths(sample, 600, 200);
      expect(res.linePath1).toMatch(/^M\s/);
      expect(res.linePath1).not.toContain('NaN');
      expect(res.areaPath1).toMatch(/^M.*Z$/);
      expect(res.areaPath1).not.toContain('NaN');
      expect(res.maxVal).toBeGreaterThan(0);
    });

    it('tính toán toạ độ và SVG path cho chuỗi 7 ngày thực tế', () => {
      const sample7d = [
        { date: '2026-11-10', label: '10/11', pageViews: 12, sessions: 4 },
        { date: '2026-11-11', label: '11/11', pageViews: 25, sessions: 9 },
        { date: '2026-11-12', label: '12/11', pageViews: 48, sessions: 18 },
        { date: '2026-11-13', label: '13/11', pageViews: 30, sessions: 12 },
        { date: '2026-11-14', label: '14/11', pageViews: 65, sessions: 22 },
        { date: '2026-11-15', label: '15/11', pageViews: 80, sessions: 35 },
        { date: '2026-11-16', label: '16/11', pageViews: 42, sessions: 15 },
      ];
      const res = buildChartPaths(sample7d, 700, 250);
      expect(res.points1.length).toBe(7);
      expect(res.points2.length).toBe(7);
      expect(res.linePath1).toContain('C'); // Bezier curve
      expect(res.linePath2).toContain('C');
      expect(res.areaPath1).toContain('Z'); // khép kín vùng
      expect(res.xLabels.length).toBe(7); // 7 ngày hiển thị đủ nhãn
      expect(res.linePath1).not.toContain('NaN');
      expect(res.linePath2).not.toContain('NaN');
    });

    it('chuỗi dài 30 ngày rút gọn nhãn trục X hợp lý', () => {
      const sample30d = Array.from({ length: 30 }, (_, i) => ({
        date: `2026-11-${String(i + 1).padStart(2, '0')}`,
        label: `${i + 1}/11`,
        pageViews: i * 2,
        sessions: i,
      }));
      const res = buildChartPaths(sample30d, 700, 250);
      expect(res.points1.length).toBe(30);
      expect(res.xLabels.length).toBeLessThan(15);
      expect(res.xLabels.length).toBeGreaterThan(5);
    });
  });

  describe('exportDashboardCsv', () => {
    it('tạo chuỗi CSV UTF-8 BOM hợp lệ', () => {
      const sampleSeries = [
        { date: '2026-11-15', label: '15/11', pageViews: 100, sessions: 40, exhibitViews: 75 },
        { date: '2026-11-16', label: '16/11', pageViews: 120, sessions: 55, exhibitViews: 90 },
      ];
      const kpis = {
        totalVisitors: 250,
        avgSessionMin: 6.5,
        totalPageViews: 1500,
        totalLikes: 88,
        totalComments: 14,
        assignedFrames: 45,
        totalImages: 60,
      };

      const csv = exportDashboardCsv(sampleSeries, kpis);
      expect(csv.startsWith('\uFEFF')).toBe(true);
      expect(csv).toContain('BÁO CÁO THỐNG KÊ TRUY CẬP');
      expect(csv).toContain('2026-11-15');
      expect(csv).toContain('120');
      expect(csv).toContain('250');
    });
  });

  describe('Zero Raw Hex Audit', () => {
    const adminFiles = [
      'components/admin/ui.js',
      'components/admin/AdminGate.jsx',
      'components/admin/LoginForm.jsx',
      'components/admin/DashboardPanel.jsx',
      'components/admin/charts.jsx',
      'components/admin/AdminApp.jsx',
      'app/error.jsx',
      'app/global-error.jsx',
    ];

    it.each(adminFiles)('%s không chứa bất kỳ mã hex màu cứng (#...) nào', (relPath) => {
      const absPath = path.resolve(relPath);
      const code = readFileSync(absPath, 'utf8');

      // Tìm các chuỗi kiểu #123, #123456, #abcdef... ngoại trừ hash link như '#asg-piece' hay '#admin-password'
      const hexPattern = /#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})\b/g;
      const matches = code.match(hexPattern) || [];

      // Lọc các trường hợp hợp lệ nếu có id selector trong query/svg href (không phải mã màu)
      const colorHexes = matches.filter((m) => {
        // Nếu là tên id quen thuộc không phải màu hex
        if (m.toLowerCase() === '#admin-password') return false;
        return true;
      });

      expect(colorHexes).toEqual([]);
    });
  });

  describe('Error Boundary & Stale Chunk Detection', () => {
    it('isStaleChunkError nhận diện đúng lỗi lệch gói chunk sau khi rebuild', async () => {
      const { isStaleChunkError } = await import('../../app/error.jsx');
      expect(isStaleChunkError({ name: 'ChunkLoadError', message: 'Loading chunk 255 failed.' })).toBe(true);
      expect(isStaleChunkError(new Error('Failed to fetch dynamically imported module: http://10.11.12.93:3011/_next/static/chunks/123.js'))).toBe(true);
      expect(isStaleChunkError(new Error('Normal runtime error'))).toBe(false);
    });
  });
});
