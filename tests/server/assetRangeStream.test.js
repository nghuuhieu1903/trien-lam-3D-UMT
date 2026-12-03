import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { parseByteRange, saveAsset } from '../../lib/server/assets.js';
import { getStore } from '../../lib/server/http.js';
import { GET } from '../../app/uploads/assets/[name]/route.node.js';

let prevStorageDir;
let tmpDir;

beforeEach(async () => {
  prevStorageDir = process.env.STORAGE_DIR;
  tmpDir = await mkdtemp(path.join(os.tmpdir(), 'umt-asset-range-'));
  process.env.STORAGE_DIR = tmpDir;
});

afterEach(async () => {
  if (prevStorageDir === undefined) delete process.env.STORAGE_DIR;
  else process.env.STORAGE_DIR = prevStorageDir;
  if (tmpDir) await rm(tmpDir, { recursive: true, force: true });
});

describe('asset HTTP Range parsing & streaming GET /uploads/assets/[name]', () => {
  it('parses byte ranges safely (full, suffix, open-ended, multi-range, out-of-bounds, inverted)', () => {
    expect(parseByteRange(null, 100)).toBeNull();
    expect(parseByteRange('items=0-5', 100)).toBeNull();
    expect(parseByteRange('bytes=0-3, 10-20', 100)).toBeNull();

    expect(parseByteRange('bytes=0-3', 100)).toEqual({ valid: true, start: 0, end: 3 });
    expect(parseByteRange('bytes=90-', 100)).toEqual({ valid: true, start: 90, end: 99 });
    expect(parseByteRange('bytes=-10', 100)).toEqual({ valid: true, start: 90, end: 99 });
    expect(parseByteRange('bytes=-250', 100)).toEqual({ valid: true, start: 0, end: 99 });
    expect(parseByteRange('bytes=95-500', 100)).toEqual({ valid: true, start: 95, end: 99 });

    expect(parseByteRange('bytes=100-120', 100)).toEqual({ valid: false });
    expect(parseByteRange('bytes=20-10', 100)).toEqual({ valid: false });
    expect(parseByteRange('bytes=-0', 100)).toEqual({ valid: false });
    expect(parseByteRange('bytes=0-0', 0)).toEqual({ valid: false });
  });

  it('streams full 200, partial 206, and 416 Range Not Satisfiable on /uploads/assets/[name]', async () => {
    const mp3Buf = Buffer.concat([
      Buffer.from([0x49, 0x44, 0x33, 0x04, 0x00, 0x00]),
      Buffer.alloc(58, 0x55),
    ]);
    await saveAsset(getStore().uploadsDir, 'aabbccddeeff', 'mp3', mp3Buf);

    const ctx = { params: Promise.resolve({ name: 'aabbccddeeff.mp3' }) };

    const fullRes = await GET(new Request('http://localhost/uploads/assets/aabbccddeeff.mp3'), ctx);
    expect(fullRes.status).toBe(200);
    expect(fullRes.headers.get('accept-ranges')).toBe('bytes');
    expect(fullRes.headers.get('content-length')).toBe('64');
    expect(Buffer.from(await fullRes.arrayBuffer()).equals(mp3Buf)).toBe(true);

    const partRes = await GET(
      new Request('http://localhost/uploads/assets/aabbccddeeff.mp3', {
        headers: { Range: 'bytes=0-5' },
      }),
      ctx,
    );
    expect(partRes.status).toBe(206);
    expect(partRes.headers.get('accept-ranges')).toBe('bytes');
    expect(partRes.headers.get('content-range')).toBe('bytes 0-5/64');
    expect(partRes.headers.get('content-length')).toBe('6');
    expect(Buffer.from(await partRes.arrayBuffer()).equals(mp3Buf.subarray(0, 6))).toBe(true);

    const badRes = await GET(
      new Request('http://localhost/uploads/assets/aabbccddeeff.mp3', {
        headers: { Range: 'bytes=200-300' },
      }),
      ctx,
    );
    expect(badRes.status).toBe(416);
    expect(badRes.headers.get('content-range')).toBe('bytes */64');
  });
});
