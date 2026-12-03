import { describe, it, expect, afterEach } from 'vitest';
import { mkdtemp, rm, readdir, readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import {
  ASSET_CONTENT_TYPES,
  ASSET_FILE_RE,
  ASSET_ID_RE,
  assetPath,
  newAssetId,
  removeAsset,
  saveAsset,
  sniffAssetType,
} from '../../lib/server/assets.js';

function makeGlb() {
  const b = Buffer.alloc(12);
  b.write('glTF', 0, 'latin1');
  b.writeUInt32LE(2, 4);
  b.writeUInt32LE(12, 8);
  return b;
}
const MP3_ID3 = Buffer.from([0x49, 0x44, 0x33, 0x04, 0x00, 0x00]);
const MP3_SYNC = Buffer.from([0xff, 0xfb, 0x90, 0x64]);
const OGG = Buffer.from('OggS\x00\x02\x00\x00', 'latin1');
const WAV = Buffer.concat([Buffer.from('RIFF'), Buffer.from([36, 0, 0, 0]), Buffer.from('WAVEfmt ')]);

describe('sniffAssetType', () => {
  it('nhận đúng GLB v2, MP3 (ID3 & sync), OGG, WAV', () => {
    expect(sniffAssetType(makeGlb())).toBe('glb');
    expect(sniffAssetType(MP3_ID3)).toBe('mp3');
    expect(sniffAssetType(MP3_SYNC)).toBe('mp3');
    expect(sniffAssetType(OGG)).toBe('ogg');
    expect(sniffAssetType(WAV)).toBe('wav');
  });

  it('từ chối file rác, HTML/PHP giả mạo, GLB version sai, RIFF không phải WAV', () => {
    expect(sniffAssetType(Buffer.alloc(0))).toBeNull();
    expect(sniffAssetType(Buffer.from('<html>bad</html>'))).toBeNull();
    const glbV1 = makeGlb();
    glbV1.writeUInt32LE(1, 4);
    expect(sniffAssetType(glbV1)).toBeNull();
    expect(sniffAssetType(Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(4), Buffer.from('WEBP')]))).toBeNull();
  });

  it('có content-type cho mọi định dạng', () => {
    expect(ASSET_CONTENT_TYPES).toEqual({
      glb: 'model/gltf-binary',
      mp3: 'audio/mpeg',
      ogg: 'audio/ogg',
      wav: 'audio/wav',
    });
  });
});

describe('ASSET_ID_RE & ASSET_FILE_RE', () => {
  it('chỉ chấp nhận đúng dạng an toàn', () => {
    const id = newAssetId();
    expect(ASSET_ID_RE.test(id)).toBe(true);
    expect(ASSET_FILE_RE.test(`${id}.glb`)).toBe(true);
    expect(ASSET_FILE_RE.test(`${id}.mp3`)).toBe(true);
    expect(ASSET_FILE_RE.test(`${id}.ogg`)).toBe(true);
    expect(ASSET_FILE_RE.test(`${id}.wav`)).toBe(true);
    for (const bad of [`../${id}.glb`, `${id}.exe`, `${id}.webp`, 'ABCDEF012345.glb']) {
      expect(ASSET_FILE_RE.test(bad)).toBe(false);
    }
  });
});

describe('saveAsset / removeAsset', () => {
  let dir;
  afterEach(async () => {
    if (dir) await rm(dir, { recursive: true, force: true });
  });

  it('ghi nguyên tử vào uploads/assets và không tạo file .tmp sót lại', async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), 'umt-asset-'));
    const uploads = path.join(dir, 'uploads');
    const glb = makeGlb();
    const saved = await saveAsset(uploads, 'abcdef012345', 'glb', glb);
    expect(saved).toBe(assetPath(uploads, 'abcdef012345', 'glb'));
    expect(await readdir(path.join(uploads, 'assets'))).toEqual(['abcdef012345.glb']);
    expect(await readFile(saved)).toEqual(glb);
    await removeAsset(uploads, 'abcdef012345', 'glb');
    expect(await readdir(path.join(uploads, 'assets'))).toEqual([]);
  });
});
