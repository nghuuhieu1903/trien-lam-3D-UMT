// Cắt ảnh 360° trải phẳng (equirectangular 2:1) từ Buffer sang 6 mặt cubemap JPEG + thumb.jpg bằng sharp.
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const FACES = [
  { name: 'pano_f.jpg', dir: (u, v) => [u, v, 1] },
  { name: 'pano_r.jpg', dir: (u, v) => [1, v, -u] },
  { name: 'pano_b.jpg', dir: (u, v) => [-u, v, -1] },
  { name: 'pano_l.jpg', dir: (u, v) => [-1, v, u] },
  { name: 'pano_u.jpg', dir: (u, v) => [u, 1, -v] },
  { name: 'pano_d.jpg', dir: (u, v) => [u, -1, v] },
];

function averageRowRgba(data, width, row) {
  let r = 0; let g = 0; let b = 0;
  const start = row * width * 4;
  for (let x = 0; x < width; x++) {
    const i = start + x * 4;
    r += data[i];
    g += data[i + 1];
    b += data[i + 2];
  }
  return [Math.round(r / width), Math.round(g / width), Math.round(b / width), 255];
}

function padToEquirect(data, origW, origH) {
  const ratio = origW / origH;
  if (ratio > 2) {
    const targetH = Math.max(origH, Math.round(origW / 2));
    const padTop = Math.floor((targetH - origH) / 2);
    const out = Buffer.alloc(origW * targetH * 4);
    const topColor = averageRowRgba(data, origW, 0);
    const botColor = averageRowRgba(data, origW, origH - 1);
    for (let y = 0; y < targetH; y++) {
      const dstStart = y * origW * 4;
      if (y < padTop) {
        for (let x = 0; x < origW; x++) {
          const i = dstStart + x * 4;
          out[i] = topColor[0]; out[i + 1] = topColor[1]; out[i + 2] = topColor[2]; out[i + 3] = 255;
        }
      } else if (y >= padTop + origH) {
        for (let x = 0; x < origW; x++) {
          const i = dstStart + x * 4;
          out[i] = botColor[0]; out[i + 1] = botColor[1]; out[i + 2] = botColor[2]; out[i + 3] = 255;
        }
      } else {
        const srcStart = (y - padTop) * origW * 4;
        data.copy(out, dstStart, srcStart, srcStart + origW * 4);
      }
    }
    return { data: out, width: origW, height: targetH };
  }
  const targetW = Math.max(origW, Math.round(origH * 2));
  const padLeft = Math.floor((targetW - origW) / 2);
  const out = Buffer.alloc(targetW * origH * 4);
  for (let y = 0; y < origH; y++) {
    const srcRow = y * origW * 4;
    const dstRow = y * targetW * 4;
    const leftPx = [data[srcRow], data[srcRow + 1], data[srcRow + 2], 255];
    const rightIdx = srcRow + (origW - 1) * 4;
    const rightPx = [data[rightIdx], data[rightIdx + 1], data[rightIdx + 2], 255];
    for (let x = 0; x < padLeft; x++) {
      const i = dstRow + x * 4;
      out[i] = leftPx[0]; out[i + 1] = leftPx[1]; out[i + 2] = leftPx[2]; out[i + 3] = 255;
    }
    data.copy(out, dstRow + padLeft * 4, srcRow, srcRow + origW * 4);
    for (let x = padLeft + origW; x < targetW; x++) {
      const i = dstRow + x * 4;
      out[i] = rightPx[0]; out[i + 1] = rightPx[1]; out[i + 2] = rightPx[2]; out[i + 3] = 255;
    }
  }
  return { data: out, width: targetW, height: origH };
}

