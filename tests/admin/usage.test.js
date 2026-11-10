import { describe, expect, it } from 'vitest';
import { imageUsage } from '../../lib/admin/usage.js';

describe('imageUsage', () => {
  it('gom nơi treo theo ảnh', () => {
    const u = imageUsage({
      frames: {
        'shell-1': { s1: { imageId: 'a' }, s2: { imageId: 'b' } },
        coffee1: { f1: { imageId: 'a' }, f2: {} },
      },
    });
    expect(u.a).toEqual(['Tầng 1 – s1', 'coffee1 – f1']);
    expect(u.b).toEqual(['Tầng 1 – s2']);
  });
  it('chịu được dữ liệu thiếu', () => {
    expect(imageUsage(null)).toEqual({});
    expect(imageUsage({ frames: { x: null } })).toEqual({});
  });
});
