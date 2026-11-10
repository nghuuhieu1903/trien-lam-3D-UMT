import { describe, expect, it } from 'vitest';
import { planResize } from '../../lib/admin/resizeImage.js';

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
});
