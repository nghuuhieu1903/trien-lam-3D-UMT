#!/usr/bin/env node
// Cắt ảnh panorama 360° equirectangular (tỷ lệ 2:1) thành 6 mặt cubemap vuông (pano_f/r/b/l/u/d.jpg) + thumb.jpg (480x270)
// dùng phép chiếu phẳng gnomonic (FOV 90°) và nội suy song tuyến tính (bilinear interpolation) khớp với VirtualTour.jsx.
//
// Cách dùng CLI:
//   node .agents/skills/floorplan-flow-360-builder/scripts/slice-equirect-360.mjs --help
//   node .agents/skills/floorplan-flow-360-builder/scripts/slice-equirect-360.mjs input.jpg --out public/panos/node-1 --size 1024 --yaw-offset 0 --quality 88
//   node .agents/skills/floorplan-flow-360-builder/scripts/slice-equirect-360.mjs wide-pano.jpg --out public/panos/node-1 --pad

import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const HELP = `Cách dùng:
  node slice-equirect-360.mjs <input> --out <dir> [--size 1024] [--yaw-offset 0] [--pad] [--quality 88]

Tham số:
  <input>            Đường dẫn ảnh panorama equirectangular (JPG/PNG/WebP, chuẩn tỷ lệ 2:1)
  --out <dir>        Thư mục xuất 7 file: pano_{f,r,b,l,u,d}.jpg + thumb.jpg (480x270)
  --size <px>        Kích thước cạnh mỗi mặt vuông cubemap (mặc định: 1024)
  --yaw-offset <độ>  Góc xoay ngang tâm mặt trước pano_f tính bằng độ (mặc định: 0)
  --pad              Tự động bù dải màu trời/đất (hoặc hai biên) khi ảnh đầu vào lệch tỷ lệ 2:1
  --quality <1-100>  Chất lượng nén JPEG đầu ra (mặc định: 88)
  --help, -h         Hiển thị hướng dẫn này
`;

const FACE_DEFS = [
  ['pano_f.jpg', (u, v) => [u, v, 1]],
  ['pano_r.jpg', (u, v) => [1, v, -u]],
  ['pano_b.jpg', (u, v) => [-u, v, -1]],
  ['pano_l.jpg', (u, v) => [-1, v, u]],
  ['pano_u.jpg', (u, v) => [u, 1, -v]],
  ['pano_d.jpg', (u, v) => [u, -1, v]],
];

let cachedSharp = null;

async function loadSharp() {
  if (cachedSharp) return cachedSharp;
  try {
    const cwdRequire = createRequire(path.join(process.cwd(), 'package.json'));
    const resolvedPath = cwdRequire.resolve('sharp');
    const mod = await import(pathToFileURL(resolvedPath).href);
    cachedSharp = mod.default ?? mod;
    return cachedSharp;
  } catch {
    // Thử nạp trực tiếp theo chuỗi định danh module nếu chạy trong cùng cây node_modules
  }
  try {
    const mod = await import('sharp');
    cachedSharp = mod.default ?? mod;
    return cachedSharp;
  } catch {
    throw new Error(
      'Không tìm thấy thư viện "sharp" trong node_modules. Hãy chạy lệnh từ thư mục gốc dự án Next.js hoặc cài đặt sharp.',
    );
  }
}

function averageRowRgba(buf, width, rowIdx) {
  let r = 0;
  let g = 0;
  let b = 0;
  let a = 0;
  const rowStart = rowIdx * width * 4;
  for (let x = 0; x < width; x++) {
    const i = rowStart + x * 4;
    r += buf[i];
    g += buf[i + 1];
    b += buf[i + 2];
    a += buf[i + 3];
  }
  return [
    Math.round(r / width),
    Math.round(g / width),
    Math.round(b / width),
    Math.round(a / width),
  ];
}

function averageColRgba(buf, width, height, colIdx) {
  let r = 0;
  let g = 0;
  let b = 0;
  let a = 0;
  for (let y = 0; y < height; y++) {
    const i = (y * width + colIdx) * 4;
    r += buf[i];
    g += buf[i + 1];
    b += buf[i + 2];
    a += buf[i + 3];
  }
  return [
    Math.round(r / height),
    Math.round(g / height),
    Math.round(b / height),
    Math.round(a / height),
  ];
}

