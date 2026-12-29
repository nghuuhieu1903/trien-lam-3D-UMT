// Kiểm tra giao diện bằng Chrome thật (puppeteer-core). Dùng: node scripts/smoke.mjs <kịch bản>
// Biến môi trường: BASE_URL (mặc định http://localhost:3011), CHROME_PATH.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3011';
const CHROME_PATH = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const OUT_DIR = path.resolve('smoke-out');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForCanvas(page) {
  await page.waitForSelector('canvas', { timeout: 60000 });
  await page.waitForFunction(() => !document.body.innerText.includes('Đang tải mô hình tầng'), { timeout: 60000 });
  await sleep(2500); // để cảnh vẽ vài khung hình
}

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

// Đăng nhập trang quản trị (cần ADMIN_PASSWORD). Cookie giữ trong trình duyệt cho các lần goto sau.
async function adminLogin(page, password = ADMIN_PASSWORD) {
  await page.waitForSelector('#admin-password', { timeout: 30000 });
  await page.type('#admin-password', password);
  await page.click('button[type=submit]');
}

// PNG đơn sắc cỡ w x h, đủ để thử tải ảnh lên.
function makePng(w, h) {
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3, 200)]);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(Buffer.concat(Array(h).fill(row)))), chunk('IEND', Buffer.alloc(0))]);
}

