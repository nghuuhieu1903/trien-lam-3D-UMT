// Hợp đồng API: chạy với máy chủ thật. Bản PHP sau này phải qua đúng các test này.
// API_BASE=http://localhost:3131 ADMIN_PASSWORD=test123 npm run test:contract
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { existsSync } from 'node:fs';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

const BASE = process.env.API_BASE;
const PASSWORD = process.env.ADMIN_PASSWORD;

const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);
const TITLE = 'Thành tích 🏆\n<script>';

let cookie = '';

async function call(path, { method = 'GET', body, form, auth = true, origin = BASE, headers = {} } = {}) {
  const h = { ...headers };
  if (auth && cookie) h.Cookie = cookie;
  if (method !== 'GET' && origin) h.Origin = origin;
  let payload;
  if (form) payload = form;
  else if (body !== undefined) {
    h['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }
  return fetch(BASE + path, { method, headers: h, body: payload, redirect: 'manual' });
}

const getJson = async (path, opts) => (await call(path, opts)).json();

function cookieOf(res) {
  const raw = res.headers.get('set-cookie');
  return raw ? raw.split(';')[0] : '';
}

const login = (password) => call('/api/login', { method: 'POST', body: { password }, auth: false });

function uploadForm({ large = PNG, small = PNG, title = 'ảnh', ...rest } = {}) {
  const f = new FormData();
  f.set('large', new Blob([large]), 'large.bin');
  f.set('small', new Blob([small]), 'small.bin');
  f.set('title', title);
  for (const [k, v] of Object.entries(rest)) f.set(k, String(v));
  return f;
}

const upload = (opts) => call('/api/upload', { method: 'POST', form: uploadForm(opts) });
const images = () => getJson('/data/images.json');

async function expectError(res, status) {
  expect(res.status).toBe(status);
  const j = await res.json();
  expect(typeof j.error).toBe('string');
  return j;
}

describe.skipIf(!BASE)('API admin', () => {
  it('chưa đăng nhập: PUT /api/exhibits trả 401', async () => {
    await expectError(await call('/api/exhibits', { method: 'PUT', body: { revision: 1, frames: {} }, auth: false }), 401);
  });

  it('chưa đăng nhập: các API admin khác đều 401', async () => {
    const cases = [
      ['/api/rooms', 'GET'],
      ['/api/backups', 'GET'],
      ['/api/admin/dashboard', 'GET'],
      ['/api/admin/dashboard', 'PATCH'],
      ['/api/layout/draft', 'GET'],
      ['/api/layout/draft', 'PUT'],
      ['/api/layout/publish', 'POST'],
      ['/api/upload', 'POST'],
      ['/api/assets', 'POST'],
      ['/api/images/abcdef012345', 'PUT'],
      ['/api/images/abcdef012345', 'DELETE'],
      ['/api/images/bulk-delete', 'POST'],
      ['/api/backups/site-20200101000000.json/restore', 'POST'],
      ['/api/password', 'POST'],
      ['/api/studio-3d/blueprints', 'GET'],
      ['/api/studio-3d/build', 'POST'],
      ['/api/studio-3d/unity-sync', 'POST'],
    ];
    for (const [path, method] of cases) {
      const res = await call(path, {
        method,
        auth: false,
        body: method === 'GET' || path === '/api/upload' || path === '/api/assets' || path === '/api/studio-3d/build' ? undefined : {},
      });
      expect([path, method, res.status]).toEqual([path, method, 401]);
    }
  }, 20000);

  it('chưa đăng nhập: GET /api/session trả loggedIn false', async () => {
    expect(await getJson('/api/session', { auth: false })).toEqual({ loggedIn: false });
  });

  it('đăng nhập xong GET /api/session trả loggedIn true, cookie đúng thuộc tính', async () => {
    const res = await login(PASSWORD);
    expect(res.status).toBe(200);
    const raw = res.headers.get('set-cookie');
    expect(raw).toMatch(/^umt_admin=/);
    expect(raw).toMatch(/HttpOnly/i);
    expect(raw).toMatch(/SameSite=Lax/i);
    expect(raw).toMatch(/Path=\//i);
    expect(raw).toMatch(/Max-Age=28800/i);
    expect(raw).not.toMatch(/Secure/i);
    cookie = cookieOf(res);
    expect(await getJson('/api/session')).toEqual({ loggedIn: true });
  });

  it('login qua https thì cookie có Secure', async () => {
    // Dùng mật khẩu đúng nên không tính vào bộ giới hạn.
    const res = await call('/api/login', { method: 'POST', body: { password: PASSWORD }, auth: false, headers: { 'X-Forwarded-Proto': 'https' } });
    expect(res.status).toBe(200);
    expect(res.headers.get('set-cookie')).toMatch(/Secure/i);
  });

  it('thân JSON hỏng, thiếu mật khẩu hoặc quá dài: 400; Origin lạ trên login: 403', async () => {
    const bad = await fetch(`${BASE}/api/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' });
    await expectError(bad, 400);
    await expectError(await call('/api/login', { method: 'POST', body: {}, auth: false }), 400);
    await expectError(await call('/api/login', { method: 'POST', body: { password: 'a'.repeat(300) }, auth: false }), 400);
    await expectError(await call('/api/login', { method: 'POST', body: { password: 'sai' }, auth: false, origin: 'https://evil.example' }), 403);
    await expectError(await call('/api/login', { method: 'POST', body: { password: 'sai' }, auth: false, origin: null }), 403);
  });

  describe('Origin', () => {
    const put = (origin, extra) =>
      call('/api/exhibits', { method: 'PUT', body: { revision: 0, frames: {} }, origin, ...extra });

    it('thiếu Origin: 403', async () => {
      await expectError(await put(null), 403);
    });
    it('Origin khác Host: 403', async () => {
      await expectError(await put('https://evil.example'), 403);
    });
    it('Origin rỗng hoặc "null": 403', async () => {
      await expectError(await put('null'), 403);
    });
    it('GET chỉ cần cookie', async () => {
      expect((await call('/api/rooms', { origin: null })).status).toBe(200);
    });
  });

  describe('/data', () => {
    it('phục vụ 4 tên công khai kèm Cache-Control', async () => {
      for (const n of ['site', 'layout', 'exhibits', 'images']) {
        const res = await call(`/data/${n}.json`, { auth: false });
        expect(res.status).toBe(200);
        expect(res.headers.get('cache-control')).toBe('public, max-age=60');
        expect(res.headers.get('content-type')).toMatch(/json/);
        expect(Number.isInteger((await res.json()).revision)).toBe(true);
      }
    });
    it('tên khác trả 404', async () => {
      for (const n of ['auth.json', 'layout.draft.json', 'backups', 'site', '..%2Fauth.json', '%2e%2e%2fauth.json', 'SITE.JSON']) {
        expect([n, (await call(`/data/${n}`, { auth: false })).status]).toEqual([n, 404]);
      }
    });
  });

  describe('ảnh', () => {
    let id;

    it('upload PNG: tiêu đề giữ nguyên văn', async () => {
      const res = await upload({
        title: TITLE,
        tag: 'Đồ án sinh viên',
        caption: 'c',
        description: 'Mô tả chi tiết\nNhiều dòng',
        credit: 'cr',
        achievement: 'a',
        w: 1600,
        h: 900,
      });
      expect(res.status).toBe(200);
      ({ imageId: id } = await res.json());
      expect(id).toMatch(/^[a-f0-9]{12}$/);
      const item = (await images()).items[id];
      expect(item.title).toBe(TITLE);
      expect(item).toMatchObject({
        tag: 'Đồ án sinh viên',
        caption: 'c',
        description: 'Mô tả chi tiết\nNhiều dòng',
        credit: 'cr',
        achievement: 'a',
        w: 1600,
        h: 900,
      });
      expect(item.createdAt).not.toBe('');
    });

    it('/uploads phục vụ ảnh theo loại thật, cache lâu dài', async () => {
      for (const size of [1600, 512]) {
        const res = await call(`/uploads/${id}-${size}.webp`, { auth: false });
        expect(res.status).toBe(200);
        expect(res.headers.get('content-type')).toBe('image/png');
        expect(res.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
        expect(Buffer.from(await res.arrayBuffer()).equals(PNG)).toBe(true);
      }
    });

    it('/uploads từ chối tên lạ', async () => {
      for (const n of [`${id}-800.webp`, `${id}.webp`, '..%2Fdata%2Fauth.json', 'abcdefabcdef-512.webp']) {
        expect([n, (await call(`/uploads/${n}`, { auth: false })).status]).toEqual([n, 404]);
      }
    });

    it('upload file văn bản: 415, kho ảnh không đổi', async () => {
      const before = await images();
      await expectError(await upload({ large: Buffer.from('đây là văn bản, không phải ảnh') }), 415);
      await expectError(await upload({ small: Buffer.from('đây là văn bản, không phải ảnh') }), 415);
      expect(await images()).toEqual(before);
    });

    it('upload 11 MB: 413, kho ảnh không đổi', async () => {
      const before = await images();
      await expectError(await upload({ large: Buffer.concat([PNG, Buffer.alloc(11 * 1024 * 1024)]) }), 413);
      expect(await images()).toEqual(before);
    });

    it('thiếu file: 400', async () => {
      const f = new FormData();
      f.set('title', 'x');
      await expectError(await call('/api/upload', { method: 'POST', form: f }), 400);
    });

    it('caption quá dài bị cắt như normalizeImages', async () => {
      const res = await upload({ caption: 'x'.repeat(400) });
      const { imageId } = await res.json();
      expect((await images()).items[imageId].caption).toHaveLength(300);
    });

    it('upload đồng thời không mất ảnh', async () => {
      const results = await Promise.all(Array.from({ length: 8 }, (_, i) => upload({ title: `song-song-${i}` })));
      const ids = await Promise.all(results.map(async (r) => (await r.json()).imageId));
      const { items } = await images();
      for (const i of ids) expect(items[i]).toBeDefined();
    });

    it('PUT /api/images/<id> sửa thông tin', async () => {
      const res = await call(`/api/images/${id}`, {
        method: 'PUT',
        body: { title: 'mới 🏆', tag: 'Nghiên cứu khoa học', caption: 'y'.repeat(400), description: 'Chi tiết mới', folder: 'coffee1' },
      });
      expect(res.status).toBe(200);
      const item = (await images()).items[id];
      expect(item.title).toBe('mới 🏆');
      expect(item.tag).toBe('Nghiên cứu khoa học');
      expect(item.caption).toHaveLength(300);
      expect(item.description).toBe('Chi tiết mới');
      expect(item.credit).toBe('cr');
      expect(item.folder).toBe('coffee1');

      const badRes = await call(`/api/images/${id}`, {
        method: 'PUT',
        body: { folder: '../bad' },
      });
      expect(badRes.status).toBe(200);
      expect((await images()).items[id].folder).toBe('');
    });

    it('PUT/DELETE id lạ: 404', async () => {
      await expectError(await call('/api/images/abcdefabcdef', { method: 'PUT', body: { title: 'x' } }), 404);
      await expectError(await call('/api/images/abcdefabcdef', { method: 'DELETE' }), 404);
      await expectError(await call('/api/images/..%2Fsite', { method: 'DELETE' }), 404);
    });

    it('DELETE xoá mục và cả hai file', async () => {
      expect((await call(`/api/images/${id}`, { method: 'DELETE' })).status).toBe(200);
      expect((await images()).items[id]).toBeUndefined();
      expect((await call(`/uploads/${id}-1600.webp`, { auth: false })).status).toBe(404);
      expect((await call(`/uploads/${id}-512.webp`, { auth: false })).status).toBe(404);
    });

    it('POST /api/images/bulk-delete kiểm tra Origin/input và xoá nhiều ảnh cùng lúc', async () => {
      await expectError(await call('/api/images/bulk-delete', { method: 'POST', body: { ids: ['abcdef012345'] }, origin: null }), 403);
      await expectError(await call('/api/images/bulk-delete', { method: 'POST', body: { ids: [] } }), 400);
      await expectError(await call('/api/images/bulk-delete', { method: 'POST', body: { ids: ['khong-hop-le'] } }), 400);

      const r1 = await (await upload({ title: 'bulk-1' })).json();
      const r2 = await (await upload({ title: 'bulk-2' })).json();
      const delRes = await call('/api/images/bulk-delete', {
        method: 'POST',
        body: { ids: [r1.imageId, r2.imageId, r1.imageId] },
      });
      expect(delRes.status).toBe(200);
      const delJson = await delRes.json();
      expect(delJson.ok).toBe(true);
      expect(delJson.deletedCount).toBe(2);
      expect(delJson.deletedIds.sort()).toEqual([r1.imageId, r2.imageId].sort());

      const after = (await images()).items;
      expect(after[r1.imageId]).toBeUndefined();
      expect(after[r2.imageId]).toBeUndefined();
      for (const bid of [r1.imageId, r2.imageId]) {
        expect((await call(`/uploads/${bid}-1600.webp`, { auth: false })).status).toBe(404);
        expect((await call(`/uploads/${bid}-512.webp`, { auth: false })).status).toBe(404);
      }
    });

    it('POST /api/upload với assetOnly=1: lưu file nhưng không ghi vào images.json', async () => {
      const before = await images();
      const res = await upload({ title: 'pano-temp', assetOnly: '1', w: 2048, h: 1024 });
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body.imageId).toMatch(/^[a-f0-9]{12}$/);
      expect(body.largeUrl).toBe(`/uploads/${body.imageId}-1600.webp`);
      expect(body.smallUrl).toBe(`/uploads/${body.imageId}-512.webp`);
      expect((await images()).items[body.imageId]).toBeUndefined();
      expect((await images())).toEqual(before);
      expect((await call(body.largeUrl, { auth: false })).status).toBe(200);
      expect((await call(body.smallUrl, { auth: false })).status).toBe(200);
    });

    it('POST /api/assets & GET /uploads/assets/<id>.<ext>: kiểm tra magic bytes, phục vụ và 404 tên lạ', async () => {
      await expectError(await call('/api/assets', { method: 'POST', form: new FormData() }), 400);

      const badForm = new FormData();
      badForm.set('file', new Blob([Buffer.from('not-a-glb-or-audio')]), 'bad.bin');
      await expectError(await call('/api/assets', { method: 'POST', form: badForm }), 415);

      // Header GLB v2 hợp lệ 12 byte: magic 'glTF', version 2 LE, totalLength 12 LE
      const glbHeader = Buffer.alloc(12);
      glbHeader.write('glTF', 0, 'ascii');
      glbHeader.writeUInt32LE(2, 4);
      glbHeader.writeUInt32LE(12, 8);
      const okForm = new FormData();
      okForm.set('file', new Blob([glbHeader]), 'prop.glb');
      const okRes = await call('/api/assets', { method: 'POST', form: okForm });
      expect(okRes.status).toBe(200);
      const okBody = await okRes.json();
      expect(okBody.assetId).toMatch(/^[a-f0-9]{12}$/);
      expect(okBody.ext).toBe('glb');
      expect(okBody.url).toBe(`/uploads/assets/${okBody.assetId}.glb`);

      const getRes = await call(okBody.url, { auth: false });
      expect(getRes.status).toBe(200);
      expect(getRes.headers.get('content-type')).toBe('model/gltf-binary');
      expect(getRes.headers.get('cache-control')).toBe('public, max-age=31536000, immutable');
      expect(Buffer.from(await getRes.arrayBuffer()).equals(glbHeader)).toBe(true);

      for (const badName of ['..%2Fdata%2Fauth.json', 'abcdefabcdef.glb']) {
        expect((await call(`/uploads/assets/${badName}`, { auth: false })).status).toBe(404);
      }
    });
  });

  describe('exhibits', () => {
    const frames = { 'shell-1': { s1: { imageId: 'abc', focusX: 0.2, focusY: 0.8 } } };

    it('PUT đúng revision thì lưu và tăng revision', async () => {
      const { revision } = await getJson('/data/exhibits.json');
      const res = await call('/api/exhibits', { method: 'PUT', body: { revision, frames } });
      expect(res.status).toBe(200);
      expect((await res.json()).revision).toBe(revision + 1);
      const now = await getJson('/data/exhibits.json');
      expect(now.frames).toEqual(frames);
      expect(now.revision).toBe(revision + 1);
    });

    it('revision cũ: 409', async () => {
      const { revision } = await getJson('/data/exhibits.json');
      await expectError(await call('/api/exhibits', { method: 'PUT', body: { revision: revision - 1, frames: {} } }), 409);
      expect((await getJson('/data/exhibits.json')).frames).toEqual(frames);
    });

    it('thiếu revision hoặc frames: 400', async () => {
      const { revision } = await getJson('/data/exhibits.json');
      await expectError(await call('/api/exhibits', { method: 'PUT', body: { frames: {} } }), 400);
      await expectError(await call('/api/exhibits', { method: 'PUT', body: { revision } }), 400);
    });
  });

  describe('bố cục', () => {
    it('chưa có nháp: trả bản đã xuất bản, revision 0', async () => {
      const draft = await getJson('/api/layout/draft');
      expect(draft.revision).toBe(0);
      expect(draft.layout.floors).toEqual((await getJson('/data/layout.json')).floors);
      expect(draft.site.floors).toEqual((await getJson('/data/site.json')).floors);
    });

    it('chưa có nháp: publish trả 400', async () => {
      await expectError(await call('/api/layout/publish', { method: 'POST' }), 400);
    });

    it('PUT nháp rồi publish: /data/layout.json đổi theo', async () => {
      const draft = await getJson('/api/layout/draft');
      draft.layout.floors['1'].shellScale = 2.5;
      draft.site.startFloor = '1';
      const res = await call('/api/layout/draft', { method: 'PUT', body: draft });
      expect(res.status).toBe(200);
      const { revision } = await res.json();
      expect(revision).toBe(1);

      expect((await getJson('/data/layout.json')).floors['1'].shellScale).not.toBe(2.5);
      expect((await getJson('/api/layout/draft')).layout.floors['1'].shellScale).toBe(2.5);

      const pub = await call('/api/layout/publish', { method: 'POST' });
      expect(pub.status).toBe(200);
      expect((await getJson('/data/layout.json')).floors['1'].shellScale).toBe(2.5);
    });

    it('PUT nháp revision cũ: 409', async () => {
      const draft = await getJson('/api/layout/draft');
      await expectError(await call('/api/layout/draft', { method: 'PUT', body: { ...draft, revision: draft.revision - 1 } }), 409);
    });

    it('PUT nháp có id xấu: 400 và bản nháp không đổi', async () => {
      const before = await getJson('/api/layout/draft');
      const evil = '../uploads/abcdef012345-1600.webp?';
      const room = { id: 'ok', x: 0, z: 0 };
      const mutations = [
        (d) => { d.layout.floors['1'].rooms = [{ ...room, id: evil }]; },
        (d) => { d.layout.floors['1'].rooms = [{ ...room, id: 5 }]; },
        (d) => { d.layout.floors['../x'] = {}; },
        (d) => { d.layout.floors['1'].connections = [{ a: `${evil}.d`, b: 'a.d' }]; },
        (d) => { d.layout.floors['1'].connections = [{ a: 'a.d', b: 'khong-co-cham' }]; },
        (d) => { d.site.floors[0].id = evil; },
        (d) => { d.site.floors[0].shell = evil; },
      ];
      for (const mutate of mutations) {
        const body = JSON.parse(JSON.stringify(before));
        mutate(body);
        await expectError(await call('/api/layout/draft', { method: 'PUT', body }), 400);
      }
      expect(await getJson('/api/layout/draft')).toEqual(before);
    });

    it('publish với revision cũ: 409, không ghi gì; revision đúng: 200', async () => {
      const { revision } = await getJson('/api/layout/draft');
      const before = await getJson('/data/layout.json');
      await expectError(await call('/api/layout/publish', { method: 'POST', body: { revision: revision - 1 } }), 409);
      expect(await getJson('/data/layout.json')).toEqual(before);
      expect((await call('/api/layout/publish', { method: 'POST', body: { revision } })).status).toBe(200);
      expect((await getJson('/data/layout.json')).revision).toBe(before.revision + 1);
    });

    it('publish với revision sai kiểu: 400', async () => {
      await expectError(await call('/api/layout/publish', { method: 'POST', body: { revision: 'x' } }), 400);
    });

    it('PUT nháp có chỉnh sửa phòng: chỉnh sửa xấu 400, phòng không có file bị bỏ, hợp lệ thì giữ', async () => {
      const draft = await getJson('/api/layout/draft');
      const door = { id: 'main', wall: 'S', offset: 4.4, width: 2, height: 2.6 };
      const bad = JSON.parse(JSON.stringify(draft));
      bad.layout.roomOverrides = { studio: { doors: [door, door] } };
      await expectError(await call('/api/layout/draft', { method: 'PUT', body: bad }), 400);
      bad.layout.roomOverrides = { studio: { doors: [{ ...door, width: 101 }] } }; // vượt giới hạn kích thước
      await expectError(await call('/api/layout/draft', { method: 'PUT', body: bad }), 400);
      const good = JSON.parse(JSON.stringify(draft));
      good.layout.roomOverrides = { studio: { walls: { S: { kind: 'glass' } } }, khong_co_phong: { doors: [door] } };
      expect((await call('/api/layout/draft', { method: 'PUT', body: good })).status).toBe(200);
      const after = await getJson('/api/layout/draft');
      expect(after.layout.roomOverrides).toEqual({ studio: { walls: { S: { kind: 'glass' } } } });
      delete after.layout.roomOverrides; // trả bản nháp về như cũ
      expect((await call('/api/layout/draft', { method: 'PUT', body: after })).status).toBe(200);
    });

    it('PUT nháp có nội dung phòng / sảnh: quá giới hạn 400, hợp lệ thì giữ (đã cắt khoảng trắng)', async () => {
      const draft = await getJson('/api/layout/draft');
      const bad = JSON.parse(JSON.stringify(draft));
      bad.layout.roomOverrides = { admissions: { points: { 'adm-consult-table': { title: 'x'.repeat(121) } } } };
      await expectError(await call('/api/layout/draft', { method: 'PUT', body: bad }), 400);
      bad.layout.roomOverrides = { admissions: { texts: { 'board.title': 5 } } };
      await expectError(await call('/api/layout/draft', { method: 'PUT', body: bad }), 400);
      const good = JSON.parse(JSON.stringify(draft));
      good.layout.roomOverrides = { admissions: { points: { 'adm-bear-tree': { hidden: true, title: ' Tháp gấu ' } }, texts: { 'board.title': ' MÙA TUYỂN SINH ' } } };
      good.layout.shellOverrides = { 1: { texts: { 'entrance.sign': 'CỔNG CHÍNH' } } };
      expect((await call('/api/layout/draft', { method: 'PUT', body: good })).status).toBe(200);
      const after = await getJson('/api/layout/draft');
      expect(after.layout.roomOverrides).toEqual({ admissions: { points: { 'adm-bear-tree': { title: 'Tháp gấu', hidden: true } }, texts: { 'board.title': 'MÙA TUYỂN SINH' } } });
      expect(after.layout.shellOverrides).toEqual({ 1: { texts: { 'entrance.sign': 'CỔNG CHÍNH' } } });
      delete after.layout.roomOverrides; // trả bản nháp về như cũ
      delete after.layout.shellOverrides;
      expect((await call('/api/layout/draft', { method: 'PUT', body: after })).status).toBe(200);
    });

    it('PUT nháp & publish lưu tour360, settings, customPoints, props, surfaces rồi khôi phục', async () => {
      const beforeDraft = await getJson('/api/layout/draft');
      const beforeSite = await getJson('/data/site.json');
      const beforeLayout = await getJson('/data/layout.json');

      const next = JSON.parse(JSON.stringify(beforeDraft));
      next.site.tour360 = {
        startNodeId: 'tram1',
        floorplan: { image: '/panos/floorplan.png', aspect: 1.5, labels: [] },
        nodes: [
          {
            id: 'tram1',
            name: 'Trạm Test',
            category: 'Test',
            description: 'Mô tả trạm',
            roomId: 'admissions',
            label3D: 'bottom',
            folder: '/panos/sanhchinh',
            mapPos: { x: 42, y: 58 },
            mapLabel: 'bottom',
            initialYaw: 15,
            initialPitch: -5,
            hotspots: [],
          },
        ],
      };
      next.site.settings = {
        branding: { title: 'Triển lãm UMT Test' },
        environment: { preset: 'exhibition' },
        waypoints: [{ id: 'wp1', label: 'Sảnh chính', floorId: '1', x: 0, z: 0, yawDeg: 0, dwellSec: 6, note: '' }],
      };
      next.layout.roomOverrides = {
        admissions: {
          customPoints: [{ id: 'cp1', title: 'Điểm mới', tag: 'Thông tin', desc: 'Chi tiết', x: 1, z: 2 }],
          props: [{ id: 'p1', kind: 'pedestal', x: 2, z: -1, rot: 90, label: 'Bục test' }],
          surfaces: { floorKind: 'floorWood', floorColor: '#B8956A', ceilingColor: '#F3F4F6' },
        },
      };

      const putRes = await call('/api/layout/draft', { method: 'PUT', body: next });
      expect(putRes.status).toBe(200);
      const { revision: newRev } = await putRes.json();
      expect((await call('/api/layout/publish', { method: 'POST', body: { revision: newRev } })).status).toBe(200);

      const pubSite = await getJson('/data/site.json');
      const pubLayout = await getJson('/data/layout.json');
      expect(pubSite.tour360.startNodeId).toBe('tram1');
      expect(pubSite.tour360.nodes[0].name).toBe('Trạm Test');
      expect(pubSite.settings.branding.title).toBe('Triển lãm UMT Test');
      expect(pubSite.settings.environment.preset).toBe('exhibition');
      expect(pubSite.settings.waypoints).toHaveLength(1);
      expect(pubLayout.roomOverrides.admissions.customPoints).toHaveLength(1);
      expect(pubLayout.roomOverrides.admissions.props).toHaveLength(1);
      expect(pubLayout.roomOverrides.admissions.surfaces.floorKind).toBe('floorWood');

      // Trả lại site.json / layout.json và bản nháp về trạng thái sạch ban đầu
      const afterPubDraft = await getJson('/api/layout/draft');
      const restoreDraft = { revision: afterPubDraft.revision, site: beforeDraft.site, layout: beforeDraft.layout };
      const rPut = await call('/api/layout/draft', { method: 'PUT', body: restoreDraft });
      expect(rPut.status).toBe(200);
      const { revision: rRev } = await rPut.json();
      expect((await call('/api/layout/publish', { method: 'POST', body: { revision: rRev } })).status).toBe(200);
    });

    it('PUT nháp & publish hỗ trợ tường open, đổi cỡ sàn Hướng B (size) và khối 3D tự chọn', async () => {
      const beforeDraft = await getJson('/api/layout/draft');
      const badSize = JSON.parse(JSON.stringify(beforeDraft));
      badSize.layout.roomOverrides = { studio: { size: { w: 50, d: 10 } } };
      await expectError(await call('/api/layout/draft', { method: 'PUT', body: badSize }), 400);

      const badShellSize = JSON.parse(JSON.stringify(beforeDraft));
      badShellSize.layout.shellOverrides = { 1: { size: { w: 12, d: 12 } } };
      await expectError(await call('/api/layout/draft', { method: 'PUT', body: badShellSize }), 400);

      const good = JSON.parse(JSON.stringify(beforeDraft));
      good.layout.roomOverrides = {
        studio: {
          walls: { N: { kind: 'open' } },
          size: { w: 20, d: 18 },
          props: [
            { id: 'arch1', kind: 'block-arch', x: 0, z: 2, y: 0, w: 2.6, d: 0.4, h: 3.0, material: 'wood', color: '#D9A35E', collidable: true },
          ],
        },
      };
      good.layout.shellOverrides = {
        1: {
          props: [
            { id: 'box1', kind: 'block-box', x: 2, z: -2, y: 0.2, w: 1.5, d: 1.5, h: 0.6, material: 'glass', collidable: false },
          ],
        },
      };

      const putRes = await call('/api/layout/draft', { method: 'PUT', body: good });
      expect(putRes.status).toBe(200);
      const { revision: newRev } = await putRes.json();
      expect((await call('/api/layout/publish', { method: 'POST', body: { revision: newRev } })).status).toBe(200);

      const pubLayout = await getJson('/data/layout.json');
      expect(pubLayout.roomOverrides.studio.walls).toEqual({ N: { kind: 'open' } });
      expect(pubLayout.roomOverrides.studio.size).toEqual({ w: 20, d: 18 });
      expect(pubLayout.roomOverrides.studio.props[0]).toMatchObject({
        id: 'arch1',
        kind: 'block-arch',
        w: 2.6,
        d: 0.4,
        h: 3.0,
        material: 'wood',
        collidable: true,
      });
      expect(pubLayout.shellOverrides['1'].props[0]).toMatchObject({
        id: 'box1',
        kind: 'block-box',
        y: 0.2,
        material: 'glass',
        collidable: false,
      });

      const afterPubDraft = await getJson('/api/layout/draft');
      const restore = { revision: afterPubDraft.revision, site: beforeDraft.site, layout: beforeDraft.layout };
      const rPut = await call('/api/layout/draft', { method: 'PUT', body: restore });
      expect(rPut.status).toBe(200);
      const { revision: rRev } = await rPut.json();
      expect((await call('/api/layout/publish', { method: 'POST', body: { revision: rRev } })).status).toBe(200);
    });

    it('PUT nháp thiếu site hoặc layout: 400', async () => {
      const draft = await getJson('/api/layout/draft');
      await expectError(await call('/api/layout/draft', { method: 'PUT', body: { revision: draft.revision, site: draft.site } }), 400);
      await expectError(await call('/api/layout/draft', { method: 'PUT', body: { revision: draft.revision, layout: draft.layout } }), 400);
    });
  });

  it('GET /api/rooms liệt kê phòng và khung tầng, bỏ _lib và _sample', async () => {
    const { rooms, shells } = await getJson('/api/rooms');
    expect(rooms).toContainEqual({ id: 'coffee1', file: 'coffee1.js' });
    expect(rooms.some((r) => r.id.startsWith('_'))).toBe(false);
    expect(shells).toContain('1');
  });

  describe('sao lưu', () => {
    it('liệt kê, không có auth', async () => {
      const { backups } = await getJson('/api/backups');
      expect(backups.length).toBeGreaterThan(0);
      expect(backups.some((b) => b.file.startsWith('auth'))).toBe(false);
      const { backups: only } = await getJson('/api/backups?name=exhibits');
      expect(only.length).toBeGreaterThan(0);
      expect(only.every((b) => b.name === 'exhibits')).toBe(true);
    });

    it('tên lạ: 400, không có file: 404', async () => {
      for (const n of ['..%2F..%2Fauth.json', '..%5Cauth.json', 'auth-20260101000000.json', 'site.json']) {
        await expectError(await call(`/api/backups/${n}/restore`, { method: 'POST' }), 400);
      }
      await expectError(await call('/api/backups/site-20200101000000.json/restore', { method: 'POST' }), 404);
    });

    it('khôi phục đưa nội dung cũ về và tăng revision', async () => {
      const before = await getJson('/data/exhibits.json');
      const { backups } = await getJson('/api/backups?name=exhibits');
      const res = await call(`/api/backups/${backups[0].file}/restore`, { method: 'POST' });
      expect(res.status).toBe(200);
      const now = await getJson('/data/exhibits.json');
      expect(now.frames).toEqual({});
      expect(now.revision).toBe(before.revision + 1);
    });
  });

  describe('dashboard, unity-rooms, engagement & analytics', () => {
    it('GET /api/admin/dashboard trả summary, PATCH kiểm tra Origin & action', async () => {
      const sumRes = await call('/api/admin/dashboard');
      expect(sumRes.status).toBe(200);
      const summary = await sumRes.json();
      expect(summary.kpis).toBeDefined();
      expect(summary.series['7d']).toHaveLength(7);
      expect(summary.storage).toBeDefined();

      await expectError(
        await call('/api/admin/dashboard', {
          method: 'PATCH',
          origin: 'https://evil.example',
          body: { action: 'hide', commentId: 'c_1' },
        }),
        403,
      );
      await expectError(
        await call('/api/admin/dashboard', {
          method: 'PATCH',
          body: { action: 'invalid', commentId: 'c_1' },
        }),
        400,
      );
    });

    it('GET /api/unity-rooms trả về danh sách GLB overrides hợp lệ', async () => {
      const res = await call('/api/unity-rooms', { auth: false });
      expect(res.status).toBe(200);
      const body = await res.json();
      expect(body).toHaveProperty('overrides');
      expect(body).toHaveProperty('shellOverrides');
      expect(body).toHaveProperty('exteriorOverrides');
      expect(Array.isArray(body.ignored)).toBe(true);
    });

    it('POST /api/engagement & POST /api/analytics/hit kiểm tra input (400) và lưu (200)', async () => {
      await expectError(
        await call('/api/engagement', {
          method: 'POST',
          auth: false,
          body: { action: 'like', imageId: '__proto__', visitorId: 'visitor_contract_1' },
        }),
        400,
      );
      await expectError(
        await call('/api/engagement', {
          method: 'POST',
          auth: false,
          body: { action: 'like', imageId: 'img_contract_1', visitorId: 'bad' },
        }),
        400,
      );

      const likeRes = await call('/api/engagement', {
        method: 'POST',
        auth: false,
        body: { action: 'like', imageId: 'img_contract_1', visitorId: 'visitor_contract_1' },
      });
      expect(likeRes.status).toBe(200);
      expect((await likeRes.json()).liked).toBe(true);

      const commentRes = await call('/api/engagement', {
        method: 'POST',
        auth: false,
        body: {
          action: 'comment',
          imageId: 'img_contract_1',
          visitorId: 'visitor_contract_1',
          authorName: 'Khách',
          content: 'Hợp đồng API tốt',
        },
      });
      expect(commentRes.status).toBe(200);
      expect((await commentRes.json()).comment.content).toBe('Hợp đồng API tốt');

      const hitRes = await call('/api/analytics/hit', {
        method: 'POST',
        auth: false,
        body: { event: 'visit', visitorId: 'visitor_contract_1', sessionId: 'session_contract_1', floorId: '1' },
      });
      expect(hitRes.status).toBe(200);
      expect((await hitRes.json()).ok).toBe(true);

      await expectError(
        await call('/api/engagement', {
          method: 'POST',
          auth: false,
          origin: 'https://evil.example',
          body: { action: 'like', imageId: 'img_contract_1', visitorId: 'visitor_contract_1' },
        }),
        403,
      );
      await expectError(
        await call('/api/analytics/hit', {
          method: 'POST',
          auth: false,
          origin: 'https://evil.example',
          body: { event: 'visit', visitorId: 'visitor_contract_1', sessionId: 'session_contract_1', floorId: '1' },
        }),
        403,
      );

      const adminPage = await call('/admin', { auth: false });
      expect(adminPage.headers.get('x-frame-options')).toBe('SAMEORIGIN');
      expect(adminPage.headers.get('x-content-type-options')).toBe('nosniff');
      expect(adminPage.headers.get('referrer-policy')).toBe('strict-origin-when-cross-origin');
    }, 25000);
  });

  // Studio "Dựng 3D từ ảnh": server ghi vào public/rooms, public/panos và unity-export của thư mục dự án,
  // nên test chạy cùng máy với server và tự dọn mọi file nó tạo ra.
  describe('studio-3d', () => {
    const ROOM = `ctstudio${Date.now().toString(36)}`;
    const ROOT = process.cwd();
    const roomFile = path.join(ROOT, 'public', 'rooms', `${ROOM}.js`);
    const panoDir = path.join(ROOT, 'public', 'panos', ROOM);
    const campusManifest = path.join(ROOT, 'unity-export', 'project-campus.unity.json');
    let campusBackup = null;
    let unityDir = '';
    let notUnityDir = '';

    const pano = () =>
      sharp({ create: { width: 512, height: 256, channels: 3, background: { r: 40, g: 120, b: 200 } } }).jpeg().toBuffer();

    function buildForm(fields = {}, files = {}) {
      const f = new FormData();
      for (const [k, v] of Object.entries({ roomId: ROOM, roomName: 'Phòng thử Studio', floorId: '1', publishNow: '0', ...fields })) {
        f.set(k, String(v));
      }
      for (const [k, list] of Object.entries(files)) {
        for (const [buf, name] of list) f.append(k, new Blob([buf]), name);
      }
      return f;
    }
    const build = (fields, files) => call('/api/studio-3d/build', { method: 'POST', form: buildForm(fields, files) });
    const sync = (body) => call('/api/studio-3d/unity-sync', { method: 'POST', body });
    // .glb hợp lệ tối thiểu: header 12 byte "glTF", version 2, tổng độ dài.
    const glb = () => {
      const b = Buffer.alloc(12);
      b.write('glTF', 0, 'ascii');
      b.writeUInt32LE(2, 4);
      b.writeUInt32LE(12, 8);
      return b.toString('base64');
    };

    beforeAll(async () => {
      campusBackup = existsSync(campusManifest) ? await readFile(campusManifest) : null;
      unityDir = await mkdtemp(path.join(os.tmpdir(), 'ct-unity-'));
      await mkdir(path.join(unityDir, 'Assets'));
      await mkdir(path.join(unityDir, 'ProjectSettings'));
      notUnityDir = await mkdtemp(path.join(os.tmpdir(), 'ct-notunity-'));
    });

    afterAll(async () => {
      await rm(roomFile, { force: true });
      await rm(panoDir, { recursive: true, force: true });
      await rm(path.join(ROOT, 'unity-export', 'rooms', `${ROOM}.glb`), { force: true });
      await rm(path.join(ROOT, 'unity-export', 'rooms', `${ROOM}.unity.json`), { force: true });
      if (campusBackup) await writeFile(campusManifest, campusBackup);
      else await rm(campusManifest, { force: true });
      await rm(unityDir, { recursive: true, force: true });
      await rm(notUnityDir, { recursive: true, force: true });
    });

    it('build: Origin lạ 403; mã tầng sai, mã phòng hệ thống hoặc nguy hiểm 400; tệp không phải ảnh 415', async () => {
      await expectError(await call('/api/studio-3d/build', { method: 'POST', form: buildForm(), origin: 'https://evil.example' }), 403);
      await expectError(await build({ floorId: '../1' }), 400);
      await expectError(await build({ roomId: '_sample' }), 400);
      await expectError(await build({ roomId: '../hack' }), 400);
      await expectError(await build({}, { pano360Image: [[Buffer.from('khong phai anh'), 'x.jpg']] }), 415);
      expect(existsSync(roomFile)).toBe(false);
    });

    it('build: dựng phòng từ ảnh 360° + ảnh tham chiếu, lưu bản nháp, sinh file phòng và cubemap', async () => {
      const res = await build(
        { w: 10, d: 8, h: 4, x: 3, z: -2, rot: 90, doorWall: 'E' },
        { pano360Image: [[await pano(), 'pano.jpg']], refImages: [[PNG, 'ref1.png'], [PNG, 'ref2.png']] },
      );
      expect(res.status).toBe(200);
      const j = await res.json();
      expect(j).toMatchObject({ ok: true, roomId: ROOM, floorId: '1', published: false, placement: { id: ROOM, x: 3, z: -2, rot: 90 } });
      expect(j.pageUrl).toBe('/?draft=1&floor=1');
      expect(j.blueprint.files.refs).toHaveLength(2);
      expect(j.blueprint.files.pano360).toBeTruthy();

      const code = await readFile(roomFile, 'utf8');
      expect(code).toMatch(/export const meta/);
      expect(code).toMatch(/export function build/);
      expect(code).not.toMatch(/from 'three'/);
      for (const face of ['f', 'r', 'b', 'l', 'u', 'd']) expect(existsSync(path.join(panoDir, `pano_${face}.jpg`))).toBe(true);
      expect(existsSync(path.join(panoDir, 'thumb.jpg'))).toBe(true);

      const draft = await getJson('/api/layout/draft');
      expect(draft.layout.floors['1'].rooms).toContainEqual({ id: ROOM, x: 3, z: -2, rot: 90 });
      expect(draft.site.tour360.nodes.some((n) => n.id === ROOM)).toBe(true);
      // publishNow=0: bố cục đã xuất bản không bị đụng tới
      const live = await getJson('/data/layout.json');
      expect(live.floors['1'].rooms.some((r) => r.id === ROOM)).toBe(false);
    }, 30000);

    it('build: phòng đã tồn tại thì 409 nếu chưa cho ghi đè, 200 khi overwrite=1', async () => {
      const before = await readFile(roomFile, 'utf8');
      await expectError(await build({ w: 14 }), 409);
      expect(await readFile(roomFile, 'utf8')).toBe(before);
      const res = await build({ w: 14, overwrite: '1' });
      expect(res.status).toBe(200);
      expect(await readFile(roomFile, 'utf8')).not.toBe(before);
    }, 30000);

    it('blueprints: liệt kê gói ảnh đã dựng, mới nhất trước', async () => {
      const { jobs } = await getJson('/api/studio-3d/blueprints');
      const mine = jobs.filter((x) => x.roomId === ROOM);
      expect(mine).toHaveLength(2);
      expect(mine[1]).toMatchObject({ floorId: '1', published: false, has360: true, hasPlan: false, refCount: 2, unitySyncedAt: null });
      expect(mine[1].aiPrompt).toContain(ROOM);
      expect(mine[0].createdAt >= mine[1].createdAt).toBe(true);
    });

    it('unity-sync: JSON hỏng, thiếu glb, glb quá ngắn, mã phòng sai, thư mục không phải Unity project: 400', async () => {
      const bad = await fetch(`${BASE}/api/studio-3d/unity-sync`, {
        method: 'POST',
        headers: { Cookie: cookie, Origin: BASE, 'Content-Type': 'application/json' },
        body: '{',
      });
      await expectError(bad, 400);
      await expectError(await sync({ roomId: ROOM }), 400);
      await expectError(await sync({ roomId: ROOM, glbBase64: 'AAAA' }), 400);
      await expectError(await sync({ roomId: '../hack', glbBase64: glb() }), 400);
      await expectError(await sync({ roomId: ROOM, glbBase64: glb(), unityProjectPath: notUnityDir }), 400);
      expect(existsSync(path.join(notUnityDir, 'Temp'))).toBe(false);
    });

    it('unity-sync: ghi .glb + manifest, cập nhật project-campus, kích hoạt Unity và đánh dấu blueprint', async () => {
      const res = await sync({
        roomId: ROOM,
        floorId: '1',
        glbBase64: glb(),
        manifest: { id: ROOM, name: 'Phòng thử Studio' },
        placement: { x: 3, z: -2, rot: 90 },
        unityProjectPath: unityDir,
      });
      expect(res.status).toBe(200);
      const j = await res.json();
      expect(j).toMatchObject({ ok: true, roomId: ROOM, bytes: 12, triggeredUnity: true, glbRelPath: `unity-export/rooms/${ROOM}.glb` });
      expect(existsSync(path.join(ROOT, 'unity-export', 'rooms', `${ROOM}.glb`))).toBe(true);

      const campus = JSON.parse(await readFile(campusManifest, 'utf8'));
      const room = campus.floors.find((f) => f.id === '1').rooms.find((r) => r.id === ROOM);
      expect(room).toMatchObject({ glb: `rooms/${ROOM}.glb`, x: 3, z: -2, rot: 90, name: 'Phòng thử Studio' });

      const trigger = JSON.parse(await readFile(path.join(unityDir, 'Temp', 'umt-auto-sync-trigger.json'), 'utf8'));
      expect(trigger).toMatchObject({ roomId: ROOM, projectSlug: 'umt-virtual-tour' });

      const { jobs } = await getJson('/api/studio-3d/blueprints');
      expect(jobs.find((x) => x.roomId === ROOM).unitySyncedAt).toBeTruthy();
    });
  });

  describe('đổi mật khẩu', () => {
    const NEW_PASSWORD = 'mat-khau-moi-123';

    it('sai mật khẩu hiện tại: 403; mới quá ngắn hoặc quá dài: 400', async () => {
      await expectError(await call('/api/password', { method: 'POST', body: { current: 'sai', next: NEW_PASSWORD } }), 403);
      await expectError(await call('/api/password', { method: 'POST', body: { current: PASSWORD, next: 'ngan' } }), 400);
      await expectError(await call('/api/password', { method: 'POST', body: { current: PASSWORD, next: 'x'.repeat(300) } }), 400);
    });

    it('đổi xong: phiên cũ mất hiệu lực, cookie mới dùng được, đăng nhập bằng mật khẩu mới', async () => {
      const old = cookie;
      const res = await call('/api/password', { method: 'POST', body: { current: PASSWORD, next: NEW_PASSWORD } });
      expect(res.status).toBe(200);
      cookie = cookieOf(res);
      expect(cookie).not.toBe(old);
      expect(await getJson('/api/session')).toEqual({ loggedIn: true });
      expect(await getJson('/api/session', { auth: false, headers: { Cookie: old } })).toEqual({ loggedIn: false });
      const again = await login(NEW_PASSWORD);
      expect(again.status).toBe(200);
    });
  });

  it('đăng xuất: xoá cookie, Origin lạ thì 403', async () => {
    await expectError(await call('/api/logout', { method: 'POST', origin: 'https://evil.example' }), 403);
    const res = await call('/api/logout', { method: 'POST' });
    expect(res.status).toBe(200);
    expect(res.headers.get('set-cookie')).toMatch(/^umt_admin=;.*Max-Age=0/i);
  });

  // Phải để cuối: test này khoá địa chỉ đang chạy test.
  it('sai mật khẩu 5 lần: lần thứ 6 nhận 429 kèm retryAfterMs', async () => {
    for (let i = 0; i < 5; i++) await expectError(await login('sai-mat-khau'), 401);
    const j = await expectError(await login('sai-mat-khau'), 429);
    expect(j.retryAfterMs).toBeGreaterThan(0);
    expect(j.retryAfterMs).toBeLessThanOrEqual(15 * 60 * 1000);
  });
});

beforeAll(() => {
  if (BASE && !PASSWORD) throw new Error('Thiếu ADMIN_PASSWORD');
});
