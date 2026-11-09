import { describe, it, expect, afterEach } from 'vitest';
import { mkdtemp, rm, readdir, readFile, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { sniffImageType, newImageId, saveImagePair, removeImagePair, IMAGE_ID_RE, IMAGE_FILE_RE, IMAGE_CONTENT_TYPES } from '../../lib/server/images.js';

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 16, 0x4a, 0x46]);
const PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 13]);
const WEBP = Buffer.concat([Buffer.from('RIFF'), Buffer.from([1, 2, 3, 4]), Buffer.from('WEBPVP8 ')]);

describe('sniffImageType', () => {
  it('nhận đúng JPEG, PNG, WebP', () => {
    expect(sniffImageType(JPEG)).toBe('jpeg');
    expect(sniffImageType(PNG)).toBe('png');
    expect(sniffImageType(WEBP)).toBe('webp');
  });
  it('file văn bản đổi đuôi .jpg thì null', () => {
    expect(sniffImageType(Buffer.from('<?php echo 1; ?> đây là văn bản'))).toBeNull();
  });
  it('dữ liệu ngắn, rỗng hoặc RIFF không phải WebP thì null', () => {
    expect(sniffImageType(Buffer.alloc(0))).toBeNull();
    expect(sniffImageType(Buffer.from([0xff, 0xd8]))).toBeNull();
    expect(sniffImageType(Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WAVEfmt ')]))).toBeNull();
    expect(sniffImageType(Buffer.from('RIFF'))).toBeNull();
  });
  it('có content-type cho mọi loại', () => {
    expect(IMAGE_CONTENT_TYPES).toEqual({ webp: 'image/webp', jpeg: 'image/jpeg', png: 'image/png' });
  });
});

describe('newImageId', () => {
  it('12 ký tự hex, không trùng', () => {
    const ids = new Set(Array.from({ length: 100 }, newImageId));
    expect(ids.size).toBe(100);
    for (const id of ids) expect(id).toMatch(/^[a-f0-9]{12}$/);
  });
});

describe('tên file ảnh', () => {
  it('chỉ nhận đúng dạng', () => {
    expect(IMAGE_FILE_RE.test('abcdef012345-1600.webp')).toBe(true);
    expect(IMAGE_FILE_RE.test('abcdef012345-512.webp')).toBe(true);
    for (const bad of ['abcdef012345-800.webp', '../abcdef012345-512.webp', 'ABCDEF012345-512.webp', 'abcdef012345-512.webp\n', 'abcdef012345-512.php']) {
      expect(IMAGE_FILE_RE.test(bad)).toBe(false);
    }
    expect(IMAGE_ID_RE.test('abcdef012345')).toBe(true);
    expect(IMAGE_ID_RE.test('..')).toBe(false);
  });
});

describe('saveImagePair / removeImagePair', () => {
  let dir;
  afterEach(async () => { if (dir) await rm(dir, { recursive: true, force: true }); });
  const tmp = async () => { dir = await mkdtemp(path.join(os.tmpdir(), 'umt-img-')); return dir; };

  it('lưu đúng tên, đúng nội dung, tự tạo thư mục', async () => {
    const d = path.join(await tmp(), 'uploads');
    await saveImagePair(d, 'abcdef012345', PNG, JPEG);
    expect((await readdir(d)).sort()).toEqual(['abcdef012345-1600.webp', 'abcdef012345-512.webp']);
    expect(await readFile(path.join(d, 'abcdef012345-1600.webp'))).toEqual(PNG);
    expect(await readFile(path.join(d, 'abcdef012345-512.webp'))).toEqual(JPEG);
  });

  it('từ chối id có đường dẫn', async () => {
    const d = await tmp();
    await expect(saveImagePair(d, '../evil', PNG, JPEG)).rejects.toThrow();
    await expect(removeImagePair(d, '../evil')).rejects.toThrow();
    expect(await readdir(d)).toEqual([]);
  });

  it('xoá cả hai file, thiếu file không lỗi', async () => {
    const d = await tmp();
    await writeFile(path.join(d, 'abcdef012345-1600.webp'), PNG);
    await removeImagePair(d, 'abcdef012345');
    expect(await readdir(d)).toEqual([]);
  });
});
