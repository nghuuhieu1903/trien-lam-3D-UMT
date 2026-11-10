// Biểu mẫu sửa ảnh có khác bản đã lưu không.
const FIELDS = ['title', 'caption', 'credit', 'achievement'];

export function isDirty(form, saved) {
  return FIELDS.some((k) => (form?.[k] ?? '') !== (saved?.[k] ?? ''));
}
