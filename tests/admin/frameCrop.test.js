import { describe, expect, it } from 'vitest';
import {
  aspectRatioStatus,
  computeCropOutputSize,
  computeDrawTransform,
  normalizeRotation,
} from '../../lib/admin/frameCrop.js';

describe('lib/admin/frameCrop', () => {
  it('đánh giá chính xác độ khớp tỉ lệ giữa ảnh và khung', () => {
    expect(aspectRatioStatus(1600, 1100, 1.6, 1.1).severity).toBe('ok');
    expect(aspectRatioStatus(1600, 1100, 1.6, 1.1).mismatch).toBe(false);

    const warn = aspectRatioStatus(1600, 1300, 1.6, 1.0);
    expect(warn.mismatch).toBe(true);
    expect(warn.severity).toBe('warn');

    const high = aspectRatioStatus(800, 1600, 1.6, 1.0);
    expect(high.mismatch).toBe(true);
    expect(high.severity).toBe('high');
  });

  it('tính kích thước xuất đúng tỉ lệ khung với cạnh dài maxEdge', () => {
    expect(computeCropOutputSize(1.6, 1.1, 1600)).toEqual({ w: 1600, h: 1100 });
    expect(computeCropOutputSize(1.0, 1.4, 1600)).toEqual({ w: 1143, h: 1600 });
    expect(computeCropOutputSize(1.2, 1.2, 512)).toEqual({ w: 512, h: 512 });
  });

  it('computeDrawTransform ở chế độ cover phủ kín khung và không kéo hở viền', () => {
    const tr = computeDrawTransform({
      srcW: 2000,
      srcH: 1000,
      dstW: 1000,
      dstH: 1000,
      mode: 'cover',
      zoom: 1,
      panX: 1,
      panY: 1,
    });
    expect(tr.drawW).toBe(2000);
    expect(tr.drawH).toBe(1000);
    expect(tr.maxShiftX).toBe(500);
    expect(tr.maxShiftY).toBe(0);
    expect(tr.offsetX).toBe(500);
    expect(tr.offsetY).toBe(0);
  });

  it('computeDrawTransform hỗ trợ contain + xoay 90 độ hoán đổi kích thước hiệu dụng', () => {
    const tr = computeDrawTransform({
      srcW: 1600,
      srcH: 800,
      dstW: 500,
      dstH: 1000,
      mode: 'contain',
      zoom: 1,
      rotation: 90,
    });
    expect(tr.rotDeg).toBe(90);
    expect(tr.boundW).toBeCloseTo(500, 5);
    expect(tr.boundH).toBeCloseTo(1000, 5);
  });

  it('chuẩn hóa góc xoay về 0/90/180/270', () => {
    expect(normalizeRotation(-90)).toBe(270);
    expect(normalizeRotation(450)).toBe(90);
    expect(normalizeRotation(360)).toBe(0);
  });
});
