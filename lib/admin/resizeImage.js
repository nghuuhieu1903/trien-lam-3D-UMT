// Thu nhỏ ảnh ngay trong trình duyệt trước khi tải lên.

export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const MAX_PANO_BYTES = 25 * 1024 * 1024;

// Thuần: kích thước mới sao cho cạnh dài không vượt maxEdge, không phóng to.
export function planResize(w, h, maxEdge) {
  const longest = Math.max(w, h);
  if (!(longest > maxEdge)) return { w, h };
  const k = maxEdge / longest;
  return { w: Math.max(1, Math.round(w * k)), h: Math.max(1, Math.round(h * k)) };
}

export class ImageError extends Error {}

async function decode(file) {
  try {
    if (typeof createImageBitmap === 'function') return await createImageBitmap(file);
  } catch {
    throw new ImageError(`File ${file.name} không phải ảnh hợp lệ`);
  }
  // Dự phòng cho trình duyệt thiếu createImageBitmap
  const url = URL.createObjectURL(file);
  try {
    return await new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new ImageError(`File ${file.name} không phải ảnh hợp lệ`));
      img.src = url;
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function sourceSize(src) {
  return { w: src.naturalWidth || src.width, h: src.naturalHeight || src.height };
}

// Trả về Blob WebP có cạnh dài <= maxEdge. Đọc ảnh nguồn một lần nếu truyền sẵn `source`.
export async function resizeToWebp(file, maxEdge, source) {
  const src = source ?? (await decode(file));
  const { w: sw, h: sh } = sourceSize(src);
  if (!sw || !sh) throw new ImageError(`File ${file.name} không phải ảnh hợp lệ`);
  const { w, h } = planResize(sw, sh, maxEdge);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(src, 0, 0, w, h);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', 0.85));
  if (!blob || blob.type !== 'image/webp') {
    throw new ImageError('Trình duyệt này không xuất được ảnh WebP, hãy dùng Chrome, Edge hoặc Firefox bản mới');
  }
  return blob;
}

async function preparePair(file, maxEdge, maxBytes, maxLabel) {
  if (file.size > maxBytes) throw new ImageError(`File ${file.name} lớn hơn ${maxLabel}`);
  const src = await decode(file);
  try {
    const large = await resizeToWebp(file, maxEdge, src);
    const small = await resizeToWebp(file, 512, src);
    const { w, h } = planResize(sourceSize(src).w, sourceSize(src).h, maxEdge);
    return { large, small, w, h };
  } finally {
    src.close?.();
  }
}

// Chuẩn bị cả hai bản: lớn (1600) và nhỏ (512). w, h là của bản lớn.
export function prepareImage(file) {
  return preparePair(file, 1600, MAX_FILE_BYTES, '10 MB');
}

// Chuẩn bị ảnh Panorama 360°: lớn (4096) và nhỏ (512). w, h là của bản lớn.
export function preparePanoImage(file) {
  return preparePair(file, 4096, MAX_PANO_BYTES, '25 MB');
}
