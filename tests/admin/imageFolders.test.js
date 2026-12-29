import { describe, expect, it } from 'vitest';
import {
  FOLDER_ALL,
  FOLDER_UNFILED,
  buildFolderTree,
  countByFolder,
  effectiveFolder,
  folderLabels,
  matchesFolder,
  uploadFolderFor,
} from '../../lib/admin/imageFolders.js';
import { normalizeImages, safeImageFolder } from '../../lib/data/schema.js';

const site = { floors: [{ id: '1', name: 'Tầng 1' }, { id: '3', name: 'Lầu 3' }] };
const layout = {
  floors: {
    1: { rooms: [{ id: 'coffee1' }, { id: 'atrium' }] },
    3: { rooms: [{ id: 'library' }, { id: 'coffee1' }] },
  },
};
const exhibits = {
  frames: {
    'shell-1': { s1: { imageId: 'aaa' } },
    coffee1: { f1: { imageId: 'bbb' } },
  },
};

describe('safeImageFolder / normalizeImages.folder', () => {
  it('chỉ nhận mã khu vực hợp lệ, chặn chuỗi nguy hiểm', () => {
    expect(safeImageFolder('coffee1')).toBe('coffee1');
    expect(safeImageFolder(' shell-2 ')).toBe('shell-2');
    expect(safeImageFolder('../etc')).toBe('');
    expect(safeImageFolder('<script>')).toBe('');
    expect(safeImageFolder('__proto__')).toBe('');
    expect(safeImageFolder('constructor')).toBe('');
    expect(safeImageFolder('a'.repeat(41))).toBe('');
    expect(safeImageFolder(42)).toBe('');
  });

  it('normalizeImages giữ folder hợp lệ, bỏ folder xấu', () => {
    const r = normalizeImages({ items: { a: { title: 'x', folder: 'library' }, b: { title: 'y', folder: 'a b' } } });
    expect(r.items.a.folder).toBe('library');
    expect(r.items.b.folder).toBe('');
  });
});

describe('buildFolderTree', () => {
  it('mỗi tầng có thư mục Sảnh + các phòng, không lặp phòng giữa các tầng', () => {
    const tree = buildFolderTree(site, layout, { coffee1: 'Coffee Tầng 1' });
    expect(tree.map((t) => t.floorId)).toEqual(['1', '3']);
    expect(tree[0].folders.map((f) => f.key)).toEqual(['shell-1', 'coffee1', 'atrium']);
    expect(tree[0].folders[0].label).toBe('Sảnh – Tầng 1');
    expect(tree[0].folders[1].label).toBe('Coffee Tầng 1 (coffee1)');
    expect(tree[0].folders[2].label).toBe('atrium');
    expect(tree[1].folders.map((f) => f.key)).toEqual(['shell-3', 'library']);
    expect(folderLabels(tree)['shell-3']).toBe('Sảnh – Lầu 3');
  });

  it('dữ liệu thiếu không lỗi', () => {
    expect(buildFolderTree(null, null)).toEqual([]);
    expect(buildFolderTree({ floors: [{ id: '9' }] }, {})[0].folders).toEqual([{ key: 'shell-9', label: 'Sảnh – Tầng 9', kind: 'shell' }]);
  });
});

describe('effectiveFolder / countByFolder / matchesFolder', () => {
  const entries = [
    ['aaa', { title: 'treo sảnh' }],
    ['bbb', { title: 'treo coffee nhưng gán thư viện', folder: 'library' }],
    ['ccc', { title: 'chưa treo, chưa gán' }],
    ['ddd', { title: 'gán coffee', folder: 'coffee1' }],
  ];

  it('ưu tiên thư mục gán tay, sau đó tự xếp theo nơi treo', () => {
    expect(effectiveFolder('aaa', entries[0][1], exhibits)).toEqual({ key: 'shell-1', auto: true });
    expect(effectiveFolder('bbb', entries[1][1], exhibits)).toEqual({ key: 'library', auto: false });
    expect(effectiveFolder('ccc', entries[2][1], exhibits)).toEqual({ key: '', auto: false });
  });

  it('đếm và lọc đúng theo thư mục', () => {
    expect(countByFolder(entries, exhibits)).toEqual({ 'shell-1': 1, library: 1, '': 1, coffee1: 1 });
    const ids = (filter) => entries.filter(([id, img]) => matchesFolder(filter, id, img, exhibits)).map(([id]) => id);
    expect(ids(FOLDER_ALL)).toEqual(['aaa', 'bbb', 'ccc', 'ddd']);
    expect(ids(FOLDER_UNFILED)).toEqual(['ccc']);
    expect(ids('coffee1')).toEqual(['ddd']);
    expect(ids('shell-1')).toEqual(['aaa']);
  });

  it('ảnh tải lên khi đang mở thư mục phòng thì vào đúng thư mục đó', () => {
    expect(uploadFolderFor('coffee1')).toBe('coffee1');
    expect(uploadFolderFor(FOLDER_ALL)).toBe('');
    expect(uploadFolderFor(FOLDER_UNFILED)).toBe('');
  });
});