function padEquirectBuffer(rawData, origW, origH) {
  const ratio = origW / origH;
  if (ratio > 2) {
    const targetH = Math.max(1, Math.round(origW / 2));
    const topPad = Math.floor((targetH - origH) / 2);
    const topColor = averageRowRgba(rawData, origW, 0);
    const bottomColor = averageRowRgba(rawData, origW, origH - 1);
    const out = Buffer.allocUnsafe(origW * targetH * 4);
    const rowBytes = origW * 4;

    for (let y = 0; y < topPad; y++) {
      const rowOffset = y * rowBytes;
      for (let x = 0; x < origW; x++) {
        const idx = rowOffset + x * 4;
        out[idx] = topColor[0];
        out[idx + 1] = topColor[1];
        out[idx + 2] = topColor[2];
        out[idx + 3] = topColor[3];
      }
    }

    rawData.copy(out, topPad * rowBytes, 0, origH * rowBytes);

    for (let y = topPad + origH; y < targetH; y++) {
      const rowOffset = y * rowBytes;
      for (let x = 0; x < origW; x++) {
        const idx = rowOffset + x * 4;
        out[idx] = bottomColor[0];
        out[idx + 1] = bottomColor[1];
        out[idx + 2] = bottomColor[2];
        out[idx + 3] = bottomColor[3];
      }
    }

    return { srcBuf: out, srcW: origW, srcH: targetH };
  }

  const targetW = origH * 2;
  const leftPad = Math.floor((targetW - origW) / 2);
  const leftColor = averageColRgba(rawData, origW, origH, 0);
  const rightColor = averageColRgba(rawData, origW, origH, origW - 1);
  const out = Buffer.allocUnsafe(targetW * origH * 4);

  for (let y = 0; y < origH; y++) {
    const dstRow = y * targetW * 4;
    const srcRow = y * origW * 4;
    for (let x = 0; x < leftPad; x++) {
      const idx = dstRow + x * 4;
      out[idx] = leftColor[0];
      out[idx + 1] = leftColor[1];
      out[idx + 2] = leftColor[2];
      out[idx + 3] = leftColor[3];
    }
    rawData.copy(out, dstRow + leftPad * 4, srcRow, srcRow + origW * 4);
    for (let x = leftPad + origW; x < targetW; x++) {
      const idx = dstRow + x * 4;
      out[idx] = rightColor[0];
      out[idx + 1] = rightColor[1];
      out[idx + 2] = rightColor[2];
      out[idx + 3] = rightColor[3];
    }
  }

  return { srcBuf: out, srcW: targetW, srcH: origH };
}

function renderCubemapFace(srcBuf, srcW, srcH, faceSize, yawOffsetRad, dirFn) {
  const S = faceSize;
  const out = Buffer.allocUnsafe(S * S * 3);
  const TWO_PI = Math.PI * 2;

  for (let y = 0; y < S; y++) {
    const v = 1 - (2 * (y + 0.5)) / S;
    for (let x = 0; x < S; x++) {
      const u = (2 * (x + 0.5)) / S - 1;
      const [dx, dy, dz] = dirFn(u, v);

      let lon = Math.atan2(dx, dz) + yawOffsetRad;
      lon = ((((lon + Math.PI) % TWO_PI) + TWO_PI) % TWO_PI) - Math.PI;
      const lat = Math.atan2(dy, Math.hypot(dx, dz));

      const rawSrcX = ((lon / Math.PI + 1) * 0.5) * srcW - 0.5;
      const xFloor = Math.floor(rawSrcX);
      const tx = rawSrcX - xFloor;
      const x0 = ((xFloor % srcW) + srcW) % srcW;
      const x1 = (x0 + 1) % srcW;

      const rawSrcY = (0.5 - lat / Math.PI) * srcH - 0.5;
      const clampedY = Math.max(0, Math.min(srcH - 1, rawSrcY));
      const y0 = Math.floor(clampedY);
      const y1 = Math.min(srcH - 1, y0 + 1);
      const ty = clampedY - y0;

      const w00 = (1 - tx) * (1 - ty);
      const w10 = tx * (1 - ty);
      const w01 = (1 - tx) * ty;
      const w11 = tx * ty;

      const i00 = (y0 * srcW + x0) * 4;
      const i10 = (y0 * srcW + x1) * 4;
      const i01 = (y1 * srcW + x0) * 4;
      const i11 = (y1 * srcW + x1) * 4;

      const dst = (y * S + x) * 3;
      out[dst] = Math.round(
        srcBuf[i00] * w00 + srcBuf[i10] * w10 + srcBuf[i01] * w01 + srcBuf[i11] * w11,
      );
      out[dst + 1] = Math.round(
        srcBuf[i00 + 1] * w00 + srcBuf[i10 + 1] * w10 + srcBuf[i01 + 1] * w01 + srcBuf[i11 + 1] * w11,
      );
      out[dst + 2] = Math.round(
        srcBuf[i00 + 2] * w00 + srcBuf[i10 + 2] * w10 + srcBuf[i01 + 2] * w01 + srcBuf[i11 + 2] * w11,
      );
    }
  }

  return out;
}

