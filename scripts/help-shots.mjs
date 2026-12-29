// Chụp ảnh minh hoạ cho từng bước trong data/helpContent.js → public/help/<tên>.webp + data/helpImages.json (kích thước ảnh).
// Dùng: chạy `npm run dev:test` với STORAGE_DIR là bản sao dữ liệu có ảnh mẫu, rồi `node scripts/help-shots.mjs [tên ảnh hoặc nhóm…]`
// (cùng ADMIN_PASSWORD). Không bấm Lưu hay Xuất bản; bước dựng phòng dùng phản hồi giả nên không ghi gì vào public/rooms.
import { mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
import sharp from 'sharp';

const BASE = process.env.BASE_URL || 'http://localhost:3130';
const CHROME = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const PASSWORD = process.env.ADMIN_PASSWORD;
const OUT = 'public/help';
const MANIFEST = 'data/helpImages.json';
const only = new Set(process.argv.slice(2)); // tên ảnh (rooms-2) hoặc cả nhóm (rooms)
const want = (name) => !only.size || only.has(name) || only.has(name.split('-')[0]);
const wantGroup = (g) => !only.size || [...only].some((n) => n === g || n.startsWith(`${g}-`));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const VIEW = { width: 1360, height: 860, deviceScaleFactor: 1.5 };

mkdirSync(OUT, { recursive: true });
let failed = 0;

async function newPage(browser) {
  const page = await browser.newPage();
  await page.setViewport(VIEW);
  page.on('dialog', (d) => d.accept());
  await page.evaluateOnNewDocument(() => {
    const add = () => {
      const s = document.createElement('style');
      s.textContent = 'nextjs-portal{display:none!important}.help-shot-mark{position:fixed;z-index:2147483647;border:3px solid #ED1B30;border-radius:12px;box-shadow:0 0 0 1px #ffffffcc;pointer-events:none}';
      document.head.append(s);
    };
    if (document.head) add(); else document.addEventListener('DOMContentLoaded', add);
  });
  return page;
}

// Mục tiêu: bộ chọn CSS (thêm @2 để lấy phần tử thứ 3 khớp), hoặc '=Chữ' (đúng chữ), '~Chữ' (có chứa chữ) → phần tử bấm được nhỏ nhất khớp.
const pick = `(q) => {
  const vis = (e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(e).visibility !== 'hidden'; };
  if (!/^[=~]/.test(q)) { const [css, n] = q.split('@'); return [...document.querySelectorAll(css)].filter(vis)[Number(n || 0)]; }
  const t = q.slice(1).toLowerCase();
  const all = (sel) => [...document.querySelectorAll(sel)].filter((e) => vis(e) && !e.closest('.admin-dark-glass aside,aside.admin-dark-glass,[data-testid="help-center"]')).filter((e) => {
    const x = (e.innerText || '').trim().toLowerCase(); return q[0] === '=' ? x === t : x.includes(t);
  }).sort((a, b) => a.innerText.length - b.innerText.length);
  return all('button,a,label,summary')[0] || all('main *,section *,div *')[0];
}`;
const find = async (page, q) => {
  const h = (await page.evaluateHandle(`(${pick})(${JSON.stringify(q)})`)).asElement();
  if (!h) throw new Error(`không thấy ${q}`);
  return h;
};
const click = async (page, q, wait = 500) => { await (await find(page, q)).evaluate((e) => e.click()); await sleep(wait); };

/** Khoanh `marks`, cắt vùng quanh chúng (và quanh `around` nếu có), tối thiểu w x h. */
async function shot(page, name, marks, { around = [], w = 660, h = 330, pad = 28, scroll = true } = {}) {
  if (!want(name)) return;
  try {
    const els = await Promise.all(marks.map((q) => find(page, q)));
    const ctx = await Promise.all(around.map((q) => find(page, q)));
    if (scroll) { await (els[0] ?? ctx[0]).evaluate((e) => e.scrollIntoView({ block: 'center' })); await sleep(350); }
    const box = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
    const rects = await Promise.all(els.map((e) => e.evaluate(box)));
    const all = [...rects, ...(await Promise.all(ctx.map((e) => e.evaluate(box))))];
    await page.evaluate((rs) => rs.forEach(([l, t, r, b]) => {
      const d = document.createElement('div');
      d.className = 'help-shot-mark';
      Object.assign(d.style, { left: `${l - 4}px`, top: `${t - 4}px`, width: `${r - l + 8}px`, height: `${b - t + 8}px` });
      (document.querySelector('dialog[open]') ?? document.body).append(d);
    }), rects);
    const { width: W, height: H } = page.viewport();
    const span = (lo, hi, min, max) => {
      const size = Math.min(max, Math.max(min, hi - lo + pad * 2));
      return [Math.min(Math.max(0, (lo + hi) / 2 - size / 2), max - size), size];
    };
    const [x, cw] = span(Math.min(...all.map((r) => r[0])), Math.max(...all.map((r) => r[2])), w, W);
    const [y, ch] = span(Math.min(...all.map((r) => r[1])), Math.max(...all.map((r) => r[3])), h, H);
    const png = await page.screenshot({ clip: { x, y, width: cw, height: ch } });
    const info = await sharp(png).resize({ width: 1100, withoutEnlargement: true }).webp({ quality: 80 }).toFile(`${OUT}/${name}.webp`);
    console.log('OK', name, `${info.width}x${info.height}`, `${Math.round(info.size / 1024)} KB`);
  } catch (e) {
    failed += 1;
    console.log('LỖI', name, e.message.slice(0, 160));
  } finally {
    await page.evaluate(() => document.querySelectorAll('.help-shot-mark').forEach((e) => e.remove()));
  }
}

async function tour(browser) {
  const page = await newPage(browser);
  const dbg = (f, ...a) => page.evaluate((f, a) => window.__umtDebug?.[f](...a), f, a);
  const part = async (group, fn) => {
    if (!wantGroup(group)) return;
    try { await fn(); } catch (e) { failed += 1; console.log('LỖI', group, e.message.slice(0, 160)); }
  };
  await page.goto(`${BASE}/`, { waitUntil: 'load' });
  await page.waitForSelector('[data-testid="character-picker"]', { timeout: 60000 });
  await sleep(3000);
  await shot(page, 'move-1', ['=Đi tham quan'], { around: ['[data-testid="character-picker"]'], h: 380, scroll: false });
  await click(page, '=Đi tham quan', 1000);
  await shot(page, 'move-2', ['[data-testid="help-toggle"]', '[aria-label="Tắt tiếng"]', '[data-testid="view-toggle"]', '[aria-label="Menu"]'], { w: 520, h: 230, scroll: false });
  await sleep(9000);
  await shot(page, 'places-4', ['=Hành trình gợi ý'], { w: 560, h: 280, scroll: false });
  await page.goto(`${BASE}/?debug=1&floor=1`, { waitUntil: 'load' });
  await page.waitForFunction(() => window.__umtDebug && !document.body.innerText.includes('Đang tải'), { timeout: 60000 });
  await sleep(1500);
  if (await page.$('[data-testid="character-picker"]')) await click(page, '=Đi tham quan', 9500);
  await part('places', async () => {
    await shot(page, 'places-1', ['~MAP VIEW'], { w: 760, h: 300, scroll: false });
    await page.keyboard.press('m'); await sleep(1500);
    await shot(page, 'places-2', ['~Khu Coffee'], { around: ['.fixed .rounded-card'], pad: 12, scroll: false });
    await shot(page, 'places-3', ['[data-testid="floor-tabs"]'], { w: 860, h: 330, scroll: false });
    await page.keyboard.press('Escape'); await sleep(500);
  });
  await part('visit', async () => {
    for (const f of ['s1', 's2', 's3']) {
      if (!(await dbg('standBeforeFrame', 'shell-1', f))) continue;
      await sleep(2500);
      await shot(page, 'visit-1', ['button.bottom-36'], { w: 800, h: 520, pad: 60, scroll: false });
      await page.keyboard.press('e'); await sleep(1500);
      break;
    }
    await shot(page, 'visit-2', ['~Thích'], { w: 820 });
    await page.type('[data-testid="exhibit-panel"] textarea', 'Không gian rất đẹp.');
    await shot(page, 'visit-3', ['=Gửi'], { around: ['[data-testid="exhibit-panel"] textarea'] });
    await page.keyboard.press('Escape'); await sleep(500);
  });
  await part('pano', async () => {
    await page.keyboard.press('m'); await sleep(1200);
    await shot(page, 'pano-1', ['~Khu Coffee'], { w: 760, h: 420, scroll: false });
    await page.evaluate(() => [...document.querySelectorAll('.fixed button.group')].find((b) => /khu coffee/i.test(b.innerText)).click());
    await sleep(2500);
    await shot(page, 'pano-2', ['~Xem ảnh 360°'], { h: 420, scroll: false });
    await click(page, '~Xem ảnh 360°', 6000);
    // xoay ảnh tới khi có mũi tên nằm giữa màn hình
    for (let i = 0; i < 20; i += 1) {
      const seen = await page.evaluate(() => [...document.querySelectorAll('.animate-bounce')].some((e) => {
        e.dataset.helpShot = '1'; const r = e.getBoundingClientRect(); const ok = getComputedStyle(e).visibility !== 'hidden' && r.left > 450 && r.right < 950 && r.top > 200;
        if (!ok) delete e.dataset.helpShot;
        return ok;
      }));
      if (seen) break;
      await page.mouse.move(900, 600); await page.mouse.down(); await page.mouse.move(760, 600, { steps: 4 }); await page.mouse.up(); await sleep(400);
    }
    await shot(page, 'pano-3', ['[data-help-shot]'], { w: 760, h: 430, scroll: false });
    await shot(page, 'pano-4', ['~Về mô hình 3D'], { w: 760, h: 260, scroll: false });
  });
  await page.close();
}

async function admin(browser) {
  const page = await newPage(browser);
  await page.goto(`${BASE}/admin`, { waitUntil: 'load' });
  await page.waitForSelector('#admin-password');
  await page.type('#admin-password', PASSWORD);
  await page.click('button[type=submit]');
  await page.waitForSelector('[data-testid="admin-help"]', { timeout: 60000 });
  const go = async (id, wait = 2500) => {
    await page.goto(`${BASE}/admin?screen=${id}`, { waitUntil: 'load' });
    await page.waitForSelector('[data-testid="admin-help"]', { timeout: 60000 });
    await sleep(wait);
  };
  const screen = async (id, wait, fn) => {
    if (!wantGroup(id) && !(['floors', 'exhibits'].includes(id) && wantGroup('start'))) return;
    try { await go(id, wait); await fn(); } catch (e) { failed += 1; console.log('LỖI', id, e.message.slice(0, 160)); }
  };
  const choose = (re) => page.evaluate((src) => {
    const r = new RegExp(src, 'i');
    const s = [...document.querySelectorAll('main select')].find((x) => [...x.options].some((o) => r.test(o.text)));
    s.value = [...s.options].find((o) => r.test(o.text)).value;
    s.dispatchEvent(new Event('change', { bubbles: true }));
  }, re);

  await screen('floors', 2000, async () => {
    await page.type('main input', ' '); // có thay đổi để nút Lưu nháp sáng lên
    await sleep(300);
    await shot(page, 'start-1', ['=Lưu nháp'], { h: 260 });
    await shot(page, 'start-3', ['=Xuất bản'], { h: 260 });
    await shot(page, 'floors-1', ['main input@0', 'main input@1', 'main input[type=file]'], { w: 1000, h: 330 });
    await shot(page, 'floors-2', ['main select'], { w: 1000, h: 330 });
    await shot(page, 'floors-3', ['=Lưu nháp', '=Xuất bản'], { h: 260 });
  });
  await screen('dashboard', 2500, async () => {
    await shot(page, 'dashboard-1', ['=7 ngày', '=30 ngày', '=90 ngày'], { w: 760, h: 420 });
    await shot(page, 'dashboard-2', ['main li button@0', 'main li button@1'], { around: ['~Hoạt động gần đây'], w: 700, h: 380 });
    await shot(page, 'dashboard-3', ['~Làm mới', '~Xuất báo cáo CSV'], { h: 240 });
  });
  await screen('studio3d', 1800, async () => {
    await shot(page, 'studio3d-1', ['form label:has(input[type=file])@0', 'form label:has(input[type=file])@1', 'form label:has(input[type=file])@2'], { w: 900, h: 420 });
    await page.type('#studio-room-name', 'Phòng Triển lãm AI');
    await page.$eval('#studio-room-id', (e) => { if (!e.value) e.focus(); });
    if (!(await page.$eval('#studio-room-id', (e) => e.value))) await page.type('#studio-room-id', 'phong-trien-lam-ai');
    await shot(page, 'studio3d-2', ['#studio-room-name', '#studio-room-id'], { around: ['#studio-rot'], w: 860 });
    await shot(page, 'studio3d-3', ['~Xuất bản lên Page ngay'], { h: 260 });
    await page.setRequestInterception(true);
    const reply = (r) => (r.url().endsWith('/api/studio-3d/build')
      ? r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, roomId: 'phong-trien-lam-ai', roomName: 'Phòng Triển lãm AI', floorId: '1', published: false, pageUrl: '/?draft=1&floor=1', roomFile: 'public/rooms/phong-trien-lam-ai.js', placement: { x: 0, z: 0, rot: 0 }, blueprint: { aiPrompt: '' } }) })
      : r.continue());
    page.on('request', reply);
    await (await page.$('form input[type=file]')).uploadFile('public/panos/so-do.jpg');
    await page.evaluate(() => document.querySelector('form button[type=submit]').click());
    await sleep(2000);
    await shot(page, 'studio3d-4', ['~Mở xem trên Page'], { h: 300 });
    page.off('request', reply);
    await page.setRequestInterception(false);
  });
  await screen('exhibits', 1800, async () => {
    await shot(page, 'exhibits-1', ['~Chọn được nhiều ảnh'], { around: ['~Thư mục theo phòng'], w: 980, h: 420 });
    await page.evaluate(() => [...document.querySelectorAll('main button')].find((b) => b.innerText.includes('Khu Coffee Tầng 1\n') || b.innerText.startsWith('Khu Coffee Tầng 1')).click());
    await sleep(900);
    await shot(page, 'exhibits-2', ['[data-testid=edit-panel] input'], { w: 900, h: 420 });
    await click(page, '=Treo ảnh', 2500);
    await shot(page, 'exhibits-3', ['=Treo ảnh', 'main select@0', 'main select@1'], { w: 900, h: 480 });
    await page.evaluate(() => [...document.querySelectorAll('main button')].find((b) => b.innerText.includes('\ns2')).click());
    await sleep(1200);
    await click(page, '=Xem thử', 800);
    await shot(page, 'exhibits-4', ['~Gắn ảnh này vào khung'], { h: 420 });
    await click(page, '~Gắn ảnh này vào khung', 800);
    await shot(page, 'start-4', ['=Lưu'], { h: 260 });
  });
  await screen('layout', 3000, async () => {
    await shot(page, 'layout-1', ['main select'], { around: ['main svg'], w: 760, h: 560, pad: 12 });
    await shot(page, 'layout-2', ['~Cảnh báo ('], { w: 600, h: 380 });
    await shot(page, 'layout-3', ['=Lưu nháp', '=Xem thử 3D', '=Xuất bản'], { h: 240 });
  });
  await screen('rooms', 2500, async () => {
    await choose('studio');
    await sleep(3500);
    await shot(page, 'rooms-1', ['main select'], { w: 760, h: 300 });
    await shot(page, 'rooms-2', ['=Trực quan 3D & Thay hình', '=Tường, cửa & khung ảnh', '=Điểm thông tin 3D', '=Đạo cụ & Vật liệu'], { w: 860, h: 300 });
    await click(page, '=Tường, cửa & khung ảnh', 2500);
    await shot(page, 'rooms-3', ['~cảnh báo'], { h: 380 });
    await shot(page, 'rooms-4', ['=Lưu nháp', '=Xem trong tour', '=Xuất bản'], { h: 260 });
  });
  await screen('tour360', 3500, async () => {
    await shot(page, 'tour360-1', ['=Thêm trạm'], { w: 860, h: 460 });
    await shot(page, 'tour360-2', ['main input[type=file]'], { h: 300 });
    await shot(page, 'tour360-3', ['=Lấy góc nhìn hiện tại làm góc mở đầu'], { w: 860, h: 640 });
    await shot(page, 'tour360-4', ['=Đặt hotspot trên ảnh 360°'], { w: 860, h: 640 });
    await page.type('main input[type=text], main input:not([type])', ' ');
    await sleep(300);
    await shot(page, 'tour360-5', ['=Xem trong tour', '=Lưu nháp', '=Xuất bản'], { h: 240 });
  });
  await screen('settings', 2500, async () => {
    await shot(page, 'settings-1', ['=Thương hiệu & Âm thanh', '=Ánh sáng & Môi trường 3D', '=Nhân vật & Xuất phát', '=Hành trình tự động'], { w: 860, h: 300 });
    await page.type('main input[type=text], main input:not([type])', 'UMT');
    await sleep(300);
    await shot(page, 'settings-2', ['=Lưu nháp', '=Xem trong tour'], { h: 260 });
    await shot(page, 'settings-3', ['=Xuất bản'], { h: 260 });
  });
  await screen('backups', 1800, async () => {
    await shot(page, 'backups-1', ['main li, main tr'], { w: 860, h: 380 });
    await shot(page, 'backups-2', ['=Khôi phục'], { w: 860, h: 320 });
    await shot(page, 'backups-3', ['header a[href="/"]'], { h: 200, scroll: false });
  });
  await screen('password', 1200, async () => {
    await shot(page, 'password-1', ['main input@0', 'main input@1', 'main input@2'], { around: ['main form'] });
    await shot(page, 'password-2', ['main form button[type=submit]'], { h: 300 });
  });
  if (want('start-2')) {
    await page.goto(`${BASE}/?draft=1`, { waitUntil: 'load' });
    await page.waitForSelector('[data-testid="draft-ribbon"]', { timeout: 60000 });
    await sleep(4000);
    if (await page.$('[data-testid="character-picker"]')) await click(page, '=Đi tham quan', 9500);
    await shot(page, 'start-2', ['[data-testid="draft-ribbon"]'], { w: 860, h: 360, scroll: false });
  }
  await page.close();
}

if (!PASSWORD) { console.error('Thiếu ADMIN_PASSWORD'); process.exit(2); }
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--use-angle=d3d11', '--ignore-gpu-blocklist', '--lang=vi', '--mute-audio', '--disable-renderer-backgrounding', '--disable-background-timer-throttling', '--disable-backgrounding-occluded-windows'] });
try {
  if (['move', 'places', 'visit', 'pano'].some(wantGroup)) await tour(browser);
  if (!only.size || [...only].some((n) => !/^(move|places|visit|pano)/.test(n))) await admin(browser);
} finally {
  await browser.close();
  const sizes = {};
  for (const f of readdirSync(OUT).filter((n) => n.endsWith('.webp')).sort()) {
    const { width, height } = await sharp(`${OUT}/${f}`).metadata();
    sizes[f.slice(0, -5)] = [width, height];
  }
  writeFileSync(MANIFEST, `${JSON.stringify(sizes, null, 1)}\n`);
}
console.log(failed ? `Còn ${failed} ảnh lỗi` : 'Xong');
process.exit(failed ? 1 : 0);
