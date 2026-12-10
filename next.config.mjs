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
  : {
      distDir,
      pageExtensions: ['node.js', 'jsx', 'js'],
      images: { unoptimized: true },
      async headers() {
        const securityHeaders = [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        ];
        return [
          {
            source: '/:path*',
            headers: securityHeaders,
          },
          {
            source: '/',
            headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }],
          },
          {
            source: '/admin',
            headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }],
          },
          {
            source: '/textures/:path*',
            headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
          },
          {
            source: '/panos/:path*',
            headers: [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' }],
          },
          {
            source: '/models/:path*',
            headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
          },
        ];
      },
    };

export default nextConfig;
