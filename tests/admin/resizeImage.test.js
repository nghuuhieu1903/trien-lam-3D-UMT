import { describe, expect, it } from 'vitest';
import { MAX_FILE_BYTES, MAX_PANO_BYTES, planResize, preparePanoImage } from '../../lib/admin/resizeImage.js';

describe('planResize', () => {
  it('thu nhỏ theo cạnh dài', () => {
    expect(planResize(4000, 3000, 1600)).toEqual({ w: 1600, h: 1200 });
  });
  it('giữ nguyên ảnh nhỏ hơn giới hạn', () => {
    expect(planResize(800, 600, 1600)).toEqual({ w: 800, h: 600 });
  });
  it('ảnh dọc', () => {
    expect(planResize(1000, 5000, 512)).toEqual({ w: 102, h: 512 });
  });
  it('không bao giờ ra 0', () => {
    expect(planResize(10, 5000, 512)).toEqual({ w: 1, h: 512 });
  });
  it('giới hạn file ảnh thường 10 MB và panorama 25 MB', () => {
    expect(MAX_FILE_BYTES).toBe(10 * 1024 * 1024);
    expect(MAX_PANO_BYTES).toBe(25 * 1024 * 1024);
    expect(typeof preparePanoImage).toBe('function');
  });
});
