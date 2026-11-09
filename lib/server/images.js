// Ảnh tải lên: nhận dạng theo byte đầu, đặt tên ngẫu nhiên, lưu cặp 1600 + 512.
import { randomBytes } from 'node:crypto';
import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';

export const IMAGE_ID_RE = /^[a-f0-9]{12}$/;
export const IMAGE_FILE_RE = /^[a-f0-9]{12}-(1600|512)\.webp$/;
export const IMAGE_CONTENT_TYPES = { webp: 'image/webp', jpeg: 'image/jpeg', png: 'image/png' };

const PNG_MAGIC = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];

export function sniffImageType(buf) {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'jpeg';
  if (buf.length >= 8 && PNG_MAGIC.every((b, i) => buf[i] === b)) return 'png';
  if (buf.length >= 12 && buf.toString('latin1', 0, 4) === 'RIFF' && buf.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

export const newImageId = () => randomBytes(6).toString('hex');

function pairPaths(dir, id) {
  if (!IMAGE_ID_RE.test(id)) throw new Error('imageId không hợp lệ');
  return [path.join(dir, `${id}-1600.webp`), path.join(dir, `${id}-512.webp`)];
}

export async function saveImagePair(dir, id, largeBuf, smallBuf) {
  const [largePath, smallPath] = pairPaths(dir, id);
  await mkdir(dir, { recursive: true });
  const written = [];
  try {
    for (const [target, buf] of [[largePath, largeBuf], [smallPath, smallBuf]]) {
      const tmp = `${target}.tmp`;
      written.push(tmp, target);
      await writeFile(tmp, buf);
      await rename(tmp, target);
    }
  } catch (e) {
    await Promise.all(written.map((f) => rm(f, { force: true }).catch(() => {})));
    throw e;
  }
}

export async function removeImagePair(dir, id) {
  const paths = pairPaths(dir, id);
  await Promise.all(paths.map((p) => rm(p, { force: true })));
}
