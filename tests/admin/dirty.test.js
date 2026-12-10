import { describe, expect, it } from 'vitest';
import { IMAGE_FIELDS, hasImageContent, isDirty, toImageForm } from '../../lib/admin/dirty.js';

describe('isDirty / toImageForm / hasImageContent', () => {
  const saved = {
    title: 'A',
    tag: 'Đồ án sinh viên',
    author: 'SV1',
    year: '2025',
    caption: '',
    description: 'Chi tiết',
    credit: 'x',
    achievement: 'l1\nl2',
    link: 'https://umt.edu.vn',
  };
  it('IMAGE_FIELDS có đủ 9 trường', () => {
    expect(IMAGE_FIELDS).toEqual(['title', 'tag', 'caption', 'description', 'credit', 'achievement', 'author', 'year', 'link']);
  });
  it('giống bản đã lưu thì không dirty', () => {
    expect(isDirty({ ...saved }, saved)).toBe(false);
    expect(isDirty(toImageForm(saved), saved)).toBe(false);
  });
  it('thiếu trường coi như chuỗi rỗng', () => {
    expect(
      isDirty(
        toImageForm({ title: 'A', credit: 'x', achievement: 'l1\nl2' }),
        { title: 'A', credit: 'x', achievement: 'l1\nl2' },
      ),
    ).toBe(false);
  });
  it('sửa bất kỳ trường nào là dirty', () => {
    expect(isDirty({ ...saved, achievement: 'l1' }, saved)).toBe(true);
    expect(isDirty({ ...saved, title: 'B' }, saved)).toBe(true);
    expect(isDirty({ ...saved, tag: 'Giải thưởng' }, saved)).toBe(true);
    expect(isDirty({ ...saved, description: 'Khác' }, saved)).toBe(true);
    expect(isDirty({ ...saved, author: 'SV2' }, saved)).toBe(true);
    expect(isDirty({ ...saved, year: '2026' }, saved)).toBe(true);
    expect(isDirty({ ...saved, link: 'https://umt.edu.vn/2' }, saved)).toBe(true);
  });
  it('hasImageContent kiểm tra description, caption, achievement sau trim', () => {
    expect(hasImageContent(null)).toBe(false);
    expect(hasImageContent({ title: 'Chỉ tiêu đề', caption: '   ', description: '\n', achievement: '' })).toBe(false);
    expect(hasImageContent({ description: 'Nội dung chi tiết' })).toBe(true);
    expect(hasImageContent({ caption: 'Tóm tắt' })).toBe(true);
    expect(hasImageContent({ achievement: 'Giải Nhất' })).toBe(true);
  });
});

describe('shouldBlockUnload / studioDirty', () => {
  it('shouldBlockUnload theo cờ dirty', async () => {
    const { shouldBlockUnload } = await import('../../lib/admin/dirty.js');
    expect(shouldBlockUnload(true)).toBe(true);
    expect(shouldBlockUnload(false)).toBe(false);
    expect(shouldBlockUnload(undefined)).toBe(false);
  });
  it('studioDirty: trống thì sạch, có bất kỳ đầu vào nào thì dirty', async () => {
    const { studioDirty } = await import('../../lib/admin/dirty.js');
    expect(studioDirty({ roomName: '', planFile: null, panoFile: null, refFiles: [] })).toBe(false);
    expect(studioDirty({})).toBe(false);
    expect(studioDirty({ roomName: 'P1' })).toBe(true);
    expect(studioDirty({ planFile: {} })).toBe(true);
    expect(studioDirty({ panoFile: {} })).toBe(true);
    expect(studioDirty({ refFiles: [{}] })).toBe(true);
  });
});
