// Kiểm tra chữ mặc định của các phòng / sảnh có vẽ y như trước khi chuyển sang ctx.fitText không (không bị thu nhỏ,
// không xuống dòng). Bước 1 (Node, qua vite-node): dựng từng mảnh, ghi lại mọi lần ctx.fitText(font, chữ, maxWidth…).
// Bước 2 (Chrome thật, puppeteer): đo từng chữ bằng canvas 2D trên trang tour (cùng font đã nạp) và so với maxWidth.
// Dùng: BASE_URL=http://localhost:3130 npx vite-node scripts/text-fit-check.mjs
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import * as THREE from 'three';
import puppeteer from 'puppeteer-core';
import { loadPiece } from '../lib/rooms/loader.js';
import { createRoomCtx } from '../lib/rooms/ctx.js';

const BASE_URL = process.env.BASE_URL || 'http://localhost:3130';
const CHROME_PATH = process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const url = (...p) => decodeURI(pathToFileURL(path.resolve(...p)).href);

const pieces = [
  ...fs.readdirSync('public/rooms').filter((f) => f.endsWith('.js') && !f.startsWith('_')).map((f) => ({ name: f.slice(0, -3), u: url('public', 'rooms', f), opts: { expectedId: f.slice(0, -3) } })),
  ...fs.readdirSync('public/floors').filter((d) => fs.existsSync(path.join('public/floors', d, 'shell.js'))).map((d) => ({ name: `shell-${d}`, u: url('public', 'floors', d, 'shell.js'), opts: { isShell: true } })),
];

const calls = [];
for (const p of pieces) {
  const piece = await loadPiece(p.u, p.opts);
  const base = { ...createRoomCtx(THREE), shellScale: 1 };
  const ctx = { ...base, fitText: (g, text, x, y, opts = {}) => { calls.push({ piece: p.name, font: g.font, text: String(text), ...opts }); return base.fitText(g, text, x, y, opts); } };
  piece.build(THREE, ctx);
}

const browser = await puppeteer.launch({ executablePath: CHROME_PATH, headless: 'new', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
try {
  const page = await browser.newPage();
  await page.goto(`${BASE_URL}/?debug=1`, { waitUntil: 'load', timeout: 60000 });
  await page.evaluate(() => document.fonts.ready);
  const res = await page.evaluate((list) => {
    const g = document.createElement('canvas').getContext('2d');
    return list.map((c) => {
      g.font = c.font;
      const lines = c.text.split('\n');
      const w = Math.max(...lines.map((l) => g.measureText(l).width));
      return { ...c, width: Math.round(w), changed: w > c.maxWidth || lines.length > (c.maxLines ?? 1) };
    });
  }, calls);
  for (const r of res) console.log(`${r.changed ? 'ĐỔI ' : 'ok  '} ${r.piece.padEnd(11)} ${String(r.width).padStart(4)}/${r.maxWidth}  ${r.text}`);
  const changed = res.filter((r) => r.changed);
  console.log(`${res.length} chữ, ${changed.length} chữ mặc định bị thu nhỏ / xuống dòng`);
  if (changed.length) process.exitCode = 1;
} finally {
  await browser.close();
}