export async function sliceEquirectToCubemap({
  inputPath,
  outDir,
  faceSize = 1024,
  yawOffsetDeg = 0,
  pad = false,
  quality = 88,
} = {}) {
  if (!inputPath || typeof inputPath !== 'string') {
    throw new Error('Thiếu đường dẫn ảnh đầu vào (inputPath).');
  }
  if (!outDir || typeof outDir !== 'string') {
    throw new Error('Thiếu thư mục đích (outDir / --out).');
  }
  const resolvedInput = path.resolve(inputPath);
  if (!existsSync(resolvedInput)) {
    throw new Error(`Không tìm thấy file ảnh đầu vào: ${resolvedInput}`);
  }

  const S = Number(faceSize);
  if (!Number.isInteger(S) || S < 16 || S > 8192) {
    throw new Error(`Kích thước mặt cubemap (--size) không hợp lệ: ${faceSize} (yêu cầu số nguyên 16..8192).`);
  }
  const q = Number(quality);
  if (!Number.isInteger(q) || q < 1 || q > 100) {
    throw new Error(`Chất lượng JPEG (--quality) không hợp lệ: ${quality} (yêu cầu số nguyên 1..100).`);
  }
  const yawDeg = Number(yawOffsetDeg);
  if (!Number.isFinite(yawDeg)) {
    throw new Error(`Góc xoay ngang (--yaw-offset) không hợp lệ: ${yawOffsetDeg}.`);
  }

  const sharp = await loadSharp();
  const { data: rawData, info } = await sharp(resolvedInput)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const origW = info.width;
  const origH = info.height;
  if (!(origW > 0 && origH > 0)) {
    throw new Error(`Không đọc được kích thước hợp lệ từ ảnh: ${resolvedInput}`);
  }

  let srcBuf = rawData;
  let srcW = origW;
  let srcH = origH;
  let padded = false;

  if (Math.abs(origW / origH - 2) > 0.1) {
    if (!pad) {
      throw new Error(
        `Ảnh ${origW}x${origH} (tỷ lệ ${(origW / origH).toFixed(2)}:1) không đạt chuẩn panorama equirectangular 2:1. Hãy dùng ảnh chuẩn 2:1 hoặc thêm cờ --pad để tự động bù viền.`,
      );
    }
    const paddedRes = padEquirectBuffer(rawData, origW, origH);
    srcBuf = paddedRes.srcBuf;
    srcW = paddedRes.srcW;
    srcH = paddedRes.srcH;
    padded = true;
  }

  const resolvedOutDir = path.resolve(outDir);
  await mkdir(resolvedOutDir, { recursive: true });

  const yawOffsetRad = (yawDeg * Math.PI) / 180;
  const files = [];
  let frontFaceBuf = null;

  for (const [fileName, dirFn] of FACE_DEFS) {
    const faceBuf = renderCubemapFace(srcBuf, srcW, srcH, S, yawOffsetRad, dirFn);
    if (fileName === 'pano_f.jpg') {
      frontFaceBuf = faceBuf;
    }
    const targetPath = path.join(resolvedOutDir, fileName);
    await sharp(faceBuf, { raw: { width: S, height: S, channels: 3 } })
      .jpeg({ quality: q, mozjpeg: true })
      .toFile(targetPath);
    files.push(targetPath);
  }

  const thumbPath = path.join(resolvedOutDir, 'thumb.jpg');
  await sharp(frontFaceBuf, { raw: { width: S, height: S, channels: 3 } })
    .resize(480, 270, { fit: 'cover', position: 'centre' })
    .jpeg({ quality: q, mozjpeg: true })
    .toFile(thumbPath);
  files.push(thumbPath);

  return {
    width: origW,
    height: origH,
    padded,
    faceSize: S,
    files,
  };
}

function parseCliArgs(argv) {
  const opts = {
    inputPath: null,
    outDir: null,
    faceSize: 1024,
    yawOffsetDeg: 0,
    pad: false,
    quality: 88,
    help: false,
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--help' || arg === '-h') {
      opts.help = true;
      return opts;
    }
    if (arg === '--pad') {
      opts.pad = true;
    } else if (arg === '--out' || arg === '-o') {
      opts.outDir = argv[++i] ?? null;
    } else if (arg === '--size') {
      opts.faceSize = Number(argv[++i]);
    } else if (arg === '--yaw-offset') {
      opts.yawOffsetDeg = Number(argv[++i]);
    } else if (arg === '--quality') {
      opts.quality = Number(argv[++i]);
    } else if (arg.startsWith('-')) {
      throw new Error(`Tham số không hợp lệ: ${arg}. Chạy với --help để xem hướng dẫn.`);
    } else if (!opts.inputPath) {
      opts.inputPath = arg;
    } else {
      throw new Error(`Dư tham số đầu vào: ${arg}. Chỉ truyền một đường dẫn ảnh equirectangular.`);
    }
  }
  return opts;
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isCli) {
  try {
    const opts = parseCliArgs(process.argv.slice(2));
    if (opts.help || (!opts.inputPath && process.argv.length <= 2)) {
      process.stdout.write(HELP);
      process.exit(0);
    }
    const result = await sliceEquirectToCubemap(opts);
    process.stdout.write(`${JSON.stringify(result, null, 2)}\n`);
    process.exit(0);
  } catch (err) {
    process.stderr.write(`Lỗi: ${err?.message || String(err)}\n`);
    process.exit(1);
  }
}
