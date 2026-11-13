// Chữ sửa được trong phòng: ctx.text (bindTexts / resolveText), gộp nội dung (applyContent), vẽ chữ vừa khung (fitText).
import { describe, it, expect } from 'vitest';
import { applyContent, bindTexts, cleanText, fitText, resolveText, resolvedTexts } from '../../lib/rooms/text.js';

// 2D context giả: mỗi ký tự rộng 0,6 × cỡ chữ (px), ghi lại các lần vẽ.
function fakeG(font = '900 32px "Plus Jakarta Sans", sans-serif') {
  const calls = [];
  const g = {
    font,
    measureText: (t) => ({ width: String(t).length * 0.6 * Number(/(\d+(?:\.\d+)?)px/.exec(g.font)[1]) }),
    fillText: (t, x, y) => calls.push({ op: 'fill', t, x, y, font: g.font }),
    strokeText: (t, x, y) => calls.push({ op: 'stroke', t, x, y, font: g.font }),
  };
  return { g, calls };
}

const meta = {
  points: [
    { id: 'a', title: 'A', tag: 'tA', desc: 'dA', specs: [{ label: 'L', value: 'V' }], x: 1, y: 1, z: 1 },
    { id: 'b', title: 'B', desc: 'dB', x: 2, z: 2 },
  ],
  texts: {
    'bang.tieuDe': { label: 'Tiêu đề', default: 'HÀNH TRÌNH' },
    'bang.ghiChu': { label: 'Ghi chú', default: 'Dòng 1\nDòng 2', multiline: true, maxLength: 20 },
  },
};

describe('resolveText / bindTexts', () => {
  it('chưa sửa thì trả chữ mặc định, đã sửa thì trả value', () => {
    expect(resolveText(meta, 'bang.tieuDe')).toBe('HÀNH TRÌNH');
    const eff = applyContent(meta, { texts: { 'bang.tieuDe': 'MÙA TUYỂN SINH 2027' } });
    expect(resolveText(eff, 'bang.tieuDe')).toBe('MÙA TUYỂN SINH 2027');
    expect(bindTexts({ a: 1 }, eff).text('bang.ghiChu')).toBe('Dòng 1\nDòng 2');
    expect(resolvedTexts(eff)).toEqual({ 'bang.tieuDe': 'MÙA TUYỂN SINH 2027', 'bang.ghiChu': 'Dòng 1\nDòng 2' });
  });

  it('khoá chưa khai báo thì báo lỗi rõ ràng (phòng gọi nhầm khoá)', () => {
    expect(() => resolveText(meta, 'khong.co')).toThrow('Chữ "khong.co" chưa khai báo trong meta.texts');
    expect(() => resolveText(meta, 'toString')).toThrow();
  });

  it('bindTexts giữ các hàm khác của ctx và không sửa ctx gốc', () => {
    const ctx = { toon: () => 1 };
    const bound = bindTexts(ctx, meta);
    expect(bound.toon).toBe(ctx.toon);
    expect(ctx.text).toBeUndefined();
  });
});

describe('cleanText', () => {
  it('cắt khoảng trắng hai đầu, gộp dòng khi không multiline, cắt theo maxLength', () => {
    expect(cleanText({}, '  a \r\n b  ')).toBe('a b');
    expect(cleanText({ multiline: true }, ' a\r\nb ')).toBe('a\nb');
    expect(cleanText({ maxLength: 5 }, 'abcdefgh')).toBe('abcde');
    expect(cleanText({}, 'x'.repeat(500))).toHaveLength(200);
    expect(cleanText({ maxLength: 999 }, 'x'.repeat(500))).toHaveLength(200);
  });
});

