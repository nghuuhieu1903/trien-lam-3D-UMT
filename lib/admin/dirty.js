// Biểu mẫu sửa ảnh có khác bản đã lưu không.
export const IMAGE_FIELDS = ['title', 'tag', 'caption', 'description', 'credit', 'achievement', 'author', 'year', 'link'];

export function toImageForm(img) {
  return Object.fromEntries(IMAGE_FIELDS.map((k) => [k, typeof img?.[k] === 'string' ? img[k] : (img?.[k] ?? '')]));
}

export function hasImageContent(img) {
  return Boolean((img?.description || '').trim() || (img?.caption || '').trim() || (img?.achievement || '').trim());
}

export function isDirty(form, saved) {
  return IMAGE_FIELDS.some((k) => (form?.[k] ?? '') !== (saved?.[k] ?? ''));
}
