// Kiểm tra giao diện bằng Chrome thật (puppeteer-core). Dùng: node scripts/smoke.mjs <kịch bản>
// Biến môi trường: BASE_URL (mặc định http://localhost:3011), CHROME_PATH.
import { mkdirSync } from 'node:fs';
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
