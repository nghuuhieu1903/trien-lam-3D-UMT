// Tính toán tỉ lệ, cắt ghép (crop/fit) ảnh đúng tỉ lệ khung tranh 3D và xuất cặp WebP (1600 + 512).
import { tokenHex } from '../tokens.js';
import { ImageError } from './resizeImage.js';

export const CROP_BG_OPTIONS = [
  { id: 'surface', label: 'Nền sáng', token: 'surface', fallback: '#FFFFFF' },
  { id: 'muted', label: 'Nền xám nhẹ', token: 'surface-muted', fallback: '#F2F2F2' },
  { id: 'dark', label: 'Nền tối', token: 'overlay', fallback: '#091120' },
];

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

export function normalizeRotation(deg = 0) {
  const n = Math.round(Number(deg) || 0) % 360;
  return (n + 360) % 360;
}

/** Đánh giá độ khớp tỉ lệ giữa ảnh nguồn và khung tranh 3D. */
export function aspectRatioStatus(imgW, imgH, frameW, frameH) {
  const fw = Number(frameW) > 0 ? Number(frameW) : 1;
  const fh = Number(frameH) > 0 ? Number(frameH) : 1;
  const frameAspect = fw / fh;
  if (!(Number(imgW) > 0) || !(Number(imgH) > 0)) {
    return { imgAspect: null, frameAspect, ratioDiff: 1, mismatch: false, severity: 'ok', label: 'Chưa rõ kích thước ảnh' };
  }
  const imgAspect = Number(imgW) / Number(imgH);
  const ratioDiff = Math.max(imgAspect / frameAspect, frameAspect / imgAspect);
  if (ratioDiff <= 1.12) {
    return { imgAspect, frameAspect, ratioDiff, mismatch: false, severity: 'ok', label: 'Khớp tỉ lệ khung' };
  }
  if (ratioDiff <= 1.35) {
    return { imgAspect, frameAspect, ratioDiff, mismatch: true, severity: 'warn', label: 'Lệch nhẹ tỉ lệ — có thể cắt ghép cho đẹp hơn' };
  }
  return { imgAspect, frameAspect, ratioDiff, mismatch: true, severity: 'high', label: 'Lệch nhiều tỉ lệ — nên cắt ghép cho vừa khung' };
}

/** Kích thước ảnh xuất theo đúng tỉ lệ khung (cạnh dài = maxEdge). */
export function computeCropOutputSize(frameW, frameH, maxEdge = 1600) {
  const fw = Number(frameW) > 0 ? Number(frameW) : 1;
  const fh = Number(frameH) > 0 ? Number(frameH) : 1;
  const edge = Math.max(64, Math.round(Number(maxEdge) || 1600));
  if (fw >= fh) {
    return { w: edge, h: Math.max(1, Math.round((edge * fh) / fw)) };
  }
  return { w: Math.max(1, Math.round((edge * fw) / fh)), h: edge };
}

/**
 * Tính kích thước vẽ và độ dịch (pixel trên canvas đích) cho chế độ cover / contain,
 * hỗ trợ xoay 0/90/180/270, zoom và pan chuẩn hóa (-1..1).
 */
export function computeDrawTransform({
  srcW,
  srcH,
  dstW,
  dstH,
  mode = 'cover',
  zoom = 1,
  panX = 0,
  panY = 0,
  rotation = 0,
}) {
  const rot = normalizeRotation(rotation);
  const swapped = rot === 90 || rot === 270;
  const effW = swapped ? srcH : srcW;
  const effH = swapped ? srcW : srcH;

  const safeEffW = Math.max(1, Number(effW) || 1);
  const safeEffH = Math.max(1, Number(effH) || 1);
  const safeDstW = Math.max(1, Number(dstW) || 1);
  const safeDstH = Math.max(1, Number(dstH) || 1);

  const scaleX = safeDstW / safeEffW;
  const scaleY = safeDstH / safeEffH;
  const baseScale = mode === 'contain' ? Math.min(scaleX, scaleY) : Math.max(scaleX, scaleY);
  const minZoom = mode === 'contain' ? 0.5 : 1;
  const z = clamp(Number(zoom) || 1, minZoom, 3);
  const scale = baseScale * z;

  const drawW = (Number(srcW) || 1) * scale;
  const drawH = (Number(srcH) || 1) * scale;
  const boundW = swapped ? drawH : drawW;
  const boundH = swapped ? drawW : drawH;

  // Giới hạn kéo: ở chế độ cover không kéo hở viền; ở chế độ contain cho kéo trong phạm vi khung.
  const maxShiftX = mode === 'cover' ? Math.max(0, (boundW - safeDstW) / 2) : Math.abs(boundW - safeDstW) / 2 + safeDstW * 0.25;
  const maxShiftY = mode === 'cover' ? Math.max(0, (boundH - safeDstH) / 2) : Math.abs(boundH - safeDstH) / 2 + safeDstH * 0.25;

  const offsetX = clamp(Number(panX) || 0, -1, 1) * maxShiftX;
  const offsetY = clamp(Number(panY) || 0, -1, 1) * maxShiftY;

  return {
    drawW,
    drawH,
    boundW,
    boundH,
    maxShiftX,
    maxShiftY,
    offsetX,
    offsetY,
    rotDeg: rot,
    rotRad: (rot * Math.PI) / 180,
    scale,
    zoom: z,
  };
}

