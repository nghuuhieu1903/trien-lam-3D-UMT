import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { serveStudioFile } from '../../lib/server/studioFiles.js';

let dir;
beforeEach(async () => {
  dir = await mkdtemp(path.join(os.tmpdir(), 'studio-files-'));
  await mkdir(path.join(dir, 'rooms', '_lib'), { recursive: true });
  await mkdir(path.join(dir, 'panos', 'phong-moi'), { recursive: true });
  await writeFile(path.join(dir, 'rooms', 'phong-moi.js'), 'export const meta = {};');
  await writeFile(path.join(dir, 'rooms', '_lib', 'kit.js'), 'x');
  await writeFile(path.join(dir, 'panos', 'phong-moi', 'pano_f.jpg'), 'jpg-f');
  await writeFile(path.join(dir, 'panos', 'phong-moi', 'ghi-chu.txt'), 'x');
  await writeFile(path.join(dir, 'panos', 'plan-1.jpg'), 'jpg-plan');
  await writeFile(path.join(dir, 'bi-mat.js'), 'x');
});
afterEach(() => rm(dir, { recursive: true, force: true }));

describe('lib/server/studioFiles.js', () => {
  it('trả phòng, ảnh 360° và sơ đồ vừa ghi vào public với đúng kiểu nội dung', async () => {
    const room = await serveStudioFile(['rooms', 'phong-moi.js'], dir);
    expect(room.status).toBe(200);
    expect(room.headers.get('content-type')).toBe('text/javascript; charset=utf-8');
    expect(room.headers.get('cache-control')).toBe('public, max-age=0');
    expect(await room.text()).toBe('export const meta = {};');

    const pano = await serveStudioFile(['panos', 'phong-moi', 'pano_f.jpg'], dir);
    expect(pano.status).toBe(200);
    expect(pano.headers.get('content-type')).toBe('image/jpeg');
    expect(await pano.text()).toBe('jpg-f');
    expect(await (await serveStudioFile(['panos', 'plan-1.jpg'], dir)).text()).toBe('jpg-plan');
  });

  it('trả 404 không lưu cache khi chưa có tệp, để tải lại là thấy tệp vừa dựng', async () => {
    for (const parts of [['rooms', 'chua-co.js'], ['panos', 'chua-co', 'thumb.jpg'], ['panos', 'plan-9.jpg']]) {
      const res = await serveStudioFile(parts, dir);
      expect(res.status).toBe(404);
      expect(res.headers.get('cache-control')).toBe('no-store');
    }
  });

  it('chỉ phục vụ đúng các tên do Dựng 3D từ ảnh tạo ra', async () => {
    for (const parts of [
      ['rooms', '../bi-mat.js'],
      ['rooms', '..\\bi-mat.js'],
      ['rooms', '..', 'bi-mat.js'],
      ['rooms', '_lib', 'kit.js'],
      ['panos', '..', 'pano_f.jpg'],
      ['panos', 'phong-moi', 'ghi-chu.txt'],
      ['panos', 'phong-moi', '../plan-1.jpg'],
      ['panos', 'plan-../phong-moi/pano_f.jpg'],
      ['panos'],
    ]) {
      expect((await serveStudioFile(parts, dir)).status, parts.join('/')).toBe(404);
    }
  });
});
