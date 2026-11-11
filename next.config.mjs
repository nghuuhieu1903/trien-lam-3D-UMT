// BUILD_TARGET=static: xuất tĩnh cho hosting PHP, các file route.node.js không được coi là route.
// Mặc định: bản Node, có thêm các route API trong route.node.js.
const isStatic = process.env.BUILD_TARGET === 'static';

// Mỗi loại server một thư mục build riêng, để chạy thử không ghi đè bản production:
// - `next build` / `next start` (bản chạy thật): .next
// - `next dev` (npm run dev): .next-dev
// - server chạy thử (npm run dev:test, cổng 3130): .next-test (đặt qua NEXT_DIST_DIR)
const distDir = process.env.NEXT_DIST_DIR || (process.env.NODE_ENV === 'development' ? '.next-dev' : '.next');

/** @type {import('next').NextConfig} */
const nextConfig = isStatic
  ? { output: 'export', pageExtensions: ['jsx', 'js'], images: { unoptimized: true } }
  : { distDir, pageExtensions: ['node.js', 'jsx', 'js'], images: { unoptimized: true } };

export default nextConfig;