describe('applyContent', () => {
  it('gộp chữ điểm theo id (vị trí giữ của code), bỏ điểm ẩn, bỏ mã lạ', () => {
    const eff = applyContent(meta, {
      points: { a: { title: 'A mới', specs: [] }, b: { hidden: true }, zz: { title: 'lạ' } },
    });
    expect(eff.points).toEqual([{ id: 'a', title: 'A mới', tag: 'tA', desc: 'dA', specs: [], x: 1, y: 1, z: 1 }]);
    expect(meta.points[0].title).toBe('A');
    expect(meta.points).toHaveLength(2);
  });

  it('chữ vẽ: chỉ khoá đã khai báo, theo multiline / maxLength của khai báo; meta gốc không đổi', () => {
    const eff = applyContent(meta, { texts: { 'bang.tieuDe': 'Hai\ndòng', 'bang.ghiChu': 'x'.repeat(50), la: 'lạ' } });
    expect(eff.texts['bang.tieuDe'].value).toBe('Hai dòng');
    expect(eff.texts['bang.ghiChu'].value).toBe('x'.repeat(20));
    expect(eff.texts.la).toBeUndefined();
    expect(meta.texts['bang.tieuDe'].value).toBeUndefined();
  });
});

describe('fitText', () => {
  it('chữ vừa thì vẽ đúng một lần, đúng chỗ, đúng font (y như fillText)', () => {
    const { g, calls } = fakeG();
    const font = g.font;
    const r = fitText(g, 'ABC', 256, 55, { maxWidth: 400 });
    expect(calls).toEqual([{ op: 'fill', t: 'ABC', x: 256, y: 55, font }]);
    expect(r).toEqual({ size: 32, lines: ['ABC'] });
    expect(g.font).toBe(font);
  });

  it('dài quá thì thu nhỏ cỡ chữ cho vừa, rồi trả font cũ', () => {
    const { g, calls } = fakeG();
    const text = 'X'.repeat(30); // 30 × 0,6 × 32 = 576 px > 400
    const r = fitText(g, text, 0, 0, { maxWidth: 400 });
    expect(calls).toHaveLength(1);
    expect(r.size).toBeLessThan(32);
    expect(text.length * 0.6 * r.size).toBeLessThanOrEqual(400);
    expect(calls[0].font).toContain(`${r.size}px`);
    expect(g.font).toContain('32px');
  });

  it('nhiều dòng: xuống dòng theo từ, căn giữa quanh y', () => {
    const { g, calls } = fakeG('700 10px sans-serif');
    const r = fitText(g, 'aaaa bbbb cccc', 100, 50, { maxWidth: 30, maxLines: 3, lineHeight: 1 });
    expect(r.lines).toEqual(['aaaa', 'bbbb', 'cccc']);
    expect(calls.map((c) => c.y)).toEqual([40, 50, 60]);
  });

  it('chữ một dòng chỉ hơi dài: thu nhỏ nhẹ, không xuống dòng', () => {
    const { g, calls } = fakeG('700 20px sans-serif');
    const r = fitText(g, 'aaaa bbbb', 0, 0, { maxWidth: 100, maxLines: 2 }); // 9 × 12 = 108 px
    expect(r.lines).toEqual(['aaaa bbbb']);
    expect(r.size).toBeLessThan(20);
    expect(calls).toHaveLength(1);
  });

  it('dòng mới của chữ multiline được giữ', () => {
    const { g } = fakeG('700 10px sans-serif');
    expect(fitText(g, 'a\nb', 0, 0, { maxWidth: 100, maxLines: 2 }).lines).toEqual(['a', 'b']);
  });

  it('thu nhỏ hết mức vẫn không vừa thì cắt bằng dấu …', () => {
    const { g, calls } = fakeG('700 20px sans-serif');
    const r = fitText(g, 'Y'.repeat(200), 0, 0, { maxWidth: 100 });
    expect(r.lines).toHaveLength(1);
    expect(r.lines[0].endsWith('…')).toBe(true);
    expect(r.lines[0].length * 0.6 * r.size).toBeLessThanOrEqual(100);
    expect(calls).toHaveLength(1);
  });

  it('stroke: dùng strokeText; chữ rỗng thì không vẽ', () => {
    const { g, calls } = fakeG();
    fitText(g, 'A', 1, 2, { maxWidth: 100, stroke: true });
    fitText(g, '', 1, 2, { maxWidth: 100 });
    expect(calls.map((c) => c.op)).toEqual(['stroke']);
  });
});
