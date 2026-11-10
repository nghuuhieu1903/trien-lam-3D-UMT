import { describe, expect, it } from 'vitest';
import { isDirty } from '../../lib/admin/dirty.js';

describe('isDirty', () => {
  const saved = { title: 'A', caption: '', credit: 'x', achievement: 'l1\nl2' };
  it('giống bản đã lưu thì không dirty', () => {
    expect(isDirty({ ...saved }, saved)).toBe(false);
  });
  it('thiếu trường coi như chuỗi rỗng', () => {
    expect(isDirty({ title: 'A', caption: '', credit: 'x', achievement: 'l1\nl2' }, { title: 'A', credit: 'x', achievement: 'l1\nl2' })).toBe(false);
  });
  it('sửa bất kỳ trường nào là dirty', () => {
    expect(isDirty({ ...saved, achievement: 'l1' }, saved)).toBe(true);
    expect(isDirty({ ...saved, title: 'B' }, saved)).toBe(true);
  });
});
