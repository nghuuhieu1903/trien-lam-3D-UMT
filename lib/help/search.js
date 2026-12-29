// Tìm trong trang trợ giúp, không phân biệt hoa thường và dấu tiếng Việt.
// Bỏ dấu để gõ "phong" vẫn ra "Sửa phòng".
export const plain = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase();

/** Tách "[[Lưu]] rồi chờ" thành các đoạn; đoạn trong [[ ]] là tên nút, tên mục trên giao diện. */
export const splitUi = (text) =>
  text.split(/(\[\[.*?\]\])/).filter(Boolean).map((t) => (t.startsWith('[[') ? { ui: true, text: t.slice(2, -2) } : { ui: false, text: t }));

const strip = (t) => plain(t.replace(/\[\[|\]\]/g, ''));

/**
 * Trả về các chủ đề có nội dung khớp mọi từ trong `query`, mỗi chủ đề chỉ giữ câu hỏi, bước và phím khớp.
 * Tên chủ đề được tính cùng từng mục, nên "sửa phòng cửa" ra bước về cửa trong Sửa phòng.
 */
export function searchHelp(topics, query) {
  const words = plain(query).split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const out = [];
  for (const t of topics) {
    const label = plain(t.label);
    const hit = (s) => {
      const text = strip(s);
      return words.every((w) => text.includes(w) || label.includes(w));
    };
    const faqs = t.faqs.filter((f) => hit(`${f.q} ${f.a}`));
    const steps = (t.steps ?? []).filter((s) => hit(s.text));
    const keys = (t.keys ?? []).filter((k) => hit(k.join(' ')));
    if (faqs.length || steps.length || keys.length) out.push({ ...t, faqs, steps, keys });
  }
  return out;
}