const scenarios = {
  // Màn "Sửa phòng": studio – thêm cửa tường Tây (ra sảnh Đông), dời khung f4 sang phải + lên, thêm khung, tường Nam
  // thành kính → lưu, xuất bản → tour lầu 3 thấy đúng (đi qua cửa mới, vị trí khung, tường kính). Rồi khôi phục mặc
  // định + xuất bản → như cũ (dữ liệu để lại như lúc bắt đầu).
  async 'room-editor'(page, shot, errors) {
    if (!ADMIN_PASSWORD) { errors.push('Thiếu ADMIN_PASSWORD'); return; }
    const waitText = (needle, timeout = 30000) => page.waitForFunction((n) => document.body.innerText.includes(n), { timeout }, needle);
    const clickByText = async (selector, label) => {
      const h = await page.evaluateHandle((sel, l) => [...document.querySelectorAll(sel)].find((b) => b.innerText.trim() === l), selector, label);
      const el = h.asElement();
      if (!el) throw new Error(`Không thấy nút "${label}"`);
      await el.click();
      await sleep(250);
    };
    const tab = async (w) => { await page.click(`[role=tab][data-wall="${w}"]`); await page.waitForSelector(`[data-testid=wall-elevation][data-wall="${w}"]`); await sleep(150); };
    const itemOf = (key) => page.$eval(`[data-item="${key}"]`, (el) => Object.fromEntries(Object.entries(el.dataset).map(([k, v]) => [k, k === 'item' ? v : Number(v)]))).catch(() => null);
    const errorsList = () => page.$$eval('[data-testid=room-errors] li', (els) => els.map((e) => e.innerText));
    const fetchJson = (u) => page.evaluate((x) => fetch(x, { cache: 'no-store' }).then((r) => r.json()), u);
    const near = (a, b, tol = 0.03) => Math.abs(a - b) <= tol;

    await page.goto(`${BASE_URL}/admin`, { waitUntil: 'load', timeout: 60000 });
    await adminLogin(page);
    await page.waitForSelector('nav', { timeout: 30000 });
    const startLayout = await fetchJson('/data/layout.json');
    if (startLayout.roomOverrides) errors.push('Dữ liệu ban đầu đã có roomOverrides – smoke cần dữ liệu sạch');
    await clickByText('nav button', 'Sửa phòng');
    await page.waitForSelector('#re-piece', { timeout: 60000 });
    // sảnh tầng 2: chỉ khung ảnh, sơ đồ nhìn từ trên (70 khung tường + standee)
    await page.select('#re-piece', 'shell:2');
    await page.waitForSelector('[data-testid=room-plan]', { timeout: 60000 });
    await sleep(1500);
    const hallFrames = await page.$$eval('[data-testid=room-plan] [data-item]', (els) => els.length);
    if (hallFrames < 60) errors.push('Sảnh tầng 2 hiện ' + hallFrames + ' khung trên sơ đồ (cần ≥ 60)');
    await shot('hall');
    // kéo standee t1 ra trước cửa thang máy: báo lỗi, không cho lưu; khôi phục mặc định thì hết
    const wait = await page.evaluate(() => import('/floors/_lib/building.js').then((m) => m.ELEVATOR_WAIT));
    const t1 = await page.$eval('[data-item="frame:t1"]', (el) => ({ x: Number(el.dataset.x), z: Number(el.dataset.z) }));
    const planClient = (x, z) => page.$eval('[data-testid=room-plan]', (svg, a, b) => { const m = svg.getScreenCTM(); return { x: m.a * a + m.e, y: m.d * b + m.f }; }, x, z);
    const pa = await planClient(t1.x, t1.z);
    const pb = await planClient(wait.x, wait.z);
    await page.mouse.move(pa.x, pa.y);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) { await page.mouse.move(pa.x + ((pb.x - pa.x) * i) / 8, pa.y + ((pb.y - pa.y) * i) / 8); await sleep(40); }
    await page.mouse.up();
    await sleep(600);
    const hallErr = await errorsList();
    console.log('standee trước thang máy:', JSON.stringify(hallErr));
    if (!hallErr.includes('Lối trước cửa thang máy bị chắn')) errors.push(`Kéo standee ra trước thang máy mà không báo lỗi: ${JSON.stringify(hallErr)}`);
    await shot('hall-blocked');
    await clickByText('button', 'Khôi phục mặc định');
    await sleep(400);
    if ((await errorsList()).length) errors.push('Khôi phục mặc định sảnh tầng 2 mà vẫn còn lỗi');
    await page.select('#re-piece', 'room:studio');
    await page.waitForSelector('[data-testid=wall-elevation]', { timeout: 60000 });
    await sleep(800);
    const err0 = await errorsList();
    if (err0.length) errors.push(`Studio chưa sửa mà đã có lỗi: ${err0.join('; ')}`);

    // 1. cửa mới ở tường Tây (tường Tây studio xoay 180° nhìn ra sảnh Đông lầu 3)
    await tab('W');
    await clickByText('button', 'Thêm cửa');
    const door = await itemOf('door:cua1');
    console.log('cửa mới:', JSON.stringify(door));
    if (!door) errors.push('Bấm Thêm cửa mà không có cửa cua1');

    // 2. kéo khung f4 (tường Đông) sang phải 0,5 m và lên 0,3 m
    await tab('E');
    const f4a = await itemOf('frame:f4');
    const H = 5.0;
    const client = (s, y) => page.$eval('[data-testid=wall-elevation]', (svg, a, b) => { const m = svg.getScreenCTM(); return { x: m.a * a + m.e, y: m.d * b + m.f }; }, s, H - y);
    const from = await client(f4a.offset, f4a.y);
    const to = await client(f4a.offset + 0.5, f4a.y + 0.3);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    for (let i = 1; i <= 8; i++) { await page.mouse.move(from.x + ((to.x - from.x) * i) / 8, from.y + ((to.y - from.y) * i) / 8); await sleep(40); }
    await page.mouse.up();
    await sleep(300);
    const f4b = await itemOf('frame:f4');
    console.log('khung f4:', JSON.stringify(f4a), '→', JSON.stringify(f4b));
    if (!f4b || !near(f4b.offset, f4a.offset + 0.5, 0.051) || !near(f4b.y, f4a.y + 0.3, 0.051)) errors.push(`Kéo khung f4 không dời đúng: ${JSON.stringify(f4b)}`);
    // phím mũi tên: dời thêm 0,05 m sang phải
    await page.keyboard.press('ArrowRight');
    await sleep(200);
    const f4 = await itemOf('frame:f4');
    if (!near(f4.offset, f4b.offset + 0.05, 0.001)) errors.push(`Mũi tên phải không dời khung 0,05 m: ${JSON.stringify(f4)}`);

    // 3. thêm khung ở tường Bắc
    await tab('N');
    await clickByText('button', 'Thêm khung ảnh');
    const k1 = await itemOf('frame:khung1');
    if (!k1) errors.push('Bấm Thêm khung ảnh mà không có khung khung1');

    // 4. tường Nam (ra hành lang) thành kính
    await tab('S');
    await clickByText('button', 'Tường kính');
    // cửa sau tấm rèm đen ở tường Nam: báo lỗi, không cho lưu; xoá đi thì hết lỗi
    await clickByText('button', 'Thêm cửa');
    await sleep(400);
    const errBehind = await errorsList();
    const saveDisabled = await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.innerText.trim() === 'Lưu nháp')?.disabled);
    console.log('cửa sau rèm:', JSON.stringify(errBehind), 'Lưu nháp tắt:', saveDisabled);
    if (!errBehind.some((m) => m.includes('bị chắn'))) errors.push(`Cửa mở sau tấm rèm không bị báo lỗi: ${JSON.stringify(errBehind)}`);
    if (!saveDisabled) errors.push('Còn lỗi mà nút Lưu nháp vẫn bấm được');
    await shot('blocked');
    await page.keyboard.press('Delete');
    await sleep(400);
    const err1 = await errorsList();
    if (err1.length) errors.push(`Sau khi sửa vẫn còn lỗi: ${err1.join('; ')}`);
    await sleep(1200); // xem thử 3D dựng lại
    await shot('editor');
    await tab('W');
    await shot('editor-west');

    // 5. lưu nháp + xuất bản
    await clickByText('button', 'Lưu nháp');
    await waitText('Đã lưu nháp.');
    await clickByText('button', 'Xuất bản');
    await waitText('Đã xuất bản');
    const pub = await fetchJson('/data/layout.json');
    console.log('roomOverrides.studio đã xuất bản:', JSON.stringify(pub.roomOverrides?.studio));
    if (!pub.roomOverrides?.studio?.doors?.some((d) => d.id === 'cua1')) errors.push('layout.json đã xuất bản thiếu cửa cua1');

    // 6. tour lầu 3 (bản xuất bản)
    const browser = page.browser();
    const tour = async (label) => {
      const t = await browser.newPage();
      await t.setCacheEnabled(false);
      t.on('pageerror', (e) => errors.push(`tour pageerror: ${e.message}`));
      await t.setViewport({ width: 1400, height: 900 });
      await t.goto(`${BASE_URL}/?floor=3&debug=1`, { waitUntil: 'load', timeout: 60000 });
      await waitForCanvas(t);
      const dbg = (fn, ...a) => t.evaluate((f, args) => window.__umtDebug[f](...args), fn, a);
      const info = {
        rooms: await dbg('rooms'),
        f4: await dbg('frameWorld', 'studio', 'f4'),
        khung1: await dbg('frameWorld', 'studio', 'khung1'),
        walls: await dbg('wallKinds', 'studio'),
        walked: null,
      };
      await dbg('setCamera', { dist: 9, pitch: 0.5 });
      if (await dbg('standAtDoor', 'studio', 'cua1', 2.5)) {
        await sleep(800);
        const outside = await dbg('inRoom', 'studio');
        await t.keyboard.down('KeyW');
        await sleep(1800);
        await t.keyboard.up('KeyW');
        await sleep(800);
        info.walked = { outside, inside: await dbg('inRoom', 'studio'), player: await dbg('player') };
      }
      await t.screenshot({ path: path.join(OUT_DIR, `room-editor-tour-${label}.png`) });
      await t.close();
      console.log(`tour ${label}:`, JSON.stringify(info));
      return info;
    };
    const after = await tour('published');
    // studio (xoay 180°, tâm 5.8, 11): khung tường Đông, offset o → z thế giới = 11 − o
    if (!after.rooms.includes('studio')) errors.push('Tour lầu 3 không dựng được studio');
    if (!after.f4 || !near(after.f4.z, 11 - f4.offset) || !near(after.f4.y, f4.y)) errors.push(`Khung f4 trong tour không ở vị trí mới: ${JSON.stringify(after.f4)} (cần z ${11 - f4.offset}, y ${f4.y})`);
    if (!after.khung1) errors.push('Tour không có khung khung1');
    if (after.walls.S !== 'glass') errors.push(`Tường Nam studio trong tour không phải kính: ${JSON.stringify(after.walls)}`);
    if (!after.walked) errors.push('Tour không có cửa cua1 của studio');
    else if (after.walked.outside || !after.walked.inside) errors.push(`Không đi qua được cửa mới vào studio: ${JSON.stringify(after.walked)}`);

    // 7. khôi phục mặc định + xuất bản → như cũ
    await page.bringToFront();
    await clickByText('button', 'Khôi phục mặc định');
    await sleep(400);
    await clickByText('button', 'Lưu nháp');
    await waitText('Đã lưu nháp.');
    await clickByText('button', 'Xuất bản');
    await waitText('Đã xuất bản');
    const back = await tour('restored');
    if (back.walked) errors.push('Sau khi khôi phục, tour vẫn còn cửa cua1');
    if (back.khung1) errors.push('Sau khi khôi phục, tour vẫn còn khung khung1');
    if (!back.f4 || !near(back.f4.z, 11 - f4a.offset) || !near(back.f4.y, f4a.y)) errors.push(`Sau khi khôi phục, khung f4 không về chỗ cũ: ${JSON.stringify(back.f4)}`);
    if (back.walls.S !== 'solid') errors.push('Sau khi khôi phục, tường Nam studio vẫn là kính');
    const endLayout = await fetchJson('/data/layout.json');
    if (endLayout.roomOverrides || JSON.stringify(endLayout.floors) !== JSON.stringify(startLayout.floors)) errors.push('Dữ liệu sau smoke khác lúc bắt đầu');
  },
  // Màn "Sửa phòng" > Nội dung: phòng tuyển sinh – sửa tiêu đề điểm "Bàn tư vấn", ẩn điểm "Tháp gấu", sửa tiêu đề bảng
  // hành trình + ô 1 vòng quay → lưu nháp, xuất bản → tour tầng 1 thấy chữ mới (debug hook points / texts). Rồi khôi phục
  // mặc định + xuất bản → như cũ (dữ liệu để lại như lúc bắt đầu).
  async 'room-content'(page, shot, errors) {
    if (!ADMIN_PASSWORD) { errors.push('Thiếu ADMIN_PASSWORD'); return; }
    const waitText = (needle, timeout = 30000) => page.waitForFunction((n) => document.body.innerText.includes(n), { timeout }, needle);
    const clickByText = async (selector, label) => {
      const h = await page.evaluateHandle((sel, l) => [...document.querySelectorAll(sel)].find((b) => b.innerText.trim() === l), selector, label);
      const el = h.asElement();
      if (!el) throw new Error(`Không thấy nút "${label}"`);
      await el.click();
      await sleep(250);
    };
    const fetchJson = (u) => page.evaluate((x) => fetch(x, { cache: 'no-store' }).then((r) => r.json()), u);
    const errorsList = () => page.$$eval('[data-testid=room-errors] li', (els) => els.map((e) => e.innerText));
    const fill = async (selector, value) => {
      await page.click(selector);
      await page.keyboard.down('Control');
      await page.keyboard.press('KeyA');
      await page.keyboard.up('Control');
      await page.keyboard.press('Backspace');
      await page.keyboard.type(value);
      await sleep(150);
    };
    const textInput = (key) => `[data-text-key="${key}"] input, [data-text-key="${key}"] textarea`;
    const NEW_TITLE = 'Bàn Tư Vấn Tuyển Sinh 2027';
    const NEW_BOARD = 'MÙA TUYỂN SINH 2027';
    const NEW_WHEEL = 'GẤU 2027';

    await page.goto(`${BASE_URL}/admin`, { waitUntil: 'load', timeout: 60000 });
    await adminLogin(page);
    await page.waitForSelector('nav', { timeout: 30000 });
    const startLayout = await fetchJson('/data/layout.json');
    if (startLayout.roomOverrides) errors.push('Dữ liệu ban đầu đã có roomOverrides – smoke cần dữ liệu sạch');
    await clickByText('nav button', 'Sửa phòng');
    await page.waitForSelector('#re-piece', { timeout: 60000 });
    await page.select('#re-piece', 'room:admissions');
    await page.waitForSelector('[data-testid=wall-elevation]', { timeout: 60000 });
    await page.click('[role=tab][data-mode=content]');
    await page.waitForSelector('[data-testid=room-content]', { timeout: 10000 });
    const pointCount = await page.$$eval('[data-point]', (els) => els.length);
    const textCount = await page.$$eval('[data-text-key]', (els) => els.length);
    console.log(`điểm: ${pointCount}, chữ: ${textCount}`);
    if (pointCount < 3) errors.push(`Mục Nội dung chỉ có ${pointCount} điểm`);
    if (textCount < 10) errors.push(`Mục Nội dung chỉ có ${textCount} chữ`);

    // 1. sửa tiêu đề điểm "Bàn tư vấn"
    await page.click('[data-point="adm-consult-table"]');
    await page.waitForSelector('#rc-title');
    const oldTitle = await page.$eval('#rc-title', (el) => el.value);
    await fill('#rc-title', NEW_TITLE);
    // 2. ẩn điểm "Tháp gấu"
    await page.click('[data-point="adm-bear-tree"]');
    await page.waitForSelector('#rc-hidden');
    const bearTitle = await page.$eval('#rc-title', (el) => el.value);
    await page.click('#rc-hidden');
    await sleep(200);
    // 3. chữ vẽ: tiêu đề bảng hành trình, ô 1 vòng quay
    await fill(textInput('board.title'), NEW_BOARD);
    await fill(textInput('wheel.1'), NEW_WHEEL);
    const counter = await page.$eval('[data-text-key="board.title"]', (el) => el.innerText);
    if (!counter.includes(`${NEW_BOARD.length}/60`)) errors.push(`Không thấy bộ đếm ký tự ${NEW_BOARD.length}/60`);
    await page.click('[data-point="adm-consult-table"]'); // quay lại điểm đã sửa: preview đưa camera tới điểm
    await sleep(1800);
    const err1 = await errorsList();
    if (err1.length) errors.push(`Sửa nội dung mà có lỗi: ${err1.join('; ')}`);
    await shot('editor');
    await page.evaluate(() => document.querySelector('[data-text-key="board.title"]')?.scrollIntoView({ block: 'center' }));
    await sleep(300);
    await shot('editor-texts');

    // 4. lưu nháp + xuất bản
    await clickByText('button', 'Lưu nháp');
    await waitText('Đã lưu nháp.');
    await clickByText('button', 'Xuất bản');
    await waitText('Đã xuất bản');
    const pub = await fetchJson('/data/layout.json');
    const ov = pub.roomOverrides?.admissions;
    console.log('roomOverrides.admissions đã xuất bản:', JSON.stringify(ov));
    if (ov?.points?.['adm-consult-table']?.title !== NEW_TITLE) errors.push('layout.json thiếu tiêu đề điểm đã sửa');
    if (ov?.points?.['adm-bear-tree']?.hidden !== true) errors.push('layout.json thiếu điểm ẩn');
    if (ov?.texts?.['board.title'] !== NEW_BOARD || ov?.texts?.['wheel.1'] !== NEW_WHEEL) errors.push('layout.json thiếu chữ vẽ đã sửa');

    // 5. tour tầng 1 (bản xuất bản)
    const browser = page.browser();
    const tour = async (label) => {
      const t = await browser.newPage();
      await t.setCacheEnabled(false);
      t.on('pageerror', (e) => errors.push(`tour pageerror: ${e.message}`));
      await t.setViewport({ width: 1400, height: 900 });
      await t.goto(`${BASE_URL}/?floor=1&debug=1`, { waitUntil: 'load', timeout: 60000 });
      await waitForCanvas(t);
      const dbg = (fn, ...a) => t.evaluate((f, args) => window.__umtDebug[f](...args), fn, a);
      const titles = (await dbg('points')).map((p) => p.title);
      const texts = await dbg('texts', 'admissions');
      // góc nhìn thứ nhất, đứng trong phòng nhìn sang Tây vào bảng hành trình (z 1,35) và vòng quay (z 0,15)
      const pl = await dbg('room', 'admissions');
      const th = (-pl.rot * Math.PI) / 180;
      const W = (x, z) => [pl.x + x * Math.cos(th) + z * Math.sin(th), pl.z - x * Math.sin(th) + z * Math.cos(th)];
      const [sx, sz] = W(-2.7, 0.8);
      const [bx, bz] = W(-5.05, 0.8);
      if ((await dbg('view')).mode !== 'first') await t.keyboard.press('KeyV');
      await dbg('place', sx, sz, Math.atan2(bx - sx, bz - sz));
      await sleep(2000);
      await t.screenshot({ path: path.join(OUT_DIR, `room-content-tour-${label}.png`) });
      await t.close();
      const info = { hasNewTitle: titles.includes(NEW_TITLE), hasOldTitle: titles.includes(oldTitle), hasBear: titles.includes(bearTitle), board: texts?.['board.title'], wheel1: texts?.['wheel.1'] };
      console.log(`tour ${label}:`, JSON.stringify(info));
      return info;
    };
    const after = await tour('published');
    if (!after.hasNewTitle || after.hasOldTitle) errors.push(`Tour không hiện tiêu đề điểm mới: ${JSON.stringify(after)}`);
    if (after.hasBear) errors.push('Tour vẫn hiện điểm đã ẩn');
    if (after.board !== NEW_BOARD || after.wheel1 !== NEW_WHEEL) errors.push(`Tour không vẽ chữ mới: ${JSON.stringify(after)}`);

    // 6. khôi phục mặc định + xuất bản → như cũ
    await page.bringToFront();
    await clickByText('button', 'Khôi phục mặc định');
    await sleep(400);
    const boardBack = await page.$eval(textInput('board.title'), (el) => el.value);
    if (boardBack !== 'HÀNH TRÌNH TÂN SINH VIÊN UMT') errors.push(`Khôi phục mặc định mà ô chữ vẫn là "${boardBack}"`);
    await clickByText('button', 'Lưu nháp');
    await waitText('Đã lưu nháp.');
    await clickByText('button', 'Xuất bản');
    await waitText('Đã xuất bản');
    const back = await tour('restored');
    if (back.hasNewTitle || !back.hasOldTitle || !back.hasBear) errors.push(`Sau khi khôi phục, điểm chưa về như cũ: ${JSON.stringify(back)}`);
    if (back.board !== 'HÀNH TRÌNH TÂN SINH VIÊN UMT' || back.wheel1 !== 'GẤU UMT') errors.push(`Sau khi khôi phục, chữ chưa về như cũ: ${JSON.stringify(back)}`);
    const endLayout = await fetchJson('/data/layout.json');
    if (endLayout.roomOverrides || JSON.stringify(endLayout.floors) !== JSON.stringify(startLayout.floors)) errors.push('Dữ liệu sau smoke khác lúc bắt đầu');
  },
  // Bảng thông số khung hình: ?fps=1 bật, phím F bật/tắt, nhớ lần sau, mục trong menu.
  async perf(page, shot, errors) {
    const overlay = '[data-testid=perf-overlay]';
    const visible = async () => !!(await page.$(overlay));
    const num = (key) => page.$eval(`${overlay} [data-perf=${key}]`, (el) => parseFloat(el.textContent));
    await page.goto(`${BASE_URL}/?debug=1&fps=1`, { waitUntil: 'load', timeout: 60000 });
    await waitForCanvas(page);
    await sleep(1500);
    if (!(await visible())) { errors.push('?fps=1 mà không thấy bảng thông số'); return; }
    const fps = await num('fps'); const calls = await num('calls'); const tris = await num('tris');
    console.log(`fps=${fps} avg=${await num('avg')} worst=${await num('worst')} calls=${calls} tris=${tris} geo=${await num('geo')} tex=${await num('tex')}`);
    if (!(fps > 0)) errors.push(`FPS không phải số dương: ${fps}`);
    if (!(calls > 0)) errors.push(`Draw calls không phải số dương: ${calls}`);
    const floor = await page.$eval(`${overlay} [data-perf=floor]`, (el) => el.textContent);
    const want = await page.$eval('[data-floor-id]', (el) => el.dataset.floorId);
    if (floor !== want) errors.push(`Tầng trên bảng "${floor}" khác tầng đang đứng "${want}"`);
    if ((await page.$eval(overlay, (el) => getComputedStyle(el).pointerEvents)) !== 'none') errors.push('Bảng thông số chặn chuột');
    await shot('overlay');
    await page.screenshot({ path: path.join(OUT_DIR, 'perf-overlay.png') });
    await page.keyboard.press('KeyF');
    await sleep(300);
    if (await visible()) errors.push('Bấm F mà bảng không ẩn');
    await page.keyboard.press('KeyF');
    await sleep(300);
    if (!(await visible())) errors.push('Bấm F lần nữa mà bảng không hiện');
    await page.keyboard.press('KeyF');
    await sleep(300);
    if (await visible()) errors.push('Bấm F lần ba mà bảng không ẩn');
    await page.goto(`${BASE_URL}/?debug=1`, { waitUntil: 'load', timeout: 60000 });
    await waitForCanvas(page);
    if (await visible()) errors.push('Đã tắt ở lần trước mà tải lại vẫn hiện');
    await page.keyboard.press('KeyF');
    await sleep(300);
    await page.goto(`${BASE_URL}/?debug=1`, { waitUntil: 'load', timeout: 60000 });
    await waitForCanvas(page);
    if (!(await visible())) errors.push('Bật ở lần trước mà tải lại (không có ?fps) không còn nhớ');
    // Mục trong menu
    await page.click('button[aria-label=Menu]');
    await page.waitForSelector('[data-testid=perf-toggle]', { timeout: 5000 });
    const label = await page.$eval('[data-testid=perf-toggle]', (el) => el.textContent.trim());
    if (label !== 'Ẩn thông số khung hình') errors.push(`Nhãn menu khi đang hiện: "${label}"`);
    await page.click('[data-testid=perf-toggle]');
    await sleep(300);
    if (await visible()) errors.push('Mục menu không ẩn được bảng');
    await page.click('button[aria-label=Menu]');
    await page.waitForSelector('[data-testid=perf-toggle]', { timeout: 5000 });
    const label2 = await page.$eval('[data-testid=perf-toggle]', (el) => el.textContent.trim());
    if (label2 !== 'Hiện thông số khung hình') errors.push(`Nhãn menu khi đang ẩn: "${label2}"`);
  },

  // Chọn nhân vật: lần đầu được hỏi, đổi nhân vật ngay trên cảnh, lần sau nhớ lựa chọn.
  async character(page, shot, errors, logs) {
    const picker = '[data-testid=character-picker]';
    const pressed = () => page.$eval(`${picker} [aria-pressed=true]`, (el) => el.dataset.characterId);
    const pick = async (id) => {
      await page.click(`${picker} [data-character-id=${id}]`);
      await page.waitForFunction((sel) => document.querySelector(sel)?.dataset.loading === 'false', { timeout: 90000, polling: 200 }, picker);
      await sleep(2500);
    };
    await page.goto(`${BASE_URL}/?tour=1`, { waitUntil: 'load', timeout: 60000 });
    await waitForCanvas(page);
    if (!(await page.$(picker))) { errors.push('Lần đầu vào không thấy bảng chọn nhân vật'); return; }
    await sleep(3000);
    await shot('first');

    await pick('hip-hop');
    if (await pressed() !== 'hip-hop') errors.push('Bấm Hip Hop mà không được chọn');
    await shot('hiphop');
    await sleep(700);
    await shot('hiphop-later');
    if (logs.some((l) => l.includes('Không tải được nhân vật'))) errors.push(`Tải nhân vật lỗi: ${logs.join(' | ')}`);

    await pick('linh-vat');
    await shot('back-to-mascot');
    await pick('chay-bo');
    if (await pressed() !== 'chay-bo') errors.push('Bấm Chạy bộ mà không được chọn');
    await shot('run-a');
    await sleep(250);
    await shot('run-b');
    if (logs.some((l) => l.includes('Không tải được nhân vật'))) errors.push(`Tải nhân vật lỗi: ${logs.join(' | ')}`);
    await pick('hip-hop');

    await page.click(`${picker} button.bg-primary`);
    await sleep(600);
    if (await page.$(picker)) errors.push('Bấm Đi tham quan mà bảng không đóng');
    await page.keyboard.down('KeyW');
    await sleep(1500);
    await page.keyboard.up('KeyW');
    await sleep(1200);
    await shot('walking');

    await page.reload({ waitUntil: 'load', timeout: 60000 });
    await waitForCanvas(page);
    if (await page.$(picker)) errors.push('Tải lại trang mà vẫn hỏi chọn nhân vật');
    await page.click('button[aria-label="Chọn nhân vật"]');
    await page.waitForSelector(picker);
    if (await pressed() !== 'hip-hop') errors.push('Tải lại trang mà mất lựa chọn Hip Hop');
    await page.keyboard.press('Escape');
    await sleep(300);
    if (await page.$(picker)) errors.push('Esc không đóng bảng chọn nhân vật');
  },

  // Thang máy: tầng 1 → 2 → 3 → 9 bằng phím số trong cabin; shell tầng 2 lỗi 404 thì báo lỗi, vẫn ở tầng 1.
  // Tầng chưa có public/floors/<id>/shell.js thật thì dùng khung thử tests/fixtures/floors/hall-elevator.js.
  // Tầng 3 phải có đủ libhall, winlab, imac, studio; tầng 9 có auditorium, và ngồi được vào ghế xem màn hình lớn.
  async elevator(page, shot, errors, logs) {
    const fixture = readFileSync(path.resolve('tests/fixtures/floors/hall-elevator.js'), 'utf8');
    const site = JSON.parse(readFileSync(path.resolve('storage-seed/data/site.json'), 'utf8'));
    let soon3 = false; // lượt 2: site.json cho tầng 3 'Sắp mở'
    let shell2 = null; // null | '404' | 'hang' (không bao giờ trả lời)
    const thumb = readFileSync(path.resolve('public/panos/coffee/thumb.jpg'));
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      const { pathname } = new URL(req.url());
      // ảnh mẫu gán vào màn hình lớn của hội trường (chỉ trong trình duyệt kiểm tra, không ghi vào storage)
      const json = (body) => req.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
      if (pathname === '/data/exhibits.json') return json({ revision: 1, frames: { auditorium: { screen: { imageId: 'man-hinh', focusX: 0.5, focusY: 0.5 } } } });
      if (pathname === '/data/images.json') {
        return json({ revision: 1, items: { 'man-hinh': { title: 'Lễ tốt nghiệp 2025', caption: '', credit: '', achievement: '', w: 1600, h: 900, createdAt: '2026-01-01T00:00:00Z' } } });
      }
      if (pathname.startsWith('/uploads/')) return req.respond({ status: 200, contentType: 'image/jpeg', body: thumb });
      // lượt 2: tầng 3 'Sắp mở' – không bấm được
      if (soon3 && pathname === '/data/site.json') {
        const body = { ...site, floors: site.floors.map((f) => (f.id === '3' ? { ...f, status: 'soon' } : f)) };
        return req.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
      }
      const m = pathname.match(/^\/floors\/([^/]+)\/shell\.js$/);
      if (m && m[1] === '2' && shell2 === '404') return req.respond({ status: 404, contentType: 'text/plain', body: 'Not found' });
      if (m && m[1] === '2' && shell2 === 'hang') return undefined; // treo: không respond / continue
      if (m && ['2', '3', '9'].includes(m[1]) && !existsSync(path.resolve('public/floors', m[1], 'shell.js'))) {
        return req.respond({ status: 200, contentType: 'text/javascript; charset=utf-8', body: fixture });
      }
      return req.continue();
    });
    const player = () => page.evaluate(() => window.__umtDebug?.player());
    const floorNow = () => page.$eval('[data-floor-id]', (el) => el.dataset.floorId);
    const expectRooms = async (floor, ids) => {
      const have = await page.evaluate(() => window.__umtDebug.rooms());
      const missing = ids.filter((id) => !have.includes(id));
      console.log(`phòng tầng ${floor}: ${have.join(', ')}`);
      if (missing.length) errors.push(`Tầng ${floor} không dựng được phòng: ${missing.join(', ')}`);
    };
    // Ghế hội trường: đứng ở lối đi → "Ngồi xuống" → E: camera ở tầm mắt người ngồi (mặt bậc + 1,15 m), nhìn vào màn
    // hình lớn (khung 'screen'), nhân vật ẩn → E: đứng dậy ở lối đi. Phím di chuyển cũng làm đứng dậy.
    const sitInAuditorium = async () => {
      const seats = await page.evaluate(() => window.__umtDebug.seats());
      console.log(`ghế: ${seats.length}`);
      if (seats.length < 12) errors.push(`Hội trường chỉ có ${seats.length} ghế ngồi được`);
      const id = 'h4-T-bien';
      const seat = seats.find((q) => q.id === id);
      if (!seat) { errors.push(`Không có ghế ${id}`); return; }
      const view = () => page.evaluate(() => window.__umtDebug.view());
      const sit = async () => {
        await page.evaluate((i) => window.__umtDebug.standAtSeat(i), id);
        await sleep(800);
        const prompt = await page.$eval('[data-testid=seat-prompt]', (el) => el.innerText).catch(() => null);
        if (!prompt?.includes('Ngồi xuống')) errors.push(`Đứng cạnh ghế ${id} mà không thấy "Ngồi xuống" (${prompt})`);
        await page.keyboard.press('KeyE');
        await sleep(800);
      };
      await sit();
      await shot('seated');
      const v = await view();
      const scr = await page.evaluate(() => window.__umtDebug.frameWorld('auditorium', 'screen'));
      const to = { x: scr.x - v.cam.x, y: scr.y - v.cam.y, z: scr.z - v.cam.z };
      const len = Math.hypot(to.x, to.y, to.z);
      const angle = (Math.acos((to.x * v.dir.x + to.y * v.dir.y + to.z * v.dir.z) / len) * 180) / Math.PI;
      console.log(`ngồi: ${JSON.stringify(v)} – lệch so với tâm màn ${angle.toFixed(1)}°`);
      if (v.seated !== id) errors.push(`Nhấn E cạnh ghế mà không ngồi (${v.seated})`);
      if (Math.abs(v.cam.y - (seat.y + 1.15)) > 0.05) errors.push(`Camera khi ngồi cao ${v.cam.y.toFixed(2)} m, cần ${(seat.y + 1.15).toFixed(2)} m`);
      if (Math.hypot(v.cam.x - seat.x, v.cam.z - seat.z) > 0.05) errors.push('Camera khi ngồi không ở chỗ ghế');
      if (angle > 10) errors.push(`Ngồi mà không nhìn vào màn hình lớn (lệch ${angle.toFixed(1)}°)`);
      if (v.playerVisible) errors.push('Ngồi mà nhân vật vẫn hiện, che màn hình');
      if (v.markersVisible) errors.push('Ngồi mà quả cầu / tên điểm thông tin vẫn hiện, che màn hình');
      if (!(await page.$('[data-testid=stand-up]'))) errors.push('Đang ngồi mà không thấy nút "Đứng lên"');
      await page.keyboard.press('KeyE');
      await sleep(800);
      const up = await view();
      const p = await player();
      if (up.seated) errors.push('Nhấn E lần nữa mà vẫn ngồi');
      if (!up.playerVisible) errors.push('Đứng dậy mà nhân vật vẫn ẩn');
      if (Math.hypot(p.x - seat.standX, p.z - seat.standZ) > 0.3) errors.push(`Đứng dậy không ở lối đi cạnh ghế: ${JSON.stringify(p)}`);
      if (up.cam.y < seat.y + 1.5) errors.push(`Đứng dậy mà camera chưa về góc nhìn thứ ba (cao ${up.cam.y.toFixed(2)} m)`);
      await shot('stood-up');
      // phím di chuyển cũng đứng dậy
      await sit();
      if ((await view()).seated !== id) errors.push('Ngồi lại lần hai không được');
      await page.keyboard.press('KeyW');
      await sleep(500);
      if ((await view()).seated) errors.push('Nhấn W mà không đứng dậy');
      // Đang ngồi mà mở bảng chọn nhân vật: đứng dậy trước (thấy nhân vật), Esc đóng bảng, vẫn đứng
      await sit();
      await page.click('button[aria-label="Chọn nhân vật"]');
      await sleep(800);
      const pick = await view();
      if (!(await page.$('[data-testid=character-picker]'))) errors.push('Đang ngồi bấm Chọn nhân vật mà không mở bảng');
      if (pick.seated || !pick.playerVisible) errors.push(`Mở bảng chọn nhân vật khi đang ngồi mà không đứng dậy: ${JSON.stringify(pick)}`);
      await shot('seated-picker');
      await page.keyboard.press('Escape');
      await sleep(500);
      if (await page.$('[data-testid=character-picker]')) errors.push('Esc không đóng bảng chọn nhân vật');
      if ((await view()).seated) errors.push('Đóng bảng chọn nhân vật mà lại ngồi');
      // Màn hình lớn đã gán ảnh: đứng ở chỗ xem trước sân khấu thì có gợi ý E, nhấn E mở bảng ảnh
      await page.evaluate(() => window.__umtDebug.standBeforeFrame('auditorium', 'screen'));
      await sleep(2500);
      await shot('screen-image');
      await page.keyboard.press('KeyE');
      await sleep(800);
      const panel = await page.$eval('[data-testid=exhibit-panel]', (el) => el.innerText).catch(() => null);
      console.log(`màn hình: ${JSON.stringify(panel)}`);
      if (!panel?.includes('Lễ tốt nghiệp 2025')) errors.push('Màn hình lớn đã gán ảnh mà nhấn E không mở bảng ảnh');
      await page.keyboard.press('Escape');
      await sleep(300);
    };
    // Tầng 3: cửa của 4 phòng mở ra hành lang giữa – đứng ngoài từng cửa chụp ảnh, rồi đi bộ (W) qua cửa vào studio.
    const floor3Doors = async () => {
      // đứng giữa hành lang (cách cửa 2 m), camera nhìn chếch từ trên cao để thấy cửa qua tường phòng đối diện
      await page.evaluate(() => window.__umtDebug.setCamera({ dist: 14, pitch: 1.15 }));
      for (const id of ['libhall', 'winlab', 'imac', 'studio']) {
        if (!(await page.evaluate((r) => window.__umtDebug.standAtDoor(r, 'main', 2), id))) { errors.push(`Không đứng được trước cửa ${id}.main`); continue; }
        await sleep(1500);
        await shot(`floor-3-door-${id}`);
      }
      await page.evaluate(() => window.__umtDebug.setCamera({ dist: 9, pitch: 0.5 }));
      await page.evaluate(() => window.__umtDebug.standAtDoor('studio', 'main', 2.5));
      await sleep(800);
      if (await page.evaluate(() => window.__umtDebug.inRoom('studio'))) errors.push('Đứng ngoài cửa studio mà đã ở trong phòng');
      await page.keyboard.down('KeyW');
      await sleep(1600);
      await page.keyboard.up('KeyW');
      await sleep(800);
      const p = await player();
      console.log(`đi qua cửa studio: ${JSON.stringify(p)}`);
      if (!(await page.evaluate(() => window.__umtDebug.inRoom('studio')))) errors.push(`Đi thẳng qua cửa studio mà không vào được phòng: ${JSON.stringify(p)}`);
      await shot('floor-3-in-studio');
    };
    // Tầng 9: mặt cắt hội trường theo trần của chính nó (6 m), không cắt màn LED / giàn đèn; zoom ra xa (camera trên
    // trần) thì chỉ mất trần. Khung tầng (4,5 m) vẫn cắt khi camera cao hơn.
    const auditoriumCut = async () => {
      const dbg = (fn, ...a) => page.evaluate((f, args) => window.__umtDebug[f](...args), fn, a);
      await dbg('standBeforeFrame', 'auditorium', 'screen');
      await sleep(2500);
      const top = await dbg('topOf', 'auditorium', 'frame:screen');
      const check = async (label) => {
        const cuts = await dbg('cuts');
        const v = await dbg('view');
        const clip = await dbg('clipOf', 'auditorium', 'frame:screen');
        const aud = cuts.find((c) => c.key === 'auditorium');
        console.log(`hội trường ${label}: camera y ${v.cam.y.toFixed(2)}, mặt cắt ${JSON.stringify(cuts)}, màn LED đỉnh ${top?.toFixed(2)} cắt ở ${clip}`);
        if (!aud) { errors.push('Hội trường không có mặt cắt riêng'); return; }
        if (clip == null || top == null || clip < top) errors.push(`${label}: màn LED (đỉnh ${top}) bị cắt ở ${clip}`);
        if (aud.height < 4.7 || aud.height >= 5.0) errors.push(`${label}: mặt cắt hội trường ở ${aud.height}, cần ngay dưới trần 5 m`);
        if (v.cam.y >= 4.65) errors.push(`${label}: camera góc ba vượt trần an toàn (${v.cam.y.toFixed(2)} m)`);
        if (aud.constant < 1e5) errors.push(`${label}: hội trường vẫn cắt trần ở ${aud.constant} (Phương án A phải giữ NO_CUT)`);
        const sh = cuts.find((c) => c.key === 'shell');
        if (!sh || sh.constant < 1e5) errors.push(`${label}: khung tầng vẫn cắt trần: ${JSON.stringify(sh)}`);
      };
      await check('góc nhìn mặc định');
      await shot('auditorium-default');
      await dbg('setCamera', { dist: 22, pitch: 0.9 });
      await sleep(2500);
      await check('zoom ra xa');
      await shot('auditorium-zoomed-out');
      await dbg('setCamera', { dist: 6.8, pitch: 0.28 });
      await sleep(1500);
    };
    const enterCabin = async () => {
      if (!(await page.evaluate(() => window.__umtDebug?.standAtElevator()))) { errors.push('Tầng không có thang máy'); return false; }
      await waitDoorOpen(); // cửa tự mở khi đứng trước cửa
      if ((await player()).elevator !== 'open') errors.push(`Đứng trước cửa mà cửa chưa mở (${(await player()).elevator})`);
      await page.keyboard.down('KeyW');
      await sleep(1300);
      await page.keyboard.up('KeyW');
      await sleep(500);
      const p = await player();
      if (!p.inCabin) { errors.push(`Không bước vào được cabin: ${JSON.stringify(p)}`); return false; }
      if (!(await page.$('[data-testid=elevator-panel]'))) { errors.push('Vào cabin mà không thấy bảng chọn tầng'); return false; }
      return true;
    };
    // Chrome kiểm tra (swiftshader) chỉ ~12 khung/giây, vòng lặp tour giới hạn dt 0,05 s nên hoạt cảnh chạy chậm hơn
    // đồng hồ thật: chờ cửa mở (tối đa 6 s) thay vì ngủ cố định.
    const waitDoorOpen = async () => {
      await sleep(1000);
      await page.waitForFunction(() => window.__umtDebug?.player()?.elevator === 'open', { timeout: 6000, polling: 200 }).catch(() => {});
      await sleep(300);
    };
    const ride = async (key) => {
      const from = await floorNow();
      await page.keyboard.press(key);
      try {
        await page.waitForFunction((id) => document.querySelector('[data-floor-id]')?.dataset.floorId === id, { timeout: 30000, polling: 200 }, key);
      } catch {
        errors.push(`Nhấn ${key} ở tầng ${from} mà không tới tầng ${key}`);
        return false;
      }
      await waitDoorOpen(); // cửa mở ở tầng mới
      const p = await player();
      console.log(`tầng ${from} -> ${key}: ${JSON.stringify(p)}`);
      if (p.floorId !== key) errors.push(`Đang ở tầng ${p.floorId}, cần ${key}`);
      if (!p.inCabin) errors.push(`Tới tầng ${key} mà không đứng trong cabin`);
      if (p.elevator !== 'open') errors.push(`Tới tầng ${key} mà cửa chưa mở (${p.elevator})`);
      await shot(`floor-${key}`);
      return true;
    };

    await page.goto(`${BASE_URL}/?debug=1`, { waitUntil: 'load', timeout: 60000 });
    await waitForCanvas(page);
    if (await floorNow() !== '1') errors.push(`Bắt đầu ở tầng ${await floorNow()}, cần tầng 1`);
    if (!(await enterCabin())) return;
    await shot('cabin-1');
    const lit = await page.$eval('[data-testid=elevator-panel] [aria-pressed=true]', (el) => el.dataset.floorButton).catch(() => null);
    if (lit !== '1') errors.push(`Nút tầng hiện tại không sáng (đang sáng: ${lit})`);
    if (!(await ride('2'))) return;
    if (!(await ride('3'))) return;
    await expectRooms('3', ['libhall', 'winlab', 'imac', 'studio']);
    await floor3Doors();
    if (!(await enterCabin())) return;
    if (!(await ride('9'))) return;
    await expectRooms('9', ['auditorium']);
    await auditoriumCut();
    await sitInAuditorium();

    // MAP VIEW tầng 9 (sa bàn lau_9.jpg, kèm đường walkable), bấm tab Tầng 1 → đi thang máy về tầng 1
    await page.click('button ::-p-text(MAP VIEW)');
    await sleep(800);
    await shot('map-9');
    const tabs = await page.$$eval('[data-floor-tab]', (els) => els.map((e) => `${e.dataset.floorTab}:${e.getAttribute('aria-selected')}`));
    if (tabs.join(' ') !== '1:false 2:false 3:false 9:true') errors.push(`Tab tầng sai: ${tabs.join(' ')}`);
    const mapImg = await page.$eval('img[alt^="Sơ đồ"]', (el) => el.getAttribute('src')).catch(() => null);
    if (mapImg !== '/panos/lau_9.jpg') errors.push(`Bản đồ tầng 9 không hiện sa bàn lau_9.jpg (${mapImg})`);
    if (!(await page.$('svg polygon'))) errors.push('Bản đồ tầng 9 không vẽ hội trường / thang máy');
    await page.click('[data-floor-tab="1"]');
    try {
      await page.waitForFunction(() => document.querySelector('[data-floor-id]')?.dataset.floorId === '1', { timeout: 30000, polling: 200 });
      await waitDoorOpen();
      const p = await player();
      console.log(`tab Tầng 1: ${JSON.stringify(p)}`);
      if (!p.inCabin || p.elevator !== 'open') errors.push(`Đi bằng tab bản đồ mà không đứng trong cabin mở cửa: ${JSON.stringify(p)}`);
    } catch {
      errors.push('Bấm tab Tầng 1 trên bản đồ mà không về tầng 1');
    }
    const fatal = logs.filter((l) => l.includes('Không tải được tầng'));
    if (fatal.length) errors.push(`Lỗi tải tầng: ${fatal.join(' | ')}`);

    // Review Focus 3: tầng mới tải lỗi trong lúc đang ở thang máy → cửa mở lại ở tầng cũ, không bị kẹt.
    soon3 = true;
    shell2 = '404';
    // trình duyệt nhớ module đã import → mở lại trang để import lại; loadTimeout ngắn cho bước "tải treo"
    await page.goto(`${BASE_URL}/?debug=1&loadTimeout=4000`, { waitUntil: 'load', timeout: 60000 });
    await waitForCanvas(page);
    if (await floorNow() !== '1') { errors.push('Tải lại trang mà không về tầng 1'); return; }
    if (!(await enterCabin())) return;
    const soon = await page.$eval('[data-floor-button="3"]', (b) => ({ disabled: b.disabled, text: b.parentElement.innerText }));
    if (!soon.disabled || !soon.text.includes('Sắp mở')) errors.push(`Tầng 3 'soon' vẫn bấm được: ${JSON.stringify(soon)}`);
    await page.keyboard.press('3');
    await sleep(1500);
    if ((await player()).elevator !== 'open' || await floorNow() !== '1') errors.push('Nhấn 3 (Sắp mở) mà thang máy vẫn chạy');
    await page.keyboard.press('2');
    try {
      await page.waitForFunction(() => document.querySelector('[data-testid=floor-error]')?.innerText.includes('Không tải được tầng, thử lại'), { timeout: 20000, polling: 200 });
    } catch {
      errors.push('Shell tầng 2 lỗi 404 mà không thấy "Không tải được tầng, thử lại"');
    }
    await sleep(1500);
    await shot('load-failed');
    const p = await player();
    console.log(`sau lỗi: ${JSON.stringify(p)}`);
    if (await floorNow() !== '1' || p.floorId !== '1') errors.push(`Tải lỗi mà không còn ở tầng 1 (${p.floorId})`);
    if (p.elevator !== 'open') errors.push(`Tải lỗi mà cửa không mở lại (${p.elevator})`);
    // không bị kẹt: bước ra khỏi cabin được
    await page.keyboard.down('KeyS');
    await sleep(1500);
    await page.keyboard.up('KeyS');
    await sleep(300);
    if ((await player()).inCabin) errors.push('Tải lỗi xong mà không bước ra khỏi cabin được');
    await shot('walked-out');

    // Tải treo (không bao giờ trả lời): quá giờ thì cũng báo lỗi, cửa mở lại, vẫn ở tầng 1
    shell2 = 'hang';
    if (!(await enterCabin())) return;
    const t0 = Date.now();
    await page.keyboard.press('2');
    await sleep(600);
    if (await page.$('[data-testid=floor-error]')) errors.push('Bấm 2 lần nữa mà thông báo lỗi cũ chưa tắt');
    try {
      await page.waitForFunction(() => document.querySelector('[data-testid=floor-error]')?.innerText.includes('Không tải được tầng, thử lại'), { timeout: 20000, polling: 200 });
    } catch {
      errors.push('Shell tầng 2 treo mà không thấy "Không tải được tầng, thử lại" (người xem kẹt trong cabin)');
    }
    console.log(`tải treo báo lỗi sau ${Date.now() - t0} ms`);
    await sleep(1500);
    const ph = await player();
    console.log(`sau treo: ${JSON.stringify(ph)}`);
    if (ph.floorId !== '1' || ph.elevator !== 'open' || !ph.inCabin) errors.push(`Tải treo: cần ở tầng 1, cửa mở, trong cabin: ${JSON.stringify(ph)}`);
    await shot('load-hang');

    // Thử lại khi mạng đã ổn: nhấn 2 → tới tầng 2 (không dính lần import lỗi / treo trước)
    shell2 = null;
    await ride('2');
  },

  async floor1(page, shot, errors, logs) {
    await page.goto(`${BASE_URL}/?debug=1`, { waitUntil: 'load', timeout: 60000 });
    await waitForCanvas(page);
    await shot('start');

    await page.keyboard.down('KeyW');
    await sleep(2000);
    await page.keyboard.up('KeyW');
    await sleep(400);
    await shot('walked');

    const opened = await page.evaluate(() => {
      const btn = [...document.querySelectorAll('button')].find((b) => /MAP VIEW/.test(b.innerText));
      if (!btn) return false;
      btn.click();
      return true;
    });
    if (!opened) errors.push('Không thấy nút MAP VIEW');
    await sleep(1200);
    await shot('map');

    const pins = await page.$$eval('button.group.absolute.w-0.h-0', (els) => els.length);
    if (pins === 0) errors.push('Bản đồ không có ghim điểm tham quan');
    console.log(`pins: ${pins}`);

    await page.keyboard.press('Escape');
    await sleep(300);

    // Dịch chuyển vào Coffee: camera mặc định cao hơn trần nên phần trên phải bị cắt, thấy rõ nhân vật
    await page.evaluate(() => document.querySelector('button[aria-label=Menu]').click());
    await sleep(300);
    const inCoffee = await page.evaluate(() => {
      const b = [...document.querySelectorAll('.z-30 button')].find((x) => /Khu Coffee/.test(x.innerText));
      if (!b) return false;
      b.click();
      return true;
    });
    if (!inCoffee) errors.push('Menu không có Khu Coffee');
    await sleep(1200);
    await page.keyboard.press('Escape');
    await sleep(2000);
    await shot('inside-coffee');
    // Phương án A: mọi tầng & phòng chuẩn 5 m khép kín, camera góc ba luôn ở dưới trần (<= 4,55 m) và không cắt trần (NO_CUT)
    const cuts = await page.evaluate(() => window.__umtDebug.cuts());
    const cam = (await page.evaluate(() => window.__umtDebug.view())).cam;
    console.log(`camera y ${cam.y.toFixed(2)}, mặt cắt: ${JSON.stringify(cuts)}`);
    if (cam.y >= 4.65) errors.push(`Camera góc nhìn mặc định cao ${cam.y.toFixed(2)} m, vượt giới hạn dưới trần 5 m`);
    for (const id of ['coffee1', 'library', 'shell']) {
      const c = cuts.find((q) => q.key === id);
      if (!c) errors.push(`Không có mặt cắt cho ${id}`);
      else if (c.height < 4.7 || c.height >= 5.0 || c.constant < 1e5) errors.push(`Góc nhìn trong nhà mà ${id} sai độ cao cắt hoặc vẫn cắt trần: ${JSON.stringify(c)}`);
    }

    const placeholders = logs.filter((l) => l.includes('dùng hộp giữ chỗ'));
    console.log(`phòng giữ chỗ: ${placeholders.length ? placeholders.join(' | ') : '(không)'}`);
    if (placeholders.length) errors.push(`Phòng không nạp được: ${placeholders.join(' | ')}`);
  },

  // Góc nhìn thứ nhất: phím V / nút tròn góc phải đổi góc nhìn; camera ở tầm mắt 1,6 m, nhân vật ẩn, không cắt trần;
  // kéo chuột để nhìn, W đi theo hướng nhìn, đi tới điểm thông tin thì có gợi ý E; V lần nữa về góc nhìn thứ ba;
  // tải lại vẫn nhớ; chọn nhân vật tạm về khung góc ba; tầng 2, hội trường lầu 9 (ngồi / đứng vẫn về góc nhất).
  async firstperson(page, shot, errors) {
    const view = () => page.evaluate(() => window.__umtDebug.view());
    const player = () => page.evaluate(() => window.__umtDebug.player());
    const toggle = '[data-testid=view-toggle]';
    const mode = () => page.$eval(toggle, (el) => el.dataset.view).catch(() => null);
    const label = () => page.$eval(toggle, (el) => el.getAttribute('aria-label')).catch(() => null);
    const checkFirst = async (where) => {
      const v = await view();
      const p = await player();
      const cut = (await page.evaluate(() => window.__umtDebug.cuts())).filter((c) => c.constant < 1e5).map((c) => c.key);
      console.log(`${where}: camera ${JSON.stringify(v.cam)} nhìn ${JSON.stringify(v.look)} near ${v.near}`);
      if (v.mode !== 'first') errors.push(`${where}: chưa ở góc nhìn thứ nhất (${v.mode})`);
      if (Math.abs(v.cam.y - 1.6) > 0.05) errors.push(`${where}: camera cao ${v.cam.y.toFixed(2)} m, cần 1,6 m`);
      if (Math.hypot(v.cam.x - p.x, v.cam.z - p.z) > 0.05) errors.push(`${where}: camera không ở chỗ người chơi`);
      if (v.playerVisible) errors.push(`${where}: góc nhìn thứ nhất mà nhân vật vẫn hiện`);
      if (v.near > 0.1) errors.push(`${where}: near plane ${v.near} quá xa, sát tường sẽ bị cắt`);
      if (cut.length) errors.push(`${where}: góc nhìn thứ nhất mà vẫn cắt trần ${cut.join(', ')}`);
      return v;
    };
    const drag = async (dx, dy) => {
      await page.mouse.move(700, 450);
      await page.mouse.down();
      await page.mouse.move(700 + dx, 450 + dy, { steps: 12 });
      await page.mouse.up();
      await sleep(300);
    };

    // ngước lên ~55° để xem trần, chụp, rồi nhìn ngang lại
    const lookUpShot = async (label) => {
      await drag(0, -190);
      await sleep(400);
      await shot(label);
      await drag(0, 190);
    };

    await page.goto(`${BASE_URL}/?debug=1`, { waitUntil: 'load', timeout: 60000 });
    await waitForCanvas(page);
    if (await mode() !== 'third') errors.push(`Mặc định không phải góc nhìn thứ ba (${await mode()})`);
    if (await label() !== 'Góc nhìn thứ nhất') errors.push(`Nút đổi góc nhìn có nhãn "${await label()}"`);
    await sleep(2000); // camera góc ba lướt tới chỗ đứng yên (khung hình chậm khi chạy headless)
    const third0 = await view();
    const start = await player();
    await page.keyboard.press('KeyV');
    await sleep(600);
    if (await mode() !== 'first') errors.push('Nhấn V mà không sang góc nhìn thứ nhất');
    if (await label() !== 'Góc nhìn thứ ba') errors.push(`Ở góc nhìn thứ nhất nút có nhãn "${await label()}"`);
    await checkFirst('Sảnh lầu 1');
    await shot('floor1-hall');
    await lookUpShot('floor1-hall-look-up');
    // trần tự động tầng 1 (ngoài các phòng): hành lang phụ phía Nam và khu phía Đông
    const f1 = (px, py) => [((px - 850) / 40) * 1.75, ((py - 810) / 40) * 1.75];
    for (const [label, [x, z]] of [['floor1-south', f1(900, 1800)], ['floor1-east', f1(1450, 1100)]]) {
      await page.evaluate((a) => window.__umtDebug.place(a.x, a.z, 0), { x, z });
      await sleep(800);
      await checkFirst(`Tầng 1 ${label}`);
      await lookUpShot(`${label}-look-up`);
    }
    await page.evaluate((a) => window.__umtDebug.place(a.x, a.z, Math.PI / 2), start);
    await sleep(800);

    // kéo ngang → quay; kéo dọc → ngước / cúi; kéo ngắn rồi thả vẫn là click (không quay)
    const v0 = await view();
    await drag(120, 0);
    const v1 = await view();
    console.log(`kéo ngang: yaw ${v0.look.yaw.toFixed(3)} → ${v1.look.yaw.toFixed(3)}`);
    if (Math.abs(v1.look.yaw - v0.look.yaw) < 0.3) errors.push(`Kéo chuột ngang mà góc nhìn gần như không quay (${v0.look.yaw} → ${v1.look.yaw})`);
    if (Math.abs(v1.look.pitch - v0.look.pitch) > 0.01) errors.push('Kéo ngang mà góc ngước đổi');
    await drag(0, -80);
    const v2 = await view();
    if (!(v2.look.pitch > 0.2)) errors.push(`Kéo lên mà không ngước lên (pitch ${v2.look.pitch})`);
    if (!(v2.dir.y > 0.2)) errors.push(`Kéo lên mà camera không nhìn lên (dir.y ${v2.dir.y})`);
    await shot('look-up');
    await drag(0, -2000);
    const v3 = await view();
    if (v3.look.pitch > (80 * Math.PI) / 180 + 1e-6) errors.push(`Ngước quá 80° (${v3.look.pitch})`);
    await drag(0, 2000 + 80 + 400);
    const v4 = await view();
    if (v4.look.pitch < -(80 * Math.PI) / 180 - 1e-6) errors.push(`Cúi quá 80° (${v4.look.pitch})`);
    await drag(0, Math.round(v4.look.pitch / 0.005)); // về lại nhìn ngang
    const lvl = await view();
    console.log(`pitch sau khi về ngang: ${lvl.look.pitch.toFixed(3)}`);

    // W đi theo hướng nhìn
    const yaw = lvl.look.yaw;
    const p0 = await player();
    await page.keyboard.down('KeyW');
    await sleep(600);
    await page.keyboard.up('KeyW');
    await sleep(300);
    const p1 = await player();
    const mv = { x: p1.x - p0.x, z: p1.z - p0.z }, len = Math.hypot(mv.x, mv.z);
    const dot = len ? (mv.x * -Math.sin(yaw) + mv.z * -Math.cos(yaw)) / len : 0;
    console.log(`W: đi ${len.toFixed(2)} m, cùng hướng nhìn ${dot.toFixed(3)}`);
    if (len < 0.5) errors.push(`Nhấn W mà chỉ đi ${len.toFixed(2)} m`);
    else if (dot < 0.95) errors.push(`Nhấn W mà không đi theo hướng nhìn (cos ${dot.toFixed(3)})`);
    await checkFirst('Sau khi đi');

    // đi tới một điểm thông tin: đứng lùi 4 m khỏi chỗ đứng của điểm, nhìn về điểm, giữ W tới khi có gợi ý
    const points = await page.evaluate(() => window.__umtDebug.points());
    console.log(`điểm thông tin tầng 1: ${points.length}`);
    let prompted = false;
    for (const pt of points) {
      const ux = pt.x - pt.standX, uz = pt.z - pt.standZ, ul = Math.hypot(ux, uz) || 1;
      const sx = pt.standX - (ux / ul) * 4, sz = pt.standZ - (uz / ul) * 4;
      await page.evaluate((a) => window.__umtDebug.place(a.x, a.z, a.rot), { x: sx, z: sz, rot: Math.atan2(ux, uz) });
      await sleep(400);
      const before = await page.evaluate((t) => [...document.querySelectorAll('button')].some((b) => b.innerText.includes(t)), pt.title);
      if (before) continue; // đã ở trong tầm gợi ý: thử điểm khác
      await page.keyboard.down('KeyW');
      for (let i = 0; i < 30 && !prompted; i++) {
        await sleep(100);
        prompted = await page.evaluate((t) => [...document.querySelectorAll('button')].some((b) => b.innerText.includes(t)), pt.title);
      }
      await page.keyboard.up('KeyW');
      if (!prompted) continue;
      await sleep(300);
      console.log(`đi tới điểm "${pt.title}" thì có gợi ý E`);
      await shot('point-prompt');
      await page.keyboard.press('KeyE');
      await sleep(800);
      const opened = await page.evaluate((t) => [...document.querySelectorAll('h2')].some((h) => h.innerText.includes(t)), pt.title);
      if (!opened) errors.push(`Góc nhìn thứ nhất: nhấn E ở điểm "${pt.title}" mà không mở bảng`);
      await page.keyboard.press('Escape');
      await sleep(400);
      break;
    }
    if (!prompted) errors.push('Góc nhìn thứ nhất: đi tới điểm thông tin mà không thấy gợi ý E');

    // sát tường: đi thẳng vào tường sảnh, camera không xuyên tường
    await page.evaluate(() => window.__umtDebug.standAtDoor('coffee1', 'main', 3));
    await sleep(800);
    await checkFirst('Trước cửa Coffee');
    await shot('coffee-door');

    // bảng chọn nhân vật: tạm về khung góc ba nhìn vào nhân vật, đóng bảng thì về góc nhất
    await page.click('button[aria-label="Chọn nhân vật"]');
    await sleep(1500);
    const pick = await view();
    if (!pick.playerVisible || pick.cam.y < 1.7) errors.push(`Mở bảng chọn nhân vật ở góc nhất mà không thấy nhân vật: ${JSON.stringify(pick)}`);
    await shot('picker');
    await page.keyboard.press('Escape');
    await sleep(500);
    await checkFirst('Đóng bảng chọn nhân vật');

    // V lần nữa ở chỗ xuất phát, nhìn như lúc đầu: camera góc ba về đúng chỗ cũ (cần, góc cao, mặt cắt trần như cũ)
    await page.evaluate((a) => window.__umtDebug.place(a.x, a.z, Math.PI / 2), start);
    await sleep(300);
    await page.keyboard.press('KeyV');
    await sleep(1800);
    const back = await view();
    const pb = await player();
    console.log(`về góc ba: ${JSON.stringify(back.cam)} (lúc đầu ${JSON.stringify(third0.cam)})`);
    if (back.mode !== 'third') errors.push('Nhấn V lần nữa mà không về góc nhìn thứ ba');
    if (!back.playerVisible) errors.push('Về góc nhìn thứ ba mà nhân vật vẫn ẩn');
    if (back.cam.y < 2.5 || Math.hypot(back.cam.x - pb.x, back.cam.z - pb.z) < 1.5) errors.push(`Về góc nhìn thứ ba mà camera chưa ra sau lưng: ${JSON.stringify(back.cam)}`);
    const off = Math.hypot(back.cam.x - third0.cam.x, back.cam.y - third0.cam.y, back.cam.z - third0.cam.z);
    if (off > 0.3) errors.push(`Về góc nhìn thứ ba mà camera lệch ${off.toFixed(2)} m so với lúc đầu`);
    if (back.cam.y >= 4.65) errors.push(`Về góc nhìn thứ ba mà camera vượt giới hạn dưới trần (${back.cam.y.toFixed(2)} m)`);
    const cutsBack = await page.evaluate(() => window.__umtDebug.cuts());
    if (cutsBack.some((c) => c.constant < 1e5)) errors.push(`Về góc nhìn thứ ba mà vẫn cắt trần: ${JSON.stringify(cutsBack)}`);
    await shot('third-again');
    // góc ba ở hành lang phía Nam: camera luôn ở trong nhà dưới trần 5 m, không cắt trần tự động
    {
      const [x, z] = [((900 - 850) / 40) * 1.75, ((1800 - 810) / 40) * 1.75];
      await page.evaluate((a) => window.__umtDebug.place(a.x, a.z, 0), { x, z });
      await sleep(1800);
      const v = await view();
      const shellCut = (await page.evaluate(() => window.__umtDebug.cuts())).find((c) => c.key === 'shell');
      console.log(`góc ba hành lang Nam: camera y ${v.cam.y.toFixed(2)}, mặt cắt khung tầng ${JSON.stringify(shellCut)}`);
      if (v.cam.y >= 4.65 || shellCut.constant < 1e5) errors.push(`Góc ba hành lang Nam mà camera vượt trần hoặc cắt trần: y=${v.cam.y}, cut=${JSON.stringify(shellCut)}`);
      const clip = await page.evaluate(() => window.__umtDebug.clipOf('shell', 'auto-ceiling'));
      if (clip == null || clip < 1e5) errors.push(`Trần tự động tầng 1 bị cắt mất (${clip})`);
      await shot('floor1-south-third');
      await page.evaluate((a) => window.__umtDebug.place(a.x, a.z, Math.PI / 2), start);
      await sleep(800);
    }
    await page.keyboard.press('KeyV');
    await sleep(400);

    // tải lại: nhớ góc nhìn thứ nhất
    await page.reload({ waitUntil: 'load', timeout: 60000 });
    await waitForCanvas(page);
    if (await mode() !== 'first') errors.push('Tải lại trang mà quên góc nhìn thứ nhất');
    await checkFirst('Sau khi tải lại');

    // trong phòng: dịch chuyển vào Khu Coffee từ menu
    await page.evaluate(() => document.querySelector('button[aria-label=Menu]').click());
    await sleep(300);
    const inCoffee = await page.evaluate(() => {
      const b = [...document.querySelectorAll('.z-30 button')].find((x) => /Khu Coffee/.test(x.innerText));
      if (!b) return false;
      b.click();
      return true;
    });
    if (!inCoffee) errors.push('Menu không có Khu Coffee');
    await sleep(1200);
    await page.keyboard.press('Escape');
    await sleep(1500);
    await checkFirst('Khu Coffee');
    await shot('coffee');
    await lookUpShot('coffee-look-up');

    // tầng 2: sảnh
    await page.goto(`${BASE_URL}/?debug=1&floor=2`, { waitUntil: 'load', timeout: 60000 });
    await waitForCanvas(page);
    await page.keyboard.press('ShiftLeft'); // tắt bảng hướng dẫn cho ảnh chụp
    await checkFirst('Sảnh lầu 2');
    await shot('floor2-hall');
    const p2 = await player();
    await page.evaluate((a) => window.__umtDebug.place(a.x, a.z, -Math.PI / 2), p2); // quay về phía Tây, nhìn vào sảnh
    await sleep(800);
    await checkFirst('Sảnh lầu 2 – nhìn về phía Tây');
    await shot('floor2-hall-west');

    // lầu 3: sảnh thang máy nhìn về phía Đông (đầu sảnh là tường + cửa sổ, không hở ra trời)
    await page.goto(`${BASE_URL}/?debug=1&floor=3`, { waitUntil: 'load', timeout: 60000 });
    await waitForCanvas(page);
    await page.keyboard.press('ShiftLeft');
    await checkFirst('Sảnh thang máy lầu 3');
    await shot('floor3-lobby');
    await lookUpShot('floor3-lobby-look-up');
    await page.evaluate(() => window.__umtDebug.place(2.5, 1.4, -Math.PI / 2)); // hành lang giữa, nhìn về phía Tây
    await sleep(800);
    await checkFirst('Hành lang giữa lầu 3');
    await shot('floor3-corridor');
    await lookUpShot('floor3-corridor-look-up');

    // lầu 9: hội trường – đứng cạnh ghế, ngồi (camera ghế), đứng dậy về góc nhất
    await page.goto(`${BASE_URL}/?debug=1&floor=9`, { waitUntil: 'load', timeout: 60000 });
    await waitForCanvas(page);
    await page.keyboard.press('ShiftLeft');
    await checkFirst('Sảnh lầu 9');
    await shot('floor9-hall');
    await page.evaluate(() => window.__umtDebug.standBeforeFrame('auditorium', 'screen'));
    await sleep(800);
    await checkFirst('Hội trường – trước sân khấu');
    await shot('auditorium-stage');
    const id = 'h4-T-bien';
    const seat = (await page.evaluate(() => window.__umtDebug.seats())).find((q) => q.id === id);
    if (!seat) { errors.push(`Không có ghế ${id}`); return; }
    await page.evaluate((i) => window.__umtDebug.standAtSeat(i), id);
    await sleep(800);
    await checkFirst('Hội trường – lối đi cạnh ghế');
    await shot('auditorium');
    const prompt = await page.$eval('[data-testid=seat-prompt]', (el) => el.innerText).catch(() => null);
    if (!prompt?.includes('Ngồi xuống')) errors.push(`Góc nhìn thứ nhất: đứng cạnh ghế mà không thấy "Ngồi xuống" (${prompt})`);
    await page.keyboard.press('KeyE');
    await sleep(800);
    const sv = await view();
    if (sv.seated !== id) errors.push(`Góc nhìn thứ nhất: nhấn E cạnh ghế mà không ngồi (${sv.seated})`);
    if (Math.abs(sv.cam.y - (seat.y + 1.15)) > 0.05) errors.push(`Ngồi ở góc nhất mà camera cao ${sv.cam.y.toFixed(2)} m, cần ${(seat.y + 1.15).toFixed(2)} m`);
    if (sv.playerVisible) errors.push('Ngồi mà nhân vật hiện');
    await shot('auditorium-seated');
    await page.keyboard.press('KeyE');
    await sleep(800);
    const up = await checkFirst('Đứng dậy ở hội trường');
    if (up.seated) errors.push('Nhấn E lần nữa mà vẫn ngồi');
    const pu = await player();
    if (Math.hypot(pu.x - seat.standX, pu.z - seat.standZ) > 0.3) errors.push(`Đứng dậy không ở lối đi cạnh ghế: ${JSON.stringify(pu)}`);
    await shot('auditorium-stood');

    // Màn hình cảm ứng (CDP touch): vuốt trên cảnh để nhìn, chạm nhẹ không quay; ngón thứ hai trên cảnh không làm
    // góc nhìn nhảy; đang vuốt nhìn mà đặt ngón lên cần điều khiển thì đi theo cần điều khiển (không theo ngón nhìn).
    await page.setViewport({ width: 1400, height: 900, hasTouch: true, isMobile: false });
    await page.goto(`${BASE_URL}/?debug=1`, { waitUntil: 'load', timeout: 60000 });
    await waitForCanvas(page);
    await page.keyboard.press('ShiftLeft');
    const joy = await page.$('[data-testid=joystick]');
    if (!joy) { errors.push('Màn hình cảm ứng mà không thấy cần điều khiển'); return; }
    await checkFirst('Cảm ứng – sảnh lầu 1');
    const cdp = await page.target().createCDPSession();
    const touch = (type, points) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: points.map(([x, y, id]) => ({ x, y, id })) });
    const yawNow = async () => (await view()).look.yaw;
    // vuốt một ngón: quay
    let y0 = await yawNow();
    await touch('touchStart', [[700, 450, 1]]);
    for (let i = 1; i <= 12; i++) { await touch('touchMove', [[700 + i * 10, 450, 1]]); await sleep(16); }
    await touch('touchEnd', []);
    await sleep(300);
    let y1 = await yawNow();
    console.log(`vuốt 120 px: yaw ${y0.toFixed(3)} → ${y1.toFixed(3)}`);
    if (Math.abs(y1 - y0) < 0.3) errors.push(`Vuốt trên cảnh mà góc nhìn gần như không quay (${y0} → ${y1})`);
    // chạm nhẹ (dưới ngưỡng kéo): không quay
    y0 = await yawNow();
    await touch('touchStart', [[700, 300, 2]]);
    await touch('touchMove', [[702, 300, 2]]);
    await touch('touchEnd', []);
    await sleep(300);
    y1 = await yawNow();
    if (Math.abs(y1 - y0) > 0.02) errors.push(`Chạm nhẹ trên cảnh mà góc nhìn quay ${(y1 - y0).toFixed(3)}`);
    // ngón thứ hai đặt lên cảnh khi ngón đầu đang vuốt: chỉ ngón đầu điều khiển, không nhảy
    y0 = await yawNow();
    await touch('touchStart', [[700, 450, 3]]);
    await touch('touchMove', [[710, 450, 3]]);
    await touch('touchStart', [[710, 450, 3], [300, 600, 4]]);
    for (let i = 1; i <= 5; i++) { await touch('touchMove', [[710 + i * 10, 450, 3], [300 - i * 30, 600, 4]]); await sleep(16); }
    await touch('touchEnd', [[760, 450, 3]]);
    await touch('touchEnd', []);
    await sleep(300);
    y1 = await yawNow();
    console.log(`hai ngón trên cảnh: yaw đổi ${(y1 - y0).toFixed(3)} (cần ≈ ${(-60 * 0.005).toFixed(3)})`);
    if (Math.abs((y1 - y0) - -60 * 0.005) > 0.05) errors.push(`Ngón thứ hai trên cảnh làm góc nhìn nhảy: đổi ${(y1 - y0).toFixed(3)}, cần ${(-60 * 0.005).toFixed(3)}`);
    // vuốt nhìn rồi đặt ngón lên cần điều khiển, đẩy lên: đi thẳng theo hướng nhìn
    const jb = await joy.boundingBox();
    const jx = jb.x + jb.width / 2, jy = jb.y + jb.height / 2;
    await touch('touchStart', [[820, 300, 5]]);
    for (let i = 1; i <= 4; i++) { await touch('touchMove', [[820 + i * 10, 300, 5]]); await sleep(16); }
    const yawWalk = await yawNow();
    const pj0 = await player();
    await touch('touchStart', [[860, 300, 5], [jx, jy, 6]]);
    for (let i = 1; i <= 4; i++) { await touch('touchMove', [[860, 300, 5], [jx, jy - i * 12, 6]]); await sleep(16); }
    for (let i = 0; i < 12; i++) { await touch('touchMove', [[860, 300, 5], [jx, jy - 48, 6]]); await sleep(60); }
    await touch('touchEnd', [[860, 300, 5]]); // nhấc ngón nhìn trước: cần điều khiển vẫn giữ
    await sleep(200);
    await touch('touchEnd', []);
    await sleep(300);
    const pj1 = await player();
    const jm = { x: pj1.x - pj0.x, z: pj1.z - pj0.z }, jl = Math.hypot(jm.x, jm.z);
    const jdot = jl ? (jm.x * -Math.sin(yawWalk) + jm.z * -Math.cos(yawWalk)) / jl : 0;
    console.log(`cần điều khiển + ngón nhìn: đi ${jl.toFixed(2)} m, cùng hướng nhìn ${jdot.toFixed(3)}`);
    if (jl < 0.3) errors.push(`Đẩy cần điều khiển (đang có ngón nhìn) mà chỉ đi ${jl.toFixed(2)} m`);
    else if (jdot < 0.95) errors.push(`Đẩy cần điều khiển lên (đang có ngón nhìn) mà không đi thẳng theo hướng nhìn (cos ${jdot.toFixed(3)})`);
    const p2end = await player();
    await sleep(500);
    const p3end = await player();
    if (Math.hypot(p3end.x - p2end.x, p3end.z - p2end.z) > 0.05) errors.push('Nhấc ngón khỏi cần điều khiển mà người chơi vẫn đi');
    // hướng dẫn trong menu ở góc nhất: không nói cuộn chuột / xoay camera
    await page.evaluate(() => document.querySelector('button[aria-label=Menu]').click());
    await sleep(300);
    const help = await page.$eval('.z-30', (el) => el.innerText).catch(() => '');
    if (/Cuộn|xoay camera/.test(help)) errors.push('Menu ở góc nhìn thứ nhất vẫn ghi "Cuộn" / "xoay camera"');
    if (!/nhìn xung quanh/.test(help)) errors.push('Menu ở góc nhìn thứ nhất thiếu hướng dẫn "nhìn xung quanh"');
    await shot('touch-menu');
  },

  // Ảnh trưng bày: dữ liệu mẫu chỉ có trong trình duyệt kiểm tra (chặn request), không nằm trong storage-seed.
  async exhibit(page, shot, errors) {
    const title = 'Giải Nhất 🏆 <script>x</script>';
    const achievement = 'Huy chương Vàng cấp quốc gia\nGiải thưởng Sáng tạo 2025';
    const thumb = readFileSync(path.resolve('public/panos/coffee/thumb.jpg'));
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      const url = new URL(req.url());
      const json = (body) => req.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
      if (url.pathname === '/data/exhibits.json') return json({ revision: 1, frames: { 'shell-1': { s1: { imageId: 'demo', focusX: 0.5, focusY: 0.5 } } } });
      if (url.pathname === '/data/images.json') {
        return json({ revision: 1, items: { demo: { title, caption: 'Mô tả ngắn', credit: 'Ảnh: Phòng Truyền thông', achievement, w: 1600, h: 900, createdAt: '2026-01-01T00:00:00Z' } } });
      }
      if (url.pathname.startsWith('/uploads/')) return req.respond({ status: 200, contentType: 'image/jpeg', body: thumb });
      return req.continue();
    });
    await page.goto(`${BASE_URL}/?debug=1`, { waitUntil: 'load', timeout: 60000 });
    await waitForCanvas(page);
    const placed = await page.evaluate(() => window.__umtDebug?.standBeforeFrame('shell-1', 's1'));
    if (!placed) { errors.push('Không đặt được người chơi trước khung s1'); return; }
    await sleep(2500); // camera bám theo, ảnh 1600 tải xong
    await shot('near-frame');
    const scriptsBefore = await page.evaluate(() => document.querySelectorAll('script').length);
    await page.keyboard.press('KeyE');
    await sleep(800);
    await shot('panel');
    const res = await page.evaluate(() => {
      const el = document.querySelector('[data-testid=exhibit-panel]');
      return el ? { text: el.innerText, scripts: document.querySelectorAll('script').length, xInPanel: !!el.querySelector('script') } : null;
    });
    if (!res) { errors.push('Nhấn E không mở bảng ảnh trưng bày'); return; }
    console.log(`panel: ${JSON.stringify(res.text)}`);
    if (!res.text.includes('<script>x</script>')) errors.push('Tiêu đề không hiện nguyên chuỗi <script>x</script>');
    if (!res.text.includes('🏆')) errors.push('Mất emoji trong tiêu đề');
    if (res.xInPanel || res.scripts !== scriptsBefore) errors.push(`Có thẻ script mới trong DOM (${scriptsBefore} -> ${res.scripts})`);
    if (!/thành tích/i.test(res.text)) errors.push('Thiếu mục Thành tích');
    if (!/Huy chương Vàng cấp quốc gia\nGiải thưởng Sáng tạo 2025/.test(res.text)) errors.push('Mất xuống dòng của thành tích');
    const lines = await page.evaluate(() => {
      const p = [...document.querySelectorAll('[data-testid=exhibit-panel] p')].find((x) => x.innerText.includes('Huy chương'));
      return p ? Math.round(p.getBoundingClientRect().height / parseFloat(getComputedStyle(p).lineHeight)) : 0;
    });
    if (lines < 2) errors.push(`Thành tích hiển thị ${lines} dòng, cần ít nhất 2`);
    await page.keyboard.press('Escape');
    await sleep(300);
    if (await page.$('[data-testid=exhibit-panel]')) errors.push('Esc không đóng bảng');
  },

  // Tầng 2 – Phòng Vinh Danh: đi thang máy (tab Tầng 2 trên bản đồ) lên tầng 2, ảnh mẫu gán vào standee t1
  // (chặn request, không ghi vào storage), đứng trước t1, nhấn E → bảng ảnh có mục Thành tích.
  async floor2(page, shot, errors) {
    const thumb = readFileSync(path.resolve('public/panos/coffee/thumb.jpg'));
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      const { pathname } = new URL(req.url());
      const json = (body) => req.respond({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
      if (pathname === '/data/exhibits.json') return json({ revision: 1, frames: { 'shell-2': { t1: { imageId: 'vd1', focusX: 0.5, focusY: 0.5 } } } });
      if (pathname === '/data/images.json') {
        return json({ revision: 1, items: { vd1: { title: 'Sinh viên tiêu biểu', caption: 'Khoa Công nghệ', credit: '', achievement: 'Thủ khoa đầu ra 2025', w: 900, h: 1600, createdAt: '2026-01-01T00:00:00Z' } } });
      }
      if (pathname.startsWith('/uploads/')) return req.respond({ status: 200, contentType: 'image/jpeg', body: thumb });
      return req.continue();
    });
    await page.goto(`${BASE_URL}/?debug=1`, { waitUntil: 'load', timeout: 60000 });
    await waitForCanvas(page);
    await page.click('button ::-p-text(MAP VIEW)');
    await sleep(800);
    await page.click('[data-floor-tab="2"]');
    try {
      await page.waitForFunction(() => document.querySelector('[data-floor-id]')?.dataset.floorId === '2', { timeout: 30000, polling: 200 });
    } catch {
      errors.push('Bấm tab Tầng 2 trên bản đồ mà không lên tầng 2');
      return;
    }
    await sleep(2500);
    await page.keyboard.press('Escape');
    // bước ra khỏi cabin vào sảnh để chụp toàn cảnh
    await page.keyboard.down('KeyW');
    await sleep(1800);
    await page.keyboard.up('KeyW');
    await sleep(1500);
    await shot('hall');
    // tầm mắt: hạ camera thấp nhất, kéo gần nhất
    const box = await (await page.$('canvas')).boundingBox();
    const cx = box.x + box.width / 2;
    const cy = box.y + box.height / 2;
    await page.mouse.move(cx, cy);
    await page.mouse.down();
    await page.mouse.move(cx, cy - 300, { steps: 10 });
    await page.mouse.up();
    for (let i = 0; i < 6; i++) await page.mouse.wheel({ deltaY: -400 });
    await sleep(1500);
    await shot('eye-level');

    const placed = await page.evaluate(() => window.__umtDebug?.standBeforeFrame('shell-2', 't1'));
    if (!placed) { errors.push('Không có standee t1 trên tầng 2'); return; }
    await sleep(2500);
    await shot('near-t1');
    await page.keyboard.press('KeyE');
    await sleep(800);
    await shot('panel');
    const text = await page.evaluate(() => document.querySelector('[data-testid=exhibit-panel]')?.innerText ?? null);
    if (text === null) { errors.push('Nhấn E trước standee t1 không mở bảng ảnh'); return; }
    console.log(`panel: ${JSON.stringify(text)}`);
    if (!/thành tích/i.test(text)) errors.push('Bảng ảnh standee t1 thiếu mục Thành tích');
    if (!text.includes('Thủ khoa đầu ra 2025')) errors.push('Bảng ảnh standee t1 thiếu nội dung thành tích');
  },

  // Trang xem thử phòng: báo cáo hợp đồng + tour đi thử, cho từng phòng đã trích xuất.
  async preview(page, shot, errors, logs) {
    const ROOMS = ['atrium', 'lobby1', 'onehub', 'admissions', 'coffee1', 'library', 'libhall', 'winlab', 'imac', 'studio', 'auditorium'];
    const bad = [];
    page.on('response', (r) => { if (r.status() >= 400) bad.push(r.url()); });
    if (!ADMIN_PASSWORD) { errors.push('Thiếu ADMIN_PASSWORD (trang xem thử phòng nằm sau cổng đăng nhập)'); return; }
    const open = async (id) => {
      const from = logs.length;
      await page.goto(`${BASE_URL}/admin/room-preview?id=${id}`, { waitUntil: 'load', timeout: 60000 });
      if (await page.waitForSelector('#admin-password, canvas', { timeout: 30000 }).then((h) => h.evaluate((e) => e.id === 'admin-password'))) await adminLogin(page);
      await waitForCanvas(page);
      await page.waitForSelector('[data-testid=room-report] h2', { timeout: 30000 });
      await sleep(500);
      const report = await page.$eval('[data-testid=room-report]', (el) => el.innerText);
      const canvasBytes = (await (await page.$('canvas')).screenshot()).length;
      // mọi phản hồi 4xx đều tính, trừ favicon.ico
      const newErrors = [
        ...logs.slice(from).filter((l) => l.startsWith('[error]') && !l.includes('Failed to load resource')),
        ...bad.splice(0).filter((u) => !u.includes('/favicon.ico')),
      ];
      return { report, canvasBytes, newErrors };
    };
    const lines = (r) => r.split(/\r?\n/);
    const zero = (r) => lines(r).includes('0 lỗi');
    const check = async (id, { expectZero }) => {
      const { report, canvasBytes, newErrors } = await open(id);
      await shot(id);
      const first = lines(report).find((l) => /lỗi$/.test(l));
      console.log(`${id}: ${first} · canvas ${canvasBytes} B`);
      if (expectZero && !zero(report)) errors.push(`${id}: báo cáo không phải "0 lỗi": ${lines(report).join(' / ')}`);
      if (canvasBytes < 20000) errors.push(`${id}: canvas gần như trống (${canvasBytes} B)`);
      if (expectZero && newErrors.length) errors.push(`${id}: console error: ${newErrors.join(' | ')}`);
      return report;
    };

    await check('_sample', { expectZero: true });
    const missing = await check('khong-co', { expectZero: false });
    if (!missing.includes('Không tải được')) errors.push('khong-co: báo cáo thiếu lỗi "Không tải được"');
    if (zero(missing)) errors.push('khong-co: báo cáo lại là 0 lỗi');
    for (const id of ROOMS) await check(id, { expectZero: true });

    await page.goto(`${BASE_URL}/admin/room-preview`, { waitUntil: 'load', timeout: 60000 });
    if (await page.$('#admin-password')) await adminLogin(page);
    await page.waitForFunction(() => document.body.innerText.includes('Thiếu mã phòng'), { timeout: 15000 }).catch(() => errors.push('Thiếu ?id mà không có thông báo'));
  },

  // Treo ảnh: tải ảnh lên, treo vào khung s1 của Sảnh tầng 1, lưu, rồi vào tour thấy đúng ảnh. Cần ADMIN_PASSWORD.
  async assign(page, shot, errors) {
    if (!ADMIN_PASSWORD) { errors.push('Thiếu ADMIN_PASSWORD'); return; }
    const waitText = (pg, needle, timeout = 20000) =>
      pg.waitForFunction((n) => document.body.innerText.includes(n), { timeout }, needle);
    const clickByText = async (pg, selector, label) => {
      const h = await pg.evaluateHandle((sel, l) => [...document.querySelectorAll(sel)].find((b) => b.innerText.trim() === l), selector, label);
      const el = h.asElement();
      if (!el) throw new Error(`Không thấy nút "${label}"`);
      await el.click();
    };
    const openAssign = async (pg) => {
      await clickByText(pg, 'button', 'Treo ảnh');
      await pg.waitForSelector('[data-frame-id="s1"]', { timeout: 30000 });
    };

    await page.goto(`${BASE_URL}/admin`, { waitUntil: 'load', timeout: 60000 });
    await adminLogin(page);
    await waitText(page, 'Kho ảnh').catch(() => errors.push('Đăng nhập đúng mà không thấy Kho ảnh'));
    await page.waitForSelector('input[data-testid=image-input]', { timeout: 20000 });
    await (await page.$('input[data-testid=image-input]')).uploadFile(path.resolve('tests/fixtures/img/sample.jpg'));
    await page.waitForSelector('[data-testid=image-grid] button[data-image-id]', { timeout: 30000 });
    const imageId = await page.$eval('[data-testid=image-grid] button[data-image-id]', (el) => el.dataset.imageId);

    await openAssign(page);
    await shot('plan');
    const sel = await page.$eval('#asg-floor', (el) => `${el.value}/${document.querySelector('#asg-piece').selectedOptions[0].innerText}`);
    if (sel !== '1/Sảnh') errors.push(`Mặc định phải là tầng 1 / Sảnh, đang là ${sel}`);
    // Viền focus có hiện trên phần tử SVG khi Tab tới
    await page.focus('#asg-piece');
    await page.keyboard.press('Tab');
    const focusInfo = await page.evaluate(() => {
      const el = document.activeElement;
      const ring = el?.querySelector('rect[stroke-dasharray]');
      return { id: el?.dataset?.frameId, opacity: ring ? getComputedStyle(ring).opacity : null };
    });
    if (!focusInfo.id || focusInfo.opacity !== '1') errors.push(`Viền focus không hiện trên khung: ${JSON.stringify(focusInfo)}`);
    await (await page.$('[data-testid=frame-plan]')).screenshot({ path: path.join(OUT_DIR, 'assign-focus.png') });
    // Hai ô kề nhau chồng vùng bấm: bấm gần ô 4 hơn ô 5 phải chọn khung 4
    const centre = async (id) => page.$eval(`[data-frame-id="${id}"]`, (el) => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2 }; });
    const c4 = await centre('s4');
    const c5 = await centre('s5');
    await page.mouse.click(c4.x + (c5.x - c4.x) * 0.3, c4.y + (c5.y - c4.y) * 0.3);
    const pressed = await page.$$eval('[data-frame-id][aria-pressed=true]', (els) => els.map((e) => e.dataset.frameId));
    if (pressed.join() !== 's4') errors.push(`Bấm gần ô 4 mà chọn: ${pressed.join() || '(không)'}`);
    await page.click('[data-frame-id="s1"]');
    await page.waitForSelector(`[data-testid=picker-grid] button[data-image-id="${imageId}"]`, { timeout: 10000 });
    await page.click(`[data-testid=picker-grid] button[data-image-id="${imageId}"]`);
    await page.waitForSelector('[data-testid=frame-preview]', { timeout: 5000 }).catch(() => errors.push('Chọn ảnh xong không thấy khung xem trước'));
    // Bấm vào góc trái trên của ảnh xem trước để đặt điểm giữ lại
    const prev1 = await page.$('[data-testid=frame-preview]');
    await prev1.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    const box = await prev1.boundingBox();
    await page.mouse.click(box.x + box.width * 0.25, box.y + box.height * 0.25);
    const pos = await page.$eval('[data-testid=frame-preview] img', (el) => el.style.objectPosition);
    if (!/^25% 25%/.test(pos)) errors.push(`Bấm xem trước không đặt điểm giữ lại: ${pos}`);
    await shot('assigned');

    // Có thay đổi chưa lưu: chuyển sang thẻ Kho ảnh phải hỏi lại
    await clickByText(page, 'button', 'Kho ảnh');
    await page.waitForSelector('[role=dialog]', { timeout: 5000 }).catch(() => errors.push('Treo dở rồi chuyển thẻ mà không hỏi lại'));
    await clickByText(page, '[role=dialog] button', 'Tiếp tục sửa');
    await sleep(200);
    if (!(await page.$('[data-frame-id="s1"]'))) errors.push('Tiếp tục sửa làm mất màn hình Treo ảnh');

    await clickByText(page, 'button', 'Lưu');
    await waitText(page, 'Đã lưu').catch(() => errors.push('Lưu không báo "Đã lưu"'));
    await shot('saved');

    // Vào tour (trình duyệt riêng, tắt cache vì /data có max-age 60)
    const ctx = await page.browser().createBrowserContext();
    const tour = await ctx.newPage();
    await tour.setCacheEnabled(false);
    tour.on('pageerror', (e) => errors.push(`tour pageerror: ${e.message}`));
    await tour.setViewport({ width: 1400, height: 900 });
    await tour.goto(`${BASE_URL}/?debug=1`, { waitUntil: 'load', timeout: 60000 });
    await waitForCanvas(tour);
    const placed = await tour.evaluate(() => window.__umtDebug?.standBeforeFrame('shell-1', 's1'));
    if (!placed) errors.push('Không đặt được người chơi trước khung s1');
    else {
      await sleep(2500);
      const prompt = await tour.waitForFunction(
        () => [...document.querySelectorAll('button')].some((b) => b.innerText.includes('sample') && b.querySelector('kbd')),
        { timeout: 15000 },
      ).then(() => true).catch(() => false);
      if (!prompt) errors.push('Đứng trước khung s1 không thấy gợi ý E với tiêu đề ảnh "sample"');
      await tour.screenshot({ path: path.join(OUT_DIR, 'assign-tour-prompt.png') });
      await tour.keyboard.press('KeyE');
      await tour.waitForSelector('[data-testid=exhibit-panel]', { timeout: 8000 }).catch(() => errors.push('Nhấn E không mở bảng ảnh trưng bày'));
      await sleep(600);
      await tour.screenshot({ path: path.join(OUT_DIR, 'assign-tour-panel.png') });
      const txt = await tour.$eval('[data-testid=exhibit-panel]', (el) => el.innerText).catch(() => '');
      if (!txt.includes('sample')) errors.push(`Bảng ảnh không có tiêu đề "sample": ${JSON.stringify(txt)}`);
    }
    await ctx.close();

    // Hai trang cùng mở: trang kia lưu trước, trang này lưu sau thì nhận thông báo 409
    const other = await page.browser().newPage();
    await other.setViewport({ width: 1400, height: 900 });
    await other.goto(`${BASE_URL}/admin`, { waitUntil: 'load', timeout: 60000 });
    await other.waitForSelector('nav', { timeout: 30000 });
    await openAssign(other);
    await page.bringToFront();
    await page.click('[data-frame-id="s1"]');
    await page.waitForSelector('[data-testid=frame-preview]');
    const prev2 = await page.$('[data-testid=frame-preview]');
    await prev2.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    const b2 = await prev2.boundingBox();
    await page.mouse.click(b2.x + b2.width * 0.75, b2.y + b2.height * 0.75);
    await clickByText(page, 'button', 'Lưu');
    await waitText(page, 'Đã lưu');
    await other.bringToFront();
    await other.click('[data-frame-id="s1"]');
    await other.waitForSelector('[data-testid=frame-preview]');
    const prev3 = await other.$('[data-testid=frame-preview]');
    await prev3.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    const b3 = await prev3.boundingBox();
    await other.mouse.click(b3.x + b3.width * 0.5, b3.y + b3.height * 0.5);
    await clickByText(other, 'button', 'Lưu');
    await waitText(other, 'Có người vừa sửa, tải lại để xem').catch(() => errors.push('Lưu với bản cũ không báo "Có người vừa sửa, tải lại để xem"'));
    await other.screenshot({ path: path.join(OUT_DIR, 'assign-conflict.png') });
    await clickByText(other, 'button', 'Tải lại').catch(() => errors.push('Không có nút Tải lại sau lỗi 409'));
    await sleep(300);
    await clickByText(other, '[role=dialog] button', 'Bỏ thay đổi').catch(() => errors.push('Tải lại khi còn thay đổi mà không hỏi lại'));
    await other.waitForFunction(() => !document.body.innerText.includes('Có người vừa sửa'), { timeout: 10000 }).catch(() => errors.push('Tải lại không xoá thông báo 409'));
    await other.close();
  },

  // Bố cục tầng: kéo, bám cửa, cảnh báo, lưu nháp, xuất bản, xem thử 3D. Cần ADMIN_PASSWORD.
  async layout(page, shot, errors) {
    if (!ADMIN_PASSWORD) { errors.push('Thiếu ADMIN_PASSWORD'); return; }
    const waitText = (pg, needle, timeout = 20000) =>
      pg.waitForFunction((n) => document.body.innerText.includes(n), { timeout }, needle);
    const clickByText = async (pg, selector, label) => {
      const h = await pg.evaluateHandle((sel, l) => [...document.querySelectorAll(sel)].find((b) => b.innerText.trim() === l), selector, label);
      const el = h.asElement();
      if (!el) throw new Error(`Không thấy nút "${label}"`);
      await el.click();
    };
    const near = (a, b, tol = 0.02) => Math.abs(a - b) <= tol;
    const room = (id, pg = page) => pg.$eval(`[data-room-id="${id}"]`, (el) => ({ x: Number(el.dataset.x), z: Number(el.dataset.z), rot: Number(el.dataset.rot), issue: el.dataset.issue === 'true' }));
    const client = (x, z, pg = page) => pg.$eval('[data-testid=layout-plan]', (svg, wx, wz) => { const m = svg.getScreenCTM(); return { x: m.a * wx + m.e, y: m.d * wz + m.f }; }, x, z);
    const dragClient = async (from, to, pg = page) => {
      await pg.mouse.move(from.x, from.y);
      await pg.mouse.down();
      for (let i = 1; i <= 6; i++) {
        await pg.mouse.move(from.x + ((to.x - from.x) * i) / 6, from.y + ((to.y - from.y) * i) / 6);
        await sleep(40);
      }
      await pg.mouse.up();
      await sleep(150);
    };
    const dragWorld = async (id, dx, dz, pg = page) => {
      const r = await room(id, pg);
      await dragClient(await client(r.x, r.z, pg), await client(r.x + dx, r.z + dz, pg), pg);
    };
    const connections = async (pg = page) => Number((await pg.$eval('[data-testid=connection-count]', (el) => el.innerText)).replace(/\D/g, ''));
    const sideText = () => page.$eval('[data-testid=layout-side]', (el) => el.innerText);
    const undo = async () => { await page.keyboard.down('Control'); await page.keyboard.press('KeyZ'); await page.keyboard.up('Control'); await sleep(120); };
    const openEditor = async (pg) => {
      await clickByText(pg, 'nav button', 'Bố cục tầng');
      await pg.waitForSelector('[data-room-id="onehub"]', { timeout: 60000 });
      await sleep(300);
    };
    const browser = page.browser();
    const tourRoom = async (ctx, query, label) => {
      const t = await ctx.newPage();
      await t.setCacheEnabled(false);
      t.on('pageerror', (e) => errors.push(`tour pageerror: ${e.message}`));
      await t.setViewport({ width: 1400, height: 900 });
      await t.goto(`${BASE_URL}/${query}`, { waitUntil: 'load', timeout: 60000 });
      await waitForCanvas(t);
      const r = await t.evaluate(() => window.__umtDebug?.room('onehub') ?? null);
      const ribbon = !!(await t.$('[data-testid=draft-ribbon]'));
      await t.screenshot({ path: path.join(OUT_DIR, `layout-tour-${label}.png`) });
      await t.close();
      console.log(`tour ${label}: x=${r?.x} ribbon=${ribbon}`);
      return { x: r?.x, ribbon };
    };

    // Mọi tầng đã có file khung: giả lập "tầng chưa có khung tầng" bằng cách trả 404 cho khung tầng 2.
    await page.setRequestInterception(true);
    page.on('request', (req) => {
      if (new URL(req.url()).pathname === '/floors/2/shell.js') return req.respond({ status: 404, contentType: 'text/plain', body: 'Not found' });
      return req.continue();
    });
    await page.goto(`${BASE_URL}/admin`, { waitUntil: 'load', timeout: 60000 });
    await adminLogin(page);
    await page.waitForSelector('nav', { timeout: 30000 });
    await openEditor(page);
    await shot('editor');

    const startConn = await connections();
    const start = await room('onehub');
    if (startConn !== 0) errors.push(`Dữ liệu mẫu phải có 0 cửa đã nối, đang là ${startConn}`);
    const text0 = await sideText();
    if (text0.includes('sanh3')) errors.push('Phòng sanh3 vẫn còn trên sơ đồ');

    // Tầng chưa có khung tầng: báo lỗi, không có sơ đồ
    await page.select('#lay-floor', '2');
    await waitText(page, 'Không đọc được khung tầng').catch(() => errors.push('Tầng chưa có khung tầng không báo lỗi'));
    if (await page.$('[data-testid=layout-plan]')) errors.push('Tầng chưa có khung tầng vẫn hiện sơ đồ');
    await shot('no-shell');
    await page.select('#lay-floor', '1');
    await page.waitForSelector('[data-room-id="onehub"]');
    await sleep(300);

    // Kéo onehub sang Đông 5 m: bám lưới
    await dragWorld('onehub', 5, 0);
    const moved = await room('onehub');
    console.log(`onehub: ${JSON.stringify(start)} -> ${JSON.stringify(moved)}`);
    if (!near(moved.x, start.x + 5)) errors.push(`Kéo 5 m mà x = ${moved.x} (đầu ${start.x})`);
    await shot('moved');

    // Lưu nháp: tour nháp đổi, tour công khai và khách chưa đăng nhập thì chưa
    await clickByText(page, 'button', 'Lưu nháp');
    await waitText(page, 'Đã lưu nháp').catch(() => errors.push('Lưu nháp không báo "Đã lưu nháp"'));
    await shot('saved');
    const anon = await browser.createBrowserContext();
    const draftTour = await tourRoom(browser.defaultBrowserContext(), '?debug=1&draft=1&floor=1', 'draft');
    if (!near(draftTour.x, moved.x)) errors.push(`Tour nháp không thấy phòng đã dời: x = ${draftTour.x}`);
    if (!draftTour.ribbon) errors.push('Tour nháp không có dải "BẢN NHÁP"');
    const pubBefore = await tourRoom(anon, '?debug=1', 'public-before');
    if (!near(pubBefore.x, start.x)) errors.push(`Tour công khai đổi trước khi xuất bản: x = ${pubBefore.x}`);
    if (pubBefore.ribbon) errors.push('Tour công khai có dải "BẢN NHÁP"');
    const anonDraft = await tourRoom(anon, '?debug=1&draft=1', 'anon-draft');
    if (!near(anonDraft.x, start.x) || anonDraft.ribbon) errors.push(`Khách chưa đăng nhập xem ?draft=1 mà thấy bản nháp: ${JSON.stringify(anonDraft)}`);

    // Xuất bản: có cảnh báo thì hỏi lại
    await page.bringToFront();
    await clickByText(page, 'button', 'Xuất bản');
    await page.waitForFunction(() => document.querySelector('[role=dialog]') || document.body.innerText.includes('Đã xuất bản'), { timeout: 20000 });
    if (await page.$('[role=dialog]')) {
      await shot('publish-dialog');
      await clickByText(page, '[role=dialog] button', 'Vẫn xuất bản');
    }
    await waitText(page, 'Đã xuất bản').catch(() => errors.push('Xuất bản không báo "Đã xuất bản"'));
    const pubAfter = await tourRoom(anon, '?debug=1', 'public-after');
    if (!near(pubAfter.x, moved.x)) errors.push(`Xuất bản xong tour công khai chưa đổi: x = ${pubAfter.x}`);
    await anon.close();
    await page.bringToFront();

    // Chồng lên phòng khác: viền đỏ + lý do bằng tiếng Việt
    const coffee = await room('coffee1');
    const before = await room('onehub');
    await dragWorld('onehub', coffee.x - before.x + 4, coffee.z - before.z);
    const over = await room('onehub');
    if (!over.issue) errors.push('Chồng lên phòng khác mà không có viền đỏ');
    const issueText = await sideText();
    console.log(`cảnh báo: ${issueText.split('\n').filter((l) => l.includes('chồng lên')).join(' | ')}`);
    if (!/chồng lên/.test(issueText)) errors.push('Không thấy lý do "chồng lên" trong danh sách cảnh báo');
    const red = await page.$eval('[data-room-id="onehub"] line', (el) => el.classList.contains('stroke-primary'));
    if (!red) errors.push('Viền phòng có cảnh báo không dùng màu đỏ');
    await shot('overlap');
    await undo();
    const backOver = await room('onehub');
    if (!near(backOver.x, before.x)) errors.push('Ctrl+Z không trả lại vị trí');

    // Phím R xoay thêm 45°, Ctrl+Z trả lại
    const rot0 = (await room('onehub')).rot;
    await page.keyboard.press('KeyR');
    await sleep(120);
    const rot1 = (await room('onehub')).rot;
    if (rot1 !== (rot0 + 45) % 360) errors.push(`R xoay từ ${rot0} thành ${rot1}`);
    await shot('rotated');
    await undo();
    if ((await room('onehub')).rot !== rot0) errors.push('Ctrl+Z không hoàn tác phím R');

    // Xoay 180° (315°) rồi kéo sát cửa lobby1.main: bám cửa, tạo điểm nối
    for (let k = 0; k < 4; k++) { await page.keyboard.press('KeyR'); await sleep(60); }
    await dragWorld('onehub', 9.78 - before.x, -7.99 - before.z);
    const snapped = await room('onehub');
    console.log(`bám cửa: ${JSON.stringify(snapped)}, nối ${await connections()}`);
    if (!near(snapped.x, 9.78, 0.05) || !near(snapped.z, -7.99, 0.05)) errors.push(`Không bám đúng cửa: ${JSON.stringify(snapped)}`);
    if (await connections() !== 1) errors.push('Bám cửa không tạo điểm nối');
    await shot('snapped');
    // Delete bỏ phòng (không hỏi), điểm nối đi theo; Ctrl+Z trả cả hai
    await page.keyboard.press('Delete');
    await sleep(120);
    if (await page.$('[data-room-id="onehub"]')) errors.push('Delete không bỏ phòng đang chọn');
    if (await connections() !== 0) errors.push('Bỏ phòng mà điểm nối vẫn còn');
    await undo();
    if (await connections() !== 1) errors.push('Ctrl+Z không trả điểm nối sau khi bỏ phòng');
    for (let k = 0; k < 5; k++) await undo();

    // Kéo phòng ra danh sách bên phải để bỏ, rồi kéo từ "Phòng chưa đặt" vào lại
    const side = await page.$('[data-testid=layout-side]');
    const sideBox = await side.boundingBox();
    const cf = await room('coffee1');
    await dragClient(await client(cf.x, cf.z), { x: sideBox.x + sideBox.width / 2, y: sideBox.y + 200 });
    if (await page.$('[data-room-id="coffee1"]')) errors.push('Kéo ra danh sách mà phòng vẫn trên sơ đồ');
    if (!(await page.$('[data-unplaced="coffee1"]'))) errors.push('Phòng bỏ khỏi tầng không vào "Phòng chưa đặt"');
    await shot('removed');
    const row = await page.$('[data-unplaced="coffee1"]');
    const rowBox = await row.boundingBox();
    await dragClient({ x: rowBox.x + 30, y: rowBox.y + rowBox.height / 2 }, await client(cf.x + 2, cf.z + 3));
    const added = await page.$('[data-room-id="coffee1"]') ? await room('coffee1') : null;
    if (!added) errors.push('Kéo từ danh sách vào sơ đồ không thêm phòng');
    await undo();
    await undo();
    if (!(await page.$('[data-room-id="coffee1"]'))) errors.push('Ctrl+Z không trả lại phòng đã bỏ');

    // Chỉnh tỉ lệ sa bàn: bấm 2 điểm cách 10 m trên hình, nhập 5 m thì tỉ lệ tăng gấp đôi
    await clickByText(page, 'button', 'Chỉnh tỉ lệ sa bàn');
    await page.waitForSelector('[data-testid=calibration]');
    const scale = async () => Number((await page.$eval('[data-testid=calibration]', (el) => el.innerText)).match(/Tỉ lệ hiện tại: ([\d.]+)/)?.[1]);
    const ppm0 = await scale();
    const p1 = await client(0, 0);
    const p2 = await client(10, 0);
    await page.mouse.click(p1.x, p1.y);
    await sleep(100);
    await page.mouse.click(p2.x, p2.y);
    await page.waitForSelector('#cal-m');
    await page.type('#cal-m', '5');
    await clickByText(page, 'button', 'Áp dụng tỉ lệ');
    await sleep(150);
    await clickByText(page, 'button', 'Chỉnh tỉ lệ sa bàn');
    await page.waitForSelector('[data-testid=calibration]');
    const ppm1 = await scale();
    console.log(`tỉ lệ sa bàn: ${ppm0} -> ${ppm1}`);
    if (Math.abs(ppm1 - ppm0 * 2) > ppm0 * 0.02) errors.push(`Chỉnh tỉ lệ sai: ${ppm0} -> ${ppm1}`);
    await shot('calibrated');
    await clickByText(page, 'button', 'Chỉnh tỉ lệ sa bàn');
    await undo();

    // Sửa dở rồi rời màn hình: phải hỏi lại
    await page.keyboard.press('KeyR');
    await sleep(120);
    await clickByText(page, 'nav button', 'Sao lưu');
    await page.waitForSelector('[role=dialog]', { timeout: 5000 }).catch(() => errors.push('Sửa dở rồi rời màn hình mà không hỏi lại'));
    await clickByText(page, '[role=dialog] button', 'Tiếp tục sửa');
    await sleep(200);

    // Hai trang cùng mở: trang sau lưu bản cũ thì nhận 409
    await page.keyboard.press('KeyR');
    await sleep(120);
    const other = await browser.newPage();
    await other.setViewport({ width: 1400, height: 900 });
    await other.goto(`${BASE_URL}/admin`, { waitUntil: 'load', timeout: 60000 });
    await other.waitForSelector('nav', { timeout: 30000 });
    await openEditor(other);
    await page.bringToFront();
    await clickByText(page, 'button', 'Lưu nháp');
    await waitText(page, 'Đã lưu nháp');
    await other.bringToFront();
    await dragWorld('onehub', 1, 0, other);
    await clickByText(other, 'button', 'Lưu nháp');
    await waitText(other, 'Có người vừa sửa, tải lại để xem').catch(() => errors.push('Lưu bản cũ không báo 409'));
    await clickByText(other, 'button', 'Tải lại').catch(() => errors.push('Không có nút Tải lại sau 409'));
    await sleep(300);
    await clickByText(other, '[role=dialog] button', 'Bỏ thay đổi').catch(() => errors.push('Tải lại khi đang sửa mà không hỏi lại'));
    await other.waitForFunction(() => !document.body.innerText.includes('Có người vừa sửa'), { timeout: 15000 }).catch(() => errors.push('Tải lại không xoá thông báo 409'));
    await other.close();
  },

  // Trang quản trị: đăng nhập, tải ảnh lên, sửa tiêu đề, xoá. Cần ADMIN_PASSWORD.
  async 'admin-images'(page, shot, errors) {
    if (!ADMIN_PASSWORD) { errors.push('Thiếu ADMIN_PASSWORD'); return; }
    const waitText = (needle, timeout = 20000) =>
      page.waitForFunction((n) => document.body.innerText.includes(n), { timeout }, needle);
    const clickByText = async (selector, label) => {
      const h = await page.evaluateHandle((sel, l) => [...document.querySelectorAll(sel)].find((b) => b.innerText.trim() === l), selector, label);
      const el = h.asElement();
      if (!el) throw new Error(`Không thấy nút "${label}"`);
      await el.click();
    };
    const bad = [];
    page.on('response', (r) => { if (r.status() >= 400 && !r.url().includes('/favicon.ico')) bad.push(`${r.status()} ${r.url()}`); });

    await page.goto(`${BASE_URL}/admin`, { waitUntil: 'load', timeout: 60000 });
    await adminLogin(page, 'sai-mat-khau');
    await page.waitForSelector('[role=alert]', { timeout: 10000 }).catch(() => errors.push('Sai mật khẩu mà không báo lỗi'));
    await shot('login-wrong');
    await page.$eval('#admin-password', (el) => { el.value = ''; });
    await adminLogin(page);
    await waitText('Kho ảnh').catch(() => errors.push('Đăng nhập đúng mà không thấy Kho ảnh'));
    await page.waitForSelector('input[data-testid=image-input]', { timeout: 20000 });
    await shot('library-empty');

    // Tệp không phải ảnh: báo lỗi trong trình duyệt, không gửi lên máy chủ
    const uploadsSeen = [];
    page.on('request', (r) => { if (r.url().includes('/api/upload')) uploadsSeen.push(r.url()); });
    await (await page.$('input[data-testid=image-input]')).uploadFile(path.resolve('tests/fixtures/img/not-image.jpg'));
    await waitText('không phải ảnh').catch(() => errors.push('Không thấy thông báo "không phải ảnh" cho not-image.jpg'));
    if (uploadsSeen.length) errors.push('not-image.jpg bị gửi lên máy chủ');

    // Ảnh thật
    await (await page.$('input[data-testid=image-input]')).uploadFile(path.resolve('tests/fixtures/img/sample.jpg'));
    await page.waitForSelector('[data-testid=image-grid] button[data-image-id]', { timeout: 30000 }).catch(() => errors.push('Ảnh tải lên không hiện trong lưới'));
    const imageId = await page.$eval('[data-testid=image-grid] button[data-image-id]', (el) => el.dataset.imageId).catch(() => null);
    if (!imageId) return;
    await shot('uploaded');

    const title = 'Giải Nhất 🏆 Sáng tạo';
    await page.click(`button[data-image-id="${imageId}"]`);
    await page.waitForSelector('#img-title');
    await page.click('#img-title', { clickCount: 3 });
    await page.type('#img-title', title);
    await page.type('#img-tag', 'Đồ án sinh viên');
    await page.type('#img-caption', 'Mô tả ngắn');
    await page.type('#img-description', 'Nội dung chi tiết dòng 1\nDòng 2');
    await page.type('#img-achievement', 'Dòng một\nDòng hai');
    const previewHasDesc = await page.$eval('[data-testid=img-live-preview]', (el) => el.innerText.includes('Nội dung chi tiết dòng 1')).catch(() => false);
    if (!previewHasDesc) errors.push('Live preview không hiển thị nội dung mô tả vừa nhập');
    await shot('editing');
    await page.click('[data-testid=edit-panel] button[type=submit]');
    await waitText('Đã lưu').catch(() => errors.push('Lưu tiêu đề không báo "Đã lưu"'));

    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector(`button[data-image-id="${imageId}"]`, { timeout: 20000 }).catch(() => errors.push('Tải lại thì mất ảnh'));
    const hasDescBadge = await page.$eval(`button[data-image-id="${imageId}"]`, (el) => el.innerText.includes('Đã có mô tả')).catch(() => false);
    if (!hasDescBadge) errors.push('Sau khi tải lại thẻ ảnh không hiển thị "Đã có mô tả"');
    const tileText = await page.$eval(`button[data-image-id="${imageId}"]`, (el) => el.innerText).catch(() => '');
    if (!tileText.includes(title)) errors.push(`Tiêu đề không còn sau khi tải lại: ${JSON.stringify(tileText)}`);

    const status = await page.evaluate(async (id) => (await fetch(`/uploads/${id}-512.webp`, { cache: "no-store" })).status, imageId);
    if (status !== 200) errors.push(`/uploads/${imageId}-512.webp trả ${status}`);

    // Sửa dở rồi bấm sang ảnh khác: phải hỏi lại, không mất chữ đã gõ
    await (await page.$('input[data-testid=image-input]')).uploadFile(path.resolve('tests/fixtures/img/sample.jpg'));
    await page.waitForFunction(() => document.querySelectorAll('[data-testid=image-grid] button[data-image-id]').length === 2, { timeout: 30000 }).catch(() => errors.push('Ảnh thứ hai không hiện trong lưới'));
    const otherId = await page.evaluate((id) => [...document.querySelectorAll('[data-testid=image-grid] button[data-image-id]')].map((b) => b.dataset.imageId).find((x) => x !== id), imageId);
    if (!otherId) return;
    await page.click(`button[data-image-id="${imageId}"]`);
    await page.waitForSelector('#img-title');
    await page.click('#img-title');
    await page.keyboard.press('End');
    await page.type('#img-title', ' (sửa dở)');
    await page.click(`button[data-image-id="${otherId}"]`);
    await page.waitForSelector('[role=dialog]', { timeout: 5000 }).catch(() => errors.push('Sửa dở rồi bấm ảnh khác mà không hỏi lại'));
    await shot('discard-dialog');
    await clickByText('[role=dialog] button', 'Tiếp tục sửa');
    await sleep(200);
    if (await page.$('[role=dialog]')) errors.push('Tiếp tục sửa không đóng hộp thoại');
    const kept = await page.$eval('#img-title', (el) => el.value);
    if (!kept.endsWith(' (sửa dở)')) errors.push(`Tiếp tục sửa làm mất chữ đã gõ: ${JSON.stringify(kept)}`);
    await clickByText('nav button', 'Đổi mật khẩu');
    await page.waitForSelector('[role=dialog]', { timeout: 5000 }).catch(() => errors.push('Sửa dở rồi rời bằng menu trái mà không hỏi lại'));
    await page.keyboard.press('Escape');
    await sleep(200);
    if (!(await page.$('#img-title'))) errors.push('Esc/Tiếp tục sửa ở menu trái làm rời màn hình');
    await page.click(`button[data-image-id="${otherId}"]`);
    await page.waitForSelector('[role=dialog]');
    await clickByText('[role=dialog] button', 'Bỏ thay đổi');
    await page.waitForFunction((id) => document.querySelector('#img-title') && document.querySelector('[data-testid=edit-panel] img')?.src.includes(id), { timeout: 5000 }, otherId).catch(() => errors.push('Bỏ thay đổi không chuyển sang ảnh kia'));
    const switched = await page.$eval('#img-title', (el) => el.value);
    if (switched.includes('(sửa dở)')) errors.push('Sau khi bỏ thay đổi, chữ dở vẫn còn');
    // ảnh sạch: bấm sang ảnh khác không hỏi
    await page.click(`button[data-image-id="${imageId}"]`);
    await sleep(200);
    if (await page.$('[role=dialog]')) errors.push('Chưa sửa gì mà vẫn hỏi lại');

    // Xoá: hộp thoại trong trang, Esc đóng, rồi xoá thật
    await page.waitForSelector('[data-testid=edit-panel]');
    await clickByText('[data-testid=edit-panel] button', 'Xoá ảnh');
    await page.waitForSelector('[role=dialog]');
    await shot('delete-dialog');
    await page.keyboard.press('Escape');
    await sleep(200);
    if (await page.$('[role=dialog]')) errors.push('Esc không đóng hộp thoại xoá');
    await clickByText('[data-testid=edit-panel] button', 'Xoá ảnh');
    await page.waitForSelector('[role=dialog]');
    await clickByText('[role=dialog] button', 'Xoá ảnh');
    await page.waitForFunction((id) => !document.querySelector(`button[data-image-id="${id}"]`), { timeout: 15000 }, imageId).catch(() => errors.push('Xoá xong ảnh vẫn còn trong lưới'));
    const after = await page.evaluate(async (id) => (await fetch(`/uploads/${id}-512.webp`, { cache: "no-store" })).status, imageId);
    if (after !== 404) errors.push(`Sau khi xoá, /uploads/${imageId}-512.webp trả ${after} (cần 404)`);
    await shot('after-delete');

    // Tải lên và xoá hàng loạt (otherId + 2 ảnh mới = 3 ảnh)
    await (await page.$('input[data-testid=image-input]')).uploadFile(
      path.resolve('tests/fixtures/img/sample.jpg'),
      path.resolve('tests/fixtures/img/sample.jpg'),
    );
    await page.waitForFunction(
      () => document.querySelectorAll('[data-testid=image-grid] button[data-image-id]').length === 3,
      { timeout: 30000 },
    ).catch(() => errors.push('Tải lên hàng loạt 2 ảnh không đủ 3 ảnh trong lưới'));
    await clickByText('[data-testid=bulk-toolbar] button', 'Chọn tất cả');
    await waitText('Đã chọn 3 ảnh').catch(() => errors.push('Chọn tất cả không hiển thị "Đã chọn 3 ảnh"'));
    await page.click('[data-testid=bulk-delete-btn]');
    await page.waitForSelector('[role=dialog]', { timeout: 10000 }).catch(() => errors.push('Không mở hộp thoại xác nhận xoá hàng loạt'));
    await clickByText('[role=dialog] button', 'Xoá ảnh');
    await waitText('Đã xoá 3 ảnh khỏi kho.').catch(() => errors.push('Xoá hàng loạt không báo "Đã xoá 3 ảnh khỏi kho."'));
    await page.waitForFunction(
      () => document.querySelectorAll('[data-testid=image-grid] button[data-image-id]').length === 0,
      { timeout: 15000 },
    ).catch(() => errors.push('Sau khi xoá hàng loạt lưới vẫn còn ảnh'));

    // Đăng xuất quay về form đăng nhập
    await clickByText('nav button', 'Đăng xuất');
    await page.waitForSelector('#admin-password', { timeout: 10000 }).catch(() => errors.push('Đăng xuất không quay về form đăng nhập'));
    const unexpected = bad.filter((b) => !b.startsWith('401 ') && !b.startsWith('404 '));
    if (unexpected.length) errors.push(`Phản hồi lỗi bất ngờ: ${unexpected.join(' | ')}`);
  },

  // Tầng & thang máy, Sao lưu: đổi trạng thái tầng 2, xuất bản, khôi phục bản sao lưu. Cần ADMIN_PASSWORD.
  // Kết thúc trả bản nháp và bản đã xuất bản về "Mở" nên chạy lại được.
  async floors(page, shot, errors) {
    if (!ADMIN_PASSWORD) { errors.push('Thiếu ADMIN_PASSWORD'); return; }
    const clickByText = async (selector, label) => {
      const h = await page.evaluateHandle((sel, l) => [...document.querySelectorAll(sel)].find((b) => b.innerText.trim() === l), selector, label);
      const el = h.asElement();
      if (!el) throw new Error(`Không thấy nút "${label}"`);
      await el.click();
    };
    const waitText = (needle, timeout = 20000) => page.waitForFunction((n) => document.body.innerText.includes(n), { timeout }, needle);
    const siteStatus = (id) => page.evaluate(async (fid) => {
      const site = await (await fetch('/data/site.json', { cache: 'no-store' })).json();
      return site.floors.find((f) => f.id === fid)?.status;
    }, id);
    const openFloors = async () => {
      await clickByText('nav button', 'Tầng & thang máy');
      await page.waitForSelector('[data-floor-id="2"]', { timeout: 30000 });
    };
    const setStatus = async (v) => { await page.select('#flr-status-2', v); await sleep(100); };
    const retype = async (sel, text) => {
      await page.$eval(sel, (el) => { el.focus(); el.select(); });
      await page.type(sel, text);
    };

    // Dòng "[error] ... 404" trong log là /favicon.ico (ứng dụng chưa có favicon), không phải lỗi của màn này; 404 khác thì báo lỗi.
    page.on('response', (r) => { if (r.status() === 404 && !r.url().endsWith('/favicon.ico')) errors.push(`404 bất ngờ: ${r.url()}`); });
    // Mọi tầng (1, 2, 3, 9) đã có file khung: giả lập "Khung 2 chưa có file" bằng cách bỏ '2' khỏi danh sách khung của /api/rooms.
    await page.setRequestInterception(true);
    page.on('request', async (req) => {
      if (new URL(req.url()).pathname !== '/api/rooms') return req.continue();
      const cookie = (await page.cookies()).map((c) => `${c.name}=${c.value}`).join('; ');
      const r = await fetch(req.url(), { headers: { cookie } });
      const body = await r.json();
      if (Array.isArray(body.shells)) body.shells = body.shells.filter((id) => id !== '2');
      return req.respond({ status: r.status, contentType: 'application/json', body: JSON.stringify(body) });
    });
    await page.goto(`${BASE_URL}/admin`, { waitUntil: 'load', timeout: 60000 });
    await adminLogin(page);
    await page.waitForSelector('nav', { timeout: 30000 });
    await openFloors();
    await shot('list');

    const rooms1 = await page.$eval('[data-floor-id="1"] [data-testid=floor-rooms]', (el) => el.innerText);
    if (!/\d+ phòng/.test(rooms1)) errors.push(`Tóm tắt số phòng tầng 1 sai: ${rooms1}`);
    const shellText = await page.$eval('#flr-shell-2', (el) => el.selectedOptions[0].innerText);
    if (!shellText.includes('thiếu file khung')) errors.push(`Khung chưa có file không được đánh dấu: ${shellText}`);

    // Tỉ lệ khung ngoài 0,5–3 bị chặn
    await retype('#flr-scale-2', '5');
    await clickByText('button', 'Xuất bản');
    await page.waitForSelector('[role=alert]', { timeout: 5000 }).catch(() => errors.push('Tỉ lệ khung 5 không bị chặn'));
    if (!(await page.$eval('[data-floor-id="2"]', (el) => el.innerText.includes('từ 0.5 đến 3')))) errors.push('Không hiện lỗi tỉ lệ khung');
    await retype('#flr-scale-2', '1');

    // Thêm tầng: trùng mã bị chặn, mã mới dùng khung 3
    await retype('#flr-new-id', '1');
    await clickByText('button', 'Thêm tầng');
    await waitText('Mã tầng này đã có').catch(() => errors.push('Mã tầng trùng không bị chặn'));
    await retype('#flr-new-id', 'tmp x');
    await clickByText('button', 'Thêm tầng');
    await waitText('Mã tầng chỉ gồm').catch(() => errors.push('Mã tầng sai ký tự không bị chặn'));
    await retype('#flr-new-id', 'tmp');
    await clickByText('button', 'Thêm tầng');
    await page.waitForSelector('[data-floor-id="tmp"]', { timeout: 5000 }).catch(() => errors.push('Thêm tầng mới không hiện thẻ'));
    const newShell = await page.$eval('#flr-shell-tmp', (el) => el.value).catch(() => '');
    if (newShell !== '3') errors.push(`Tầng mới phải dùng khung 3, đang là "${newShell}"`);
    await shot('added');

    // Tải ảnh sa bàn: lưu địa chỉ ảnh -1600, không phải mã trơn
    const png = path.join(OUT_DIR, 'floors-plan.png');
    writeFileSync(png, makePng(64, 48));
    const input = await page.$('#flr-plan-tmp');
    await input.uploadFile(png);
    await page.waitForSelector('[data-floor-id="tmp"] [data-testid=plan-preview]', { timeout: 30000 }).catch(() => errors.push('Tải ảnh sa bàn xong mà không thấy ảnh'));
    const src = await page.$eval('[data-floor-id="tmp"] [data-testid=plan-preview]', (el) => el.getAttribute('src')).catch(() => '');
    const m = /^\/uploads\/([^/]+)-1600\.webp$/.exec(src);
    if (!m) errors.push(`plan.image phải là /uploads/<id>-1600.webp, đang là "${src}"`);
    else {
      const del = await page.evaluate(async (id) => {
        const got = (await fetch(`/uploads/${id}-1600.webp`, { cache: 'no-store' })).status;
        const res = await fetch(`/api/images/${id}`, { method: 'DELETE' });
        return { got, del: res.status };
      }, m[1]);
      if (del.got !== 200) errors.push(`Ảnh sa bàn trả ${del.got} (cần 200)`);
      if (del.del !== 200) console.log(`Dọn ảnh thử trả ${del.del}`);
    }

    // Có thay đổi chưa lưu thì rời màn hình phải hỏi; tải lại để bỏ các thay đổi thử
    await clickByText('nav button', 'Sao lưu');
    await page.waitForSelector('[role=dialog]', { timeout: 5000 }).catch(() => errors.push('Sửa dở rồi rời màn hình mà không hỏi'));
    await page.keyboard.press('Escape');
    // Còn chỉnh sửa chưa lưu nên trình duyệt hỏi "Rời trang?" (beforeunload) – đồng ý để bỏ thay đổi thử
    let askedBeforeUnload = false;
    page.once('dialog', (d) => { askedBeforeUnload = d.type() === 'beforeunload'; d.accept(); });
    await page.reload({ waitUntil: 'load', timeout: 60000 });
    if (!askedBeforeUnload) errors.push('Tải lại khi còn sửa dở mà trình duyệt không hỏi rời trang');
    await page.waitForSelector('nav', { timeout: 30000 });
    await openFloors();
    if (await page.$('[data-floor-id="tmp"]')) errors.push('Tầng thử vẫn còn sau khi tải lại mà chưa lưu');

    // Đưa về trạng thái chuẩn "Mở", đã xuất bản
    if ((await page.$eval('#flr-status-2', (el) => el.value)) !== 'open' || (await siteStatus('2')) !== 'open') {
      await setStatus('open');
      await clickByText('button', 'Xuất bản');
      await waitText('Đã xuất bản');
      await page.reload({ waitUntil: 'load', timeout: 60000 });
      await page.waitForSelector('nav', { timeout: 30000 });
      await openFloors();
    }

    // Đổi tầng 2 sang "Sắp mở" rồi xuất bản
    await setStatus('soon');
    await clickByText('button', 'Xuất bản');
    await waitText('Đã xuất bản').catch(() => errors.push('Xuất bản không báo thành công'));
    if ((await siteStatus('2')) !== 'soon') errors.push('Sau khi xuất bản, /data/site.json tầng 2 không phải soon');
    await shot('published-soon');

    // Khôi phục bản sao lưu site mới nhất (bản trước khi xuất bản)
    await clickByText('nav button', 'Sao lưu');
    await page.waitForSelector('[data-kind=site] [data-backup-file]', { timeout: 20000 });
    await shot('backups');
    await (await page.$('[data-kind=site] [data-backup-file] button')).click();
    await page.waitForSelector('[role=dialog]', { timeout: 5000 });
    await shot('restore-dialog');
    await page.keyboard.press('Escape');
    await sleep(200);
    if (await page.$('[role=dialog]')) errors.push('Esc không đóng hộp thoại khôi phục');
    if ((await siteStatus('2')) !== 'soon') errors.push('Huỷ khôi phục mà dữ liệu vẫn bị đổi');
    await (await page.$('[data-kind=site] [data-backup-file] button')).click();
    await page.waitForSelector('[role=dialog]', { timeout: 5000 });
    await clickByText('[role=dialog] button', 'Khôi phục');
    await waitText('Đã khôi phục bản').catch(() => errors.push('Khôi phục không báo thành công'));
    if ((await siteStatus('2')) !== 'open') errors.push('Sau khi khôi phục, /data/site.json tầng 2 không về open');

    // Khôi phục site cũng thay phần site của bản nháp: bản nháp (và màn Tầng sau khi tải lại) phải về "Mở"
    const draftStatus = await page.evaluate(async () => {
      const d = await (await fetch('/api/layout/draft', { cache: 'no-store' })).json();
      return d.site.floors.find((f) => f.id === '2')?.status;
    });
    if (draftStatus !== 'open') errors.push(`Sau khi khôi phục, bản nháp tầng 2 là "${draftStatus}" (cần open)`);
    await page.reload({ waitUntil: 'load', timeout: 60000 });
    await page.waitForSelector('nav', { timeout: 30000 });
    await openFloors();
    if ((await page.$eval('#flr-status-2', (el) => el.value)) !== 'open') errors.push('Sau khi khôi phục và tải lại, màn Tầng vẫn hiện Sắp mở');

    // Đổi mật khẩu: màn hình có sẵn
    await clickByText('nav button', 'Đổi mật khẩu');
    await page.waitForSelector('input[type=password]', { timeout: 5000 }).catch(() => errors.push('Không mở được màn Đổi mật khẩu'));
    await shot('password');
  },

  // Kiểm tra luồng admin 3D đầy đủ: Tour 360° -> Sửa phòng (Điểm thông tin + Đạo cụ 3D) -> Giao diện & 3D -> Tour live.
  async 'admin-3d-full'(page, shot, errors) {
    if (!ADMIN_PASSWORD) { errors.push('Thiếu ADMIN_PASSWORD'); return; }
    const waitText = (needle, timeout = 30000) => page.waitForFunction((n) => document.body.innerText.includes(n), { timeout }, needle);
    const clickByText = async (selector, label) => {
      const h = await page.evaluateHandle((sel, l) => [...document.querySelectorAll(sel)].find((b) => b.innerText.trim() === l), selector, label);
      const el = h.asElement();
      if (!el) throw new Error(`Không thấy nút "${label}"`);
      await el.click();
      await sleep(250);
    };
    const fetchJson = (u) => page.evaluate((x) => fetch(x, { cache: 'no-store' }).then((r) => r.json()), u);

    const panoPath = path.join(OUT_DIR, 'tmp-pano.png');
    writeFileSync(panoPath, makePng(32, 16));

    await page.goto(`${BASE_URL}/admin`, { waitUntil: 'load', timeout: 60000 });
    await adminLogin(page);
    await page.waitForSelector('nav', { timeout: 30000 });
    const initialDraft = await fetchJson('/api/layout/draft');

    // 1. Màn "Tour 360°": thêm trạm, tải ảnh panorama (assetOnly=1), lưu nháp
    await clickByText('nav button', 'Tour 360°');
    await page.waitForSelector('[data-testid=tour360-editor]', { timeout: 30000 });
    await page.click('[data-testid=add-pano-node]');
    const panoInput = await page.waitForSelector('input[aria-label="Tải ảnh Panorama 360°"]', { timeout: 10000 });
    await panoInput.uploadFile(panoPath);
    await waitText('Đã tải ảnh Panorama 360°.');
    await clickByText('button', 'Lưu nháp');
    await waitText('Đã lưu nháp.');
    await shot('tour360');

    // 2. Màn "Sửa phòng": thêm điểm thông tin động + thêm đạo cụ bục trưng bày, lưu nháp
    await clickByText('nav button', 'Sửa phòng');
    await page.waitForSelector('#re-piece', { timeout: 60000 });
    await page.select('#re-piece', 'room:admissions');
    await page.waitForSelector('[data-testid=wall-elevation]', { timeout: 60000 });
    await page.click('[role=tab][data-mode=content]');
    await page.waitForSelector('[data-testid=room-content]', { timeout: 10000 });
    await page.click('[data-testid=add-info-point]');
    await page.waitForSelector('#rc-title', { timeout: 10000 });
    await page.click('[role=tab][data-mode=props]');
    await page.waitForSelector('[data-testid=room-props-panel]', { timeout: 10000 });
    await page.click('[data-testid=add-prop-pedestal]');
    await page.waitForSelector('[data-testid=prop-inspector]', { timeout: 10000 });
    await clickByText('button', 'Lưu nháp');
    await waitText('Đã lưu nháp.');
    await shot('room-props');

    // 3. Màn "Giao diện & 3D": chọn preset môi trường, thêm điểm dừng hành trình, xuất bản
    await clickByText('nav button', 'Giao diện & 3D');
    await page.waitForSelector('[data-testid=tour-settings]', { timeout: 30000 });
    await clickByText('[role=tab]', 'Ánh sáng & Môi trường 3D');
    await page.waitForSelector('[data-testid=env-preset-exhibition]', { timeout: 10000 });
    await page.click('[data-testid=env-preset-exhibition]');
    await clickByText('[role=tab]', 'Hành trình tự động');
    await page.waitForSelector('[data-testid=add-waypoint]', { timeout: 10000 });
    await page.click('[data-testid=add-waypoint]');
    await clickByText('button', 'Xuất bản');
    await waitText('Đã xuất bản');
    await shot('settings');

    const pubSite = await fetchJson('/data/site.json');
    const pubLayout = await fetchJson('/data/layout.json');
    if (!pubSite.tour360?.nodes?.length) errors.push('site.json thiếu tour360.nodes sau xuất bản');
    if (pubSite.settings?.environment?.preset !== 'exhibition') errors.push('site.json thiếu settings.environment.preset = exhibition');
    if (!pubSite.settings?.waypoints?.length) errors.push('site.json thiếu settings.waypoints sau xuất bản');
    if (!pubLayout.roomOverrides?.admissions?.customPoints?.length) errors.push('layout.json thiếu customPoints của admissions');
    if (!pubLayout.roomOverrides?.admissions?.props?.length) errors.push('layout.json thiếu props của admissions');

    // 4. Mở tour thật, kiểm tra Hành trình gợi ý hoạt động không lỗi
    const browser = page.browser();
    const t = await browser.newPage();
    await t.setCacheEnabled(false);
    t.on('pageerror', (e) => errors.push(`tour pageerror: ${e.message}`));
    await t.setViewport({ width: 1400, height: 900 });
    await t.goto(`${BASE_URL}/?floor=1`, { waitUntil: 'load', timeout: 60000 });
    await waitForCanvas(t);
    const picker = await t.$('[data-testid=character-picker]');
    if (picker) {
      const goBtn = await t.evaluateHandle(() => [...document.querySelectorAll('[data-testid=character-picker] button')].find((b) => b.innerText.includes('Đi tham quan')));
      const el = goBtn.asElement();
      if (el) { await el.click(); await sleep(300); }
    }
    const menuBtn = await t.waitForSelector('button[aria-label="Menu"]', { timeout: 15000 });
    await menuBtn.click();
    const startGuided = await t.waitForSelector('[data-testid=guided-tour-start]', { timeout: 10000 });
    await startGuided.click();
    await t.waitForSelector('[data-testid=guided-tour-bar]', { timeout: 10000 });
    await sleep(600);
    await t.screenshot({ path: path.join(OUT_DIR, 'admin-3d-full-tour.png') });
    await t.close();

    // 5. Trả lại trạng thái sạch ban đầu cho bản nháp và bản xuất bản
    await page.bringToFront();
    const restoreRes = await page.evaluate(async (site, layout) => {
      const cur = await (await fetch('/api/layout/draft', { cache: 'no-store' })).json();
      const put = await fetch('/api/layout/draft', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ revision: cur.revision, site, layout }),
      });
      if (!put.ok) return { ok: false, step: 'put', status: put.status };
      const { revision } = await put.json();
      const pub = await fetch('/api/layout/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ revision }),
      });
      return { ok: pub.ok, step: 'publish', status: pub.status };
    }, initialDraft.site, initialDraft.layout);
    if (!restoreRes.ok) errors.push(`Không khôi phục được trạng thái sạch: ${JSON.stringify(restoreRes)}`);
  },

  // Trang chủ vào thẳng tour 3D, không còn bảng "Không gian Văn hóa Hồ Chí Minh" che phía trước
  async 'home-tour'(page, shot, errors) {
    await page.goto(`${BASE_URL}/`, { waitUntil: 'load', timeout: 60000 });
    await waitForCanvas(page);
    await page.waitForSelector('[data-floor-id]:not([data-floor-id=""])', { timeout: 45000 });
    await sleep(1500);
    if (await page.$('[data-testid="cultural-portal"]')) errors.push('Trang chủ vẫn hiện bảng Không gian Văn hóa');
    if (await page.$('[data-testid="open-cultural-portal"]')) errors.push('Tour 3D vẫn còn nút mở bảng Không gian Văn hóa');
    await shot('desktop');
  },
  // Trợ giúp: mở bằng nút và phím H, tìm kiếm, phím gõ trong hộp không điều khiển tour, Esc đóng; cùng hộp ở màn quản trị.
  async help(page, shot, errors) {
    const open = () => page.$eval('[data-testid="help-center"]', (d) => d.open).catch(() => false);
    const text = () => page.$eval('[data-testid="help-center"]', (d) => d.innerText);
    await page.goto(`${BASE_URL}/`, { waitUntil: 'load', timeout: 60000 });
    await waitForCanvas(page);
    await page.click('[data-testid="help-toggle"]');
    await sleep(300);
    if (!(await open())) errors.push('Nút ? không mở trợ giúp');
    await shot('tour');
    const view = () => page.$eval('[data-testid="view-toggle"]', (b) => b.dataset.view);
    const before = await view();
    await page.keyboard.press('v');
    if ((await view()) !== before) errors.push('Phím V trong trợ giúp vẫn đổi góc nhìn');
    await page.type('[data-testid="help-center"] input', 'khong nghe nhac');
    await sleep(200);
    if (!(await text()).includes('Trình duyệt chỉ cho phát nhạc')) errors.push('Tìm không dấu không ra câu về nhạc');
    await shot('tour-search');
    await page.keyboard.press('Escape');
    if (await open()) await page.keyboard.press('Escape'); // ô search: Esc đầu có thể chỉ xoá chữ
    await sleep(200);
    if (await open()) errors.push('Esc không đóng trợ giúp');
    await page.keyboard.press('h');
    await sleep(200);
    if (!(await open())) errors.push('Phím H không mở trợ giúp');
    await page.keyboard.press('Escape');

    await page.setViewport({ width: 375, height: 740, isMobile: true, hasTouch: true });
    await sleep(1500);
    await shot('mobile-hud');
    await page.click('[data-testid="help-toggle"]');
    await sleep(300);
    await shot('mobile');
    await page.keyboard.press('Escape');
    await page.setViewport({ width: 1400, height: 900 });

    if (!ADMIN_PASSWORD) { errors.push('Thiếu ADMIN_PASSWORD'); return; }
    await page.goto(`${BASE_URL}/admin?screen=rooms`, { waitUntil: 'load', timeout: 60000 });
    await page.waitForSelector('#admin-password', { timeout: 30000 });
    await page.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.innerText.includes('Không đăng nhập được'))?.click());
    await sleep(300);
    if (!(await open())) errors.push('Màn đăng nhập không mở được trợ giúp');
    await shot('login');
    await page.keyboard.press('Escape');
    await sleep(200);
    await adminLogin(page);
    await page.waitForSelector('[data-testid="admin-help"]', { timeout: 60000 });
    await page.click('[data-testid="admin-help"]');
    await sleep(300);
    if (!(await text()).includes('Lỗi và cảnh báo khác nhau')) errors.push('Trợ giúp quản trị không mở đúng mục Sửa phòng');
    await shot('admin');
    await page.type('[data-testid="help-center"] input', 'xoa anh');
    await sleep(200);
    await shot('admin-search');
    await page.evaluate(() => [...document.querySelectorAll('[data-testid="help-center"] button')].find((b) => b.innerText === 'Mở màn hình này')?.click());
    await sleep(500);
    if (await open()) errors.push('Mở màn hình không đóng trợ giúp');
    if (new Set(await page.$$eval('[aria-current="page"]', (e) => e.map((x) => x.innerText.trim()))).has('Sửa phòng')) errors.push('Nút Mở màn hình này không chuyển màn');
  },
};

async function main() {
  const name = process.argv[2];
  const run = scenarios[name];
  if (!run) {
    console.error(`Kịch bản không có: ${name}. Có: ${Object.keys(scenarios).join(', ')}`);
    process.exit(2);
  }
  mkdirSync(OUT_DIR, { recursive: true });
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--window-size=1400,900'],
    defaultViewport: { width: 1400, height: 900 },
  });
  const errors = [];
  const logs = [];
  try {
    const page = await browser.newPage();
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      const t = `[${m.type()}] ${m.text()}`;
      logs.push(t);
      if (m.type() === 'error' || m.type() === 'warn') console.log(t);
    });
    page.on('requestfailed', (r) => console.log(`requestfailed: ${r.url()} ${r.failure()?.errorText}`));
    const shot = (label) => page.screenshot({ path: path.join(OUT_DIR, `${name}-${label}.png`) });
    await run(page, shot, errors, logs);
  } finally {
    await browser.close();
  }
  if (errors.length) {
    console.error(`FAIL ${name}:\n- ${errors.join('\n- ')}`);
    process.exit(1);
  }
  console.log(`OK ${name}`);
}

main().catch((e) => {
  console.error(`FAIL: ${e.stack || e}`);
  process.exit(1);
});