function sampleBilinear(src, srcW, srcH, rawX, rawY, dst, dstIdx) {
  const x0 = ((Math.floor(rawX) % srcW) + srcW) % srcW;
  const x1 = (x0 + 1) % srcW;
  const fx = rawX - Math.floor(rawX);
  const cy = Math.max(0, Math.min(srcH - 1, rawY));
  const y0 = Math.floor(cy);
  const y1 = Math.min(srcH - 1, y0 + 1);
  const fy = cy - y0;

  const i00 = (y0 * srcW + x0) * 4;
  const i10 = (y0 * srcW + x1) * 4;
  const i01 = (y1 * srcW + x0) * 4;
  const i11 = (y1 * srcW + x1) * 4;

  const w00 = (1 - fx) * (1 - fy);
  const w10 = fx * (1 - fy);
  const w01 = (1 - fx) * fy;
  const w11 = fx * fy;

  dst[dstIdx] = Math.round(src[i00] * w00 + src[i10] * w10 + src[i01] * w01 + src[i11] * w11);
  dst[dstIdx + 1] = Math.round(src[i00 + 1] * w00 + src[i10 + 1] * w10 + src[i01 + 1] * w01 + src[i11 + 1] * w11);
  dst[dstIdx + 2] = Math.round(src[i00 + 2] * w00 + src[i10 + 2] * w10 + src[i01 + 2] * w01 + src[i11 + 2] * w11);
}

export async function sliceEquirectBufferToCubemap(
  inputBuffer,
  outDir,
  { faceSize = 1024, yawOffsetDeg = 0, pad = false, quality = 88 } = {},
) {
  const S = Math.max(64, Math.min(2048, Math.round(Number(faceSize) || 1024)));
  const q = Math.max(40, Math.min(98, Math.round(Number(quality) || 88)));
  const yawRad = ((Number(yawOffsetDeg) || 0) * Math.PI) / 180;

  const { data: rawData, info } = await sharp(inputBuffer)
    .rotate()
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const origW = info.width;
  const origH = info.height;
  if (!origW || !origH) throw new Error('Không đọc được kích thước ảnh 360°');

  let srcData = rawData;
  let srcW = origW;
  let srcH = origH;
  let padded = false;

  if (Math.abs(origW / origH - 2) > 0.1) {
    if (!pad) {
      throw new Error(
        `Ảnh 360° có kích thước ${origW}×${origH} (tỉ lệ ${(origW / origH).toFixed(2)}:1, chưa đạt chuẩn 2:1). Hãy bật tùy chọn tự bù cực trên/dưới (--pad).`,
      );
    }
    const res = padToEquirect(rawData, origW, origH);
    srcData = res.data;
    srcW = res.width;
    srcH = res.height;
    padded = true;
  }

  await mkdir(outDir, { recursive: true });
  const files = [];
  let frontRgb = null;

  for (const face of FACES) {
    const faceRgb = Buffer.alloc(S * S * 3);
    for (let y = 0; y < S; y++) {
      const v = 1 - (2 * (y + 0.5)) / S;
      for (let x = 0; x < S; x++) {
        const u = (2 * (x + 0.5)) / S - 1;
        const [dx, dy, dz] = face.dir(u, v);
        let lon = Math.atan2(dx, dz) + yawRad;
        lon = ((lon + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
        const lat = Math.atan2(dy, Math.hypot(dx, dz));
        const rawX = ((lon / Math.PI + 1) * 0.5) * srcW - 0.5;
        const rawY = (0.5 - lat / Math.PI) * srcH - 0.5;
        sampleBilinear(srcData, srcW, srcH, rawX, rawY, faceRgb, (y * S + x) * 3);
      }
    }
    const jpegBuf = await sharp(faceRgb, { raw: { width: S, height: S, channels: 3 } })
      .jpeg({ quality: q, mozjpeg: true })
      .toBuffer();
    await writeFile(path.join(outDir, face.name), jpegBuf);
    files.push(face.name);
    if (face.name === 'pano_f.jpg') frontRgb = faceRgb;
  }

  const thumbBuf = await sharp(frontRgb, { raw: { width: S, height: S, channels: 3 } })
    .resize(480, 270, { fit: 'cover', position: 'centre' })
    .jpeg({ quality: 84, mozjpeg: true })
    .toBuffer();
  await writeFile(path.join(outDir, 'thumb.jpg'), thumbBuf);
  files.push('thumb.jpg');

  return { width: srcW, height: srcH, origWidth: origW, origHeight: origH, padded, faceSize: S, files };
}
