// Kiểm tra giao diện bằng Chrome thật (puppeteer-core). Dùng: node scripts/smoke.mjs <kịch bản>
// Biến môi trường: BASE_URL (mặc định http://localhost:3011), CHROME_PATH.
import { mkdirSync, readFileSync } from 'node:fs';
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

const scenarios = {
  async floor1(page, shot, errors, logs) {
    await page.goto(BASE_URL, { waitUntil: 'load', timeout: 60000 });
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

    const placeholders = logs.filter((l) => l.includes('dùng hộp giữ chỗ'));
    console.log(`phòng giữ chỗ: ${placeholders.length ? placeholders.join(' | ') : '(không)'}`);
    const others = placeholders.filter((l) => !l.includes('sanh3'));
    if (others.length) errors.push(`Phòng không nạp được: ${others.join(' | ')}`);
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
    await page.type('#img-caption', 'Mô tả ngắn');
    await page.type('#img-achievement', 'Dòng một\nDòng hai');
    await shot('editing');
    await page.click('[data-testid=edit-panel] button[type=submit]');
    await waitText('Đã lưu').catch(() => errors.push('Lưu tiêu đề không báo "Đã lưu"'));

    await page.reload({ waitUntil: 'load' });
    await page.waitForSelector(`button[data-image-id="${imageId}"]`, { timeout: 20000 }).catch(() => errors.push('Tải lại thì mất ảnh'));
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

    // Đăng xuất quay về form đăng nhập
    await clickByText('nav button', 'Đăng xuất');
    await page.waitForSelector('#admin-password', { timeout: 10000 }).catch(() => errors.push('Đăng xuất không quay về form đăng nhập'));
    const unexpected = bad.filter((b) => !b.startsWith('401 ') && !b.startsWith('404 '));
    if (unexpected.length) errors.push(`Phản hồi lỗi bất ngờ: ${unexpected.join(' | ')}`);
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
