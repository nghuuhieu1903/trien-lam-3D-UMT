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

// Có nên hỏi xác nhận khi đóng/tải lại tab không.
export function shouldBlockUnload(dirty) {
  return dirty === true;
}

// Màn "Dựng 3D từ ảnh" có dữ liệu nhập dở không.
export function studioDirty({ roomName, planFile, panoFile, refFiles } = {}) {
  return Boolean(roomName || planFile || panoFile || (refFiles && refFiles.length));
}
