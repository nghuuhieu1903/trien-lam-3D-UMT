import { existsSync, readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { ADMIN_HELP, TOUR_HELP } from '../../data/helpContent.js';
import sizes from '../../data/helpImages.json';
import { plain, searchHelp, splitUi } from '../../lib/help/search.js';

const read = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(dir, e.name);
  if (e.isDirectory()) return e.name === 'help' ? [] : read(p);
  return /\.jsx?$/.test(e.name) ? [readFileSync(p, 'utf8')] : [];
});
const uiSource = read('components').join('\n');
const texts = (t) => [...(t.steps ?? []).map((s) => s.text), ...t.faqs.flatMap((f) => [f.q, f.a])];

describe('data/helpContent.js', () => {
  it('mỗi màn hình quản trị có đúng một mục trợ giúp cùng mã và cùng tên', () => {
    const src = readFileSync('components/admin/AdminApp.jsx', 'utf8');
    const screens = [...src.matchAll(/\{ id: '([a-z0-9]+)', label: '([^']+)', icon:/g)].map((m) => [m[1], m[2]]);
    expect(screens.length).toBeGreaterThan(8);
    expect(ADMIN_HELP.filter((t) => t.screen).map((t) => [t.id, t.label])).toEqual(screens);
  });

  it('mã mục không trùng, mục nào cũng có câu hỏi', () => {
    for (const list of [TOUR_HELP, ADMIN_HELP]) {
      expect(new Set(list.map((t) => t.id)).size).toBe(list.length);
      for (const t of list) expect(t.faqs.length, t.id).toBeGreaterThan(0);
    }
  });

  it('bước nào cũng có ảnh minh hoạ, không thừa ảnh', () => {
    const imgs = [...TOUR_HELP, ...ADMIN_HELP].flatMap((t) => (t.steps ?? []).map((s) => s.img));
    expect(new Set(imgs).size).toBe(imgs.length);
    expect(imgs.filter((n) => !sizes[n] || !existsSync(`public/help/${n}.webp`))).toEqual([]);
    expect(Object.keys(sizes).filter((n) => !imgs.includes(n))).toEqual([]);
  });

  it('tên nút, tên mục trong [[ ]] có thật trên giao diện', () => {
    const missing = [...TOUR_HELP, ...ADMIN_HELP].flatMap(texts).flatMap(splitUi).filter((p) => p.ui)
      .map((p) => p.text).filter((name) => !uiSource.includes(name));
    expect([...new Set(missing)]).toEqual([]);
  });
});

describe('lib/help/search.js', () => {
  it('tìm không dấu, đủ mọi từ, chỉ giữ mục khớp', () => {
    const r = searchHelp(ADMIN_HELP, 'luu nhap khach khong thay');
    expect(r[0].id).toBe('start');
    expect(r[0].faqs.some((f) => f.q.includes('lưu nháp mà khách không thấy'))).toBe(true);
    expect(searchHelp(TOUR_HELP, 'nhac').some((t) => t.id === 'trouble' && t.faqs.length === 1)).toBe(true);
    expect(searchHelp(ADMIN_HELP, 'zzzz')).toEqual([]);
    expect(searchHelp(ADMIN_HELP, '   ')).toEqual([]);
  });

  it('tách tên giao diện và bỏ dấu', () => {
    expect(splitUi('Bấm [[Lưu]] nhé')).toEqual([{ ui: false, text: 'Bấm ' }, { ui: true, text: 'Lưu' }, { ui: false, text: ' nhé' }]);
    expect(plain('Đổi mật khẩu')).toBe('doi mat khau');
  });
});
