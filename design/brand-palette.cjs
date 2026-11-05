/*
 * Sinh dải màu primitive từ bộ nhận diện UMT (Items guidelines Jul 2021, slide 03)
 * rồi ghi vào design/tokens.json. Chạy: node design/brand-palette.cjs && npm run tokens
 *
 * Màu gốc (đo trực tiếp trên public/panos/logo-primary.png):
 *   Xanh UMT  Pantone 288C    RGB 30 55 108   #1E376C  (mã #002D74 trong guideline là quy đổi Pantone cho in ấn)
 *   Đỏ UMT    Pantone 185 CP  RGB 237 27 48   #ED1B30
 *   Cyan UMT  Pantone 2198 CP RGB 83 200 233  #53C8E9
 *   Chữ tiêu đề guideline     #1D2456   ·   chữ phụ guideline #59595B
 */
const fs = require('fs');
const path = require('path');

const BRAND = {
  navy: [30, 55, 108],
  red: [237, 27, 48],
  cyan: [83, 200, 233],
  ink: [29, 36, 86], // chữ tiêu đề
  gray: [89, 89, 91], // chữ phụ
};

const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
const W = [255, 255, 255], K = [0, 0, 0];
// 500 = màu gốc; nhạt hơn pha trắng, đậm hơn pha đen
const STEPS = { 50: [W, 0.94], 100: [W, 0.86], 200: [W, 0.72], 300: [W, 0.52], 400: [W, 0.28], 500: null, 600: [K, 0.14], 700: [K, 0.28], 800: [K, 0.42], 900: [K, 0.56], 950: [K, 0.7] };
const scale = (base) => Object.fromEntries(Object.entries(STEPS).map(([k, s]) => [k, s ? mix(base, s[0], s[1]) : base]));

const navy = scale(BRAND.navy);
navy.ink = BRAND.ink; // màu chữ tiêu đề của guideline (token riêng, không chen vào thang đậm nhạt)
const red = scale(BRAND.red);
const cyan = scale(BRAND.cyan);
// Xám trung tính theo màu chữ phụ guideline (#59595B ở bậc 600), pha nhẹ sắc xanh UMT ở bậc tối
const neutral = {
  0: [255, 255, 255],
  50: mix(BRAND.gray, W, 0.96), 100: mix(BRAND.gray, W, 0.92), 200: mix(BRAND.gray, W, 0.84),
  300: mix(BRAND.gray, W, 0.7), 400: mix(BRAND.gray, W, 0.5), 500: mix(BRAND.gray, W, 0.25),
  600: BRAND.gray, 700: mix(BRAND.gray, K, 0.25), 800: mix(BRAND.gray, K, 0.5),
  900: mix(navy['950'], K, 0.35), 950: mix(navy['950'], K, 0.7),
};

const hex = (c) => '#' + c.map((v) => v.toString(16).padStart(2, '0')).join('').toUpperCase();
const tok = (c, note) => ({ $value: c.join(' '), $type: 'color', $description: note ? `${hex(c)} – ${note}` : hex(c) });
const toTokens = (sc, notes = {}) => Object.fromEntries(Object.entries(sc).map(([k, c]) => [k, tok(c, notes[k])]));

const file = path.join(__dirname, 'tokens.json');
const tokens = JSON.parse(fs.readFileSync(file, 'utf8'));
Object.assign(tokens.primitive.color, {
  navy: toTokens(navy, { 500: 'Xanh UMT · Pantone 288C', ink: 'chữ tiêu đề guideline' }),
  red: toTokens(red, { 500: 'Đỏ UMT · Pantone 185 CP' }),
  cyan: toTokens(cyan, { 500: 'Cyan UMT · Pantone 2198 CP' }),
  neutral: toTokens(neutral, { 600: 'chữ phụ guideline' }),
});
fs.writeFileSync(file, JSON.stringify(tokens, null, 2) + '\n');

// ---- Báo cáo độ tương phản WCAG ----
const lum = (c) => { const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
const rows = [
  ['Chữ trắng / nền đỏ 500 (nút CTA)', W, red['500']],
  ['Chữ trắng / nền đỏ 600', W, red['600']],
  ['Chữ đỏ 500 / nền trắng', red['500'], W],
  ['Chữ đỏ 600 / nền trắng', red['600'], W],
  ['Chữ trắng / nền xanh 500', W, navy['500']],
  ['Chữ navy 900 / nền trắng', navy['900'], W],
  ['Chữ xám 600 / nền trắng', neutral['600'], W],
  ['Chữ xám 500 / nền trắng', neutral['500'], W],
  ['Chữ xám 300 / nền overlay', neutral['300'], neutral['900']],
  ['Chữ đỏ 400 / nền overlay', red['400'], neutral['900']],
  ['Cyan 500 / nền trắng (không dùng cho chữ)', cyan['500'], W],
];
console.log('Đã ghi design/tokens.json\n');
for (const [n, f, b] of rows) {
  const r = ratio(f, b);
  console.log(`${n.padEnd(44)} ${hex(f)} / ${hex(b)}  ${r.toFixed(2)}:1  ${r >= 4.5 ? 'AA' : r >= 3 ? 'AA chữ lớn' : 'KHÔNG ĐẠT'}`);
}
console.log('\nnavy', Object.entries(navy).map(([k, c]) => `${k}:${hex(c)}`).join(' '));
console.log('red ', Object.entries(red).map(([k, c]) => `${k}:${hex(c)}`).join(' '));
console.log('cyan', Object.entries(cyan).map(([k, c]) => `${k}:${hex(c)}`).join(' '));
console.log('gray', Object.entries(neutral).map(([k, c]) => `${k}:${hex(c)}`).join(' '));
