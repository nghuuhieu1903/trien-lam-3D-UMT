// npm run dev:test: server chạy thử ở cổng 3130 cho smoke test, build vào .next-test
// để không đụng tới bản production (.next) hay server dev của người dùng (.next-dev).
// STORAGE_DIR, ADMIN_PASSWORD lấy từ biến môi trường như thường.
import { spawn } from 'node:child_process';
import path from 'node:path';

const next = path.join(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next');
const port = process.env.PORT || '3130';
const child = spawn(process.execPath, [next, 'dev', '-p', port], {
  stdio: 'inherit',
  env: { ...process.env, NEXT_DIST_DIR: '.next-test' },
});
const stop = () => child.kill();
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
child.on('exit', (code) => process.exit(code ?? 0));