export function resolveCropBgHex(bgId = 'surface') {
  const opt = CROP_BG_OPTIONS.find((o) => o.id === bgId) || CROP_BG_OPTIONS[0];
  return tokenHex(opt.token, opt.fallback);
}

/** Vẽ ảnh đã cắt ghép lên canvas 2D theo đúng tham số transform. */
export function renderCroppedToCanvas(canvas, imgSource, opts = {}) {
  const ctx = canvas.getContext('2d');
  const dstW = canvas.width;
  const dstH = canvas.height;
  const srcW = imgSource.naturalWidth || imgSource.width || 1;
  const srcH = imgSource.naturalHeight || imgSource.height || 1;

  ctx.save();
  ctx.fillStyle = resolveCropBgHex(opts.bgId);
  ctx.fillRect(0, 0, dstW, dstH);

  const tr = computeDrawTransform({
    srcW,
    srcH,
    dstW,
    dstH,
    mode: opts.mode || 'cover',
    zoom: opts.zoom ?? 1,
    panX: opts.panX ?? 0,
    panY: opts.panY ?? 0,
    rotation: opts.rotation ?? 0,
  });

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(dstW / 2 + tr.offsetX, dstH / 2 + tr.offsetY);
  if (tr.rotRad) ctx.rotate(tr.rotRad);
  ctx.drawImage(imgSource, -tr.drawW / 2, -tr.drawH / 2, tr.drawW, tr.drawH);
  ctx.restore();
  return tr;
}

export function loadHtmlImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new ImageError('Không tải được ảnh gốc để cắt ghép'));
    img.src = url;
  });
}

async function canvasToWebpBlob(canvas, quality = 0.88) {
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/webp', quality));
  if (!blob || blob.type !== 'image/webp') {
    throw new ImageError('Trình duyệt này không xuất được ảnh WebP, hãy dùng Chrome, Edge hoặc Firefox bản mới');
  }
  return blob;
}

/** Xuất cặp ảnh đã cắt ghép (large <= 1600px, small <= 512px) đúng tỉ lệ khung để tải lên /api/upload. */
export async function exportCroppedPair(imgSource, { frameW, frameH, mode = 'cover', zoom = 1, panX = 0, panY = 0, rotation = 0, bgId = 'surface' }) {
  const largeSize = computeCropOutputSize(frameW, frameH, 1600);
  const smallSize = computeCropOutputSize(frameW, frameH, 512);

  const largeCanvas = document.createElement('canvas');
  largeCanvas.width = largeSize.w;
  largeCanvas.height = largeSize.h;
  renderCroppedToCanvas(largeCanvas, imgSource, { mode, zoom, panX, panY, rotation, bgId });

  const smallCanvas = document.createElement('canvas');
  smallCanvas.width = smallSize.w;
  smallCanvas.height = smallSize.h;
  renderCroppedToCanvas(smallCanvas, imgSource, { mode, zoom, panX, panY, rotation, bgId });

  const [large, small] = await Promise.all([
    canvasToWebpBlob(largeCanvas, 0.88),
    canvasToWebpBlob(smallCanvas, 0.85),
  ]);

  return { large, small, w: largeSize.w, h: largeSize.h };
}
