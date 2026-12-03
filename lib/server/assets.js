// Tài nguyên nhị phân tải lên (.glb, .mp3, .ogg, .wav): nhận dạng theo magic bytes, đặt tên ngẫu nhiên, lưu nguyên tử trong uploads/assets/.
import { randomBytes } from 'node:crypto';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const ASSET_ID_RE = /^[a-f0-9]{12}$/;
export const ASSET_FILE_RE = /^[a-f0-9]{12}\.(glb|mp3|ogg|wav)$/;
export const ASSET_CONTENT_TYPES = Object.freeze({
  glb: 'model/gltf-binary',
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
});

export function sniffAssetType(buf) {
  if (!buf || buf.length < 4) return null;
  if (buf.length >= 12 && buf[0] === 0x67 && buf[1] === 0x6c && buf[2] === 0x54 && buf[3] === 0x46 && buf.readUInt32LE(4) === 2) {
    return 'glb';
  }
  if (buf.toString('latin1', 0, 4) === 'OggS') return 'ogg';
  if (buf.length >= 12 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WAVE') {
    return 'wav';
  }
  if (buf.toString('latin1', 0, 3) === 'ID3' || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)) {
    return 'mp3';
  }
  return null;
}

export const newAssetId = () => randomBytes(6).toString('hex');

export function assetPath(uploadsDir, id, ext) {
  if (!ASSET_ID_RE.test(id)) throw new Error('assetId không hợp lệ');
  if (!Object.prototype.hasOwnProperty.call(ASSET_CONTENT_TYPES, ext)) throw new Error('Định dạng tài nguyên không hợp lệ');
  return path.join(uploadsDir, 'assets', `${id}.${ext}`);
}

export async function saveAsset(uploadsDir, id, ext, buf) {
  const target = assetPath(uploadsDir, id, ext);
  await mkdir(path.dirname(target), { recursive: true });
  const tmp = `${target}.${process.pid}.tmp`;
  try {
    await writeFile(tmp, buf);
    await rename(tmp, target);
    return target;
  } catch (e) {
    await rm(tmp, { force: true }).catch(() => {});
    throw e;
  }
}

export async function removeAsset(uploadsDir, id, ext) {
  const target = assetPath(uploadsDir, id, ext);
  await rm(target, { force: true });
}

/** Parse a single HTTP `Range: bytes=...` header against `totalSize`. Returns null if absent/ignored, `{ valid: false }` if unsatisfiable, or `{ valid: true, start, end }`. */
export function parseByteRange(rangeHeader, totalSize) {
  if (typeof rangeHeader !== 'string' || !rangeHeader.trim()) return null;
  const trimmed = rangeHeader.trim();
  if (!/^bytes=/i.test(trimmed)) return null;
  const spec = trimmed.slice(6).trim();
  if (!spec || spec.includes(',')) return null;
  if (!Number.isFinite(totalSize) || totalSize <= 0) return { valid: false };

  const match = /^(\d*)-(\d*)$/.exec(spec);
  if (!match) return { valid: false };
  const [, startStr, endStr] = match;
  if (!startStr && !endStr) return { valid: false };

  let start;
  let end;
  if (!startStr) {
    const suffixLen = Number(endStr);
    if (!Number.isInteger(suffixLen) || suffixLen <= 0) return { valid: false };
    start = Math.max(0, totalSize - suffixLen);
    end = totalSize - 1;
  } else {
    start = Number(startStr);
    end = endStr ? Number(endStr) : totalSize - 1;
    if (!Number.isInteger(start) || !Number.isInteger(end) || start < 0 || start >= totalSize || end < start) {
      return { valid: false };
    }
    end = Math.min(end, totalSize - 1);
  }
  return { valid: true, start, end };
}
