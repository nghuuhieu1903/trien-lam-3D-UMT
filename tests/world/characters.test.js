import { describe, it, expect } from 'vitest';
import { TOUR_DATA } from '../../data/tourData.js';
import {
  CHARACTER_STORAGE_KEY,
  clipRole,
  findCharacter,
  hasCharacter,
  isFbxUrl,
  readSavedCharacterId,
  removeRootDrift,
  saveCharacterId,
} from '../../lib/world/characters.js';

const list = [{ id: 'a' }, { id: 'b' }];

describe('findCharacter', () => {
  it('trả đúng nhân vật theo mã', () => expect(findCharacter(list, 'b')).toBe(list[1]));
  it('mã lạ thì lấy nhân vật đầu', () => expect(findCharacter(list, 'zzz')).toBe(list[0]));
  it('danh sách rỗng thì trả null', () => expect(findCharacter([], 'a')).toBeNull());
});

describe('hasCharacter', () => {
  it('phân biệt mã có và không có', () => {
    expect(hasCharacter(list, 'a')).toBe(true);
    expect(hasCharacter(list, null)).toBe(false);
  });
});

describe('isFbxUrl', () => {
  it('nhận đuôi .fbx, không phân biệt hoa thường', () => {
    expect(isFbxUrl('/models/a.fbx')).toBe(true);
    expect(isFbxUrl('/models/a.FBX?v=2')).toBe(true);
    expect(isFbxUrl('/models/a.glb')).toBe(false);
  });
});

describe('clipRole', () => {
  it('nhận tên hoạt cảnh đứng, đi, chạy', () => {
    expect(clipRole('Idle')).toBe('idle');
    expect(clipRole('Armature|Walk')).toBe('walk');
    expect(clipRole('Fast Run')).toBe('run');
  });
  it('tên khác thì không có vai trò', () => expect(clipRole('mixamo.com')).toBeNull());
});

describe('removeRootDrift', () => {
  const clipOf = (name, values) => ({ tracks: [{ name, times: new Float32Array([0, 1, 2]), values: new Float32Array(values) }] });

  it('bỏ phần tiến về phía trước, giữ nhún lên xuống và lắc ngang', () => {
    const clip = clipOf('mixamorigHips.position', [1, 90, 0, 3, 95, 100, 1, 90, 200]);
    removeRootDrift(clip);
    expect([...clip.tracks[0].values]).toEqual([1, 90, 0, 3, 95, 0, 1, 90, 0]);
  });
  it('clip lặp khép kín giữ nguyên', () => {
    const v = [1, 90, 2, 5, 95, 7, 1, 90, 2];
    const clip = clipOf('mixamorigHips.position', v);
    removeRootDrift(clip);
    expect([...clip.tracks[0].values]).toEqual(v);
  });
  it('không đụng vào xương khác', () => {
    const v = [0, 0, 0, 0, 0, 5, 0, 0, 10];
    const clip = clipOf('mixamorigLeftFoot.position', v);
    removeRootDrift(clip);
    expect([...clip.tracks[0].values]).toEqual(v);
  });
});

describe('lưu lựa chọn', () => {
  const memory = () => {
    const data = {};
    return { getItem: (k) => data[k] ?? null, setItem: (k, v) => { data[k] = v; } };
  };
  const broken = { getItem: () => { throw new Error('blocked'); }, setItem: () => { throw new Error('blocked'); } };

  it('đọc lại được mã đã lưu', () => {
    const s = memory();
    saveCharacterId(s, 'b');
    expect(s.getItem(CHARACTER_STORAGE_KEY)).toBe('b');
    expect(readSavedCharacterId(s)).toBe('b');
  });
  it('trình duyệt chặn lưu trữ thì không lỗi', () => {
    expect(readSavedCharacterId(broken)).toBeNull();
    expect(readSavedCharacterId(null)).toBeNull();
    expect(() => saveCharacterId(broken, 'a')).not.toThrow();
  });
});

describe('TOUR_DATA.characters', () => {
  it('có linh vật và nhân vật Hip Hop, mã không trùng, đủ đường dẫn', () => {
    const ids = TOUR_DATA.characters.map((c) => c.id);
    expect(ids).toContain('linh-vat');
    expect(ids).toContain('hip-hop');
    expect(ids).toContain('chay-bo');
    expect(new Set(ids).size).toBe(ids.length);
    TOUR_DATA.characters.forEach((c) => {
      expect(c.name).toBeTruthy();
      expect(c.url).toMatch(/^\/models\//);
    });
  });
});
