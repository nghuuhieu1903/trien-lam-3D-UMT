// npm start: chạy bản production ở cổng 3011. Tự build lại khi chưa có bản build
// hoặc khi code đã sửa sau lần build gần nhất, nên không còn lỗi "Could not find a production build".
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const buildId = path.join(root, '.next', 'BUILD_ID');
const SOURCES = ['app', 'components', 'lib', 'data', 'design', 'next.config.mjs', 'package.json', 'package-lock.json', 'tailwind.config.js', 'postcss.config.js', 'postcss.config.mjs'];

function newestMtime(p) {
  if (!existsSync(p)) return 0;
  const st = statSync(p);
  if (!st.isDirectory()) return st.mtimeMs;
  let max = 0;
  for (const name of readdirSync(p)) max = Math.max(max, newestMtime(path.join(p, name)));
  return max;
}

const next = path.join(root, 'node_modules', 'next', 'dist', 'bin', 'next');
const run = (args) => {
  const r = spawnSync(process.execPath, [next, ...args], { stdio: 'inherit', env: { ...process.env, NEXT_DIST_DIR: '' } });
  if (r.status !== 0) process.exit(r.status ?? 1);
};

const built = existsSync(buildId) ? statSync(buildId).mtimeMs : 0;
const changed = Math.max(...SOURCES.map((s) => newestMtime(path.join(root, s))));
if (!built) console.log('Chưa có bản build, đang build…');
else if (changed > built) console.log('Code đã sửa sau lần build trước, đang build lại…');
if (!built || changed > built) run(['build']);

const port = process.env.PORT || '3011';
run(['start', '-p', port]);
