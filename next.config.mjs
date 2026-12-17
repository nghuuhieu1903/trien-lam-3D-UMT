// BUILD_TARGET=static: xuất tĩnh cho hosting PHP, các file route.node.js không được coi là route.
// Mặc định: bản Node, có thêm các route API trong route.node.js.
const isStatic = process.env.BUILD_TARGET === 'static';

// Mỗi loại server một thư mục build riêng, để chạy thử không ghi đè bản production:
// - `next build` / `next start` (bản chạy thật): .next
// - `next dev` (npm run dev): .next-dev
// - server chạy thử (npm run dev:test, cổng 3130): .next-test (đặt qua NEXT_DIST_DIR)
const distDir = process.env.NEXT_DIST_DIR || (process.env.NODE_ENV === 'development' ? '.next-dev' : '.next');

// Content-Security-Policy: mọi tài nguyên chỉ từ chính site (font Be Vietnam Pro được next/font
// tự host). 'unsafe-inline' cho script vì Next chèn script hydrate nội tuyến; 'unsafe-eval' chỉ
// cần cho next dev (HMR/React Refresh). blob:/data: cho ảnh/GLB xem trước trong admin, texture
// nhúng trong GLB và URL.createObjectURL.
const isDev = process.env.NODE_ENV === 'development';
const contentSecurityPolicy = [
  "default-src 'self'",
  // 'wasm-unsafe-eval': chỉ cho biên dịch WebAssembly (không mở eval JS), cần cho bộ giải nén
  // meshopt của GLTFLoader; thiếu nó mọi .glb nén meshopt (mascot.glb…) đều không nạp được.
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "media-src 'self' blob:",
  "connect-src 'self' blob: data:",
  "font-src 'self' data:",
  "worker-src 'self' blob:",
  "frame-ancestors 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = isStatic
  ? { output: 'export', pageExtensions: ['jsx', 'js'], images: { unoptimized: true } }
  : {
      distDir,
      pageExtensions: ['node.js', 'jsx', 'js'],
      images: { unoptimized: true },
      poweredByHeader: false,
      async headers() {
        const securityHeaders = [
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Content-Security-Policy', value: contentSecurityPolicy },
          // Trình duyệt bỏ qua HSTS khi trang chạy http (mạng nội bộ), chỉ có hiệu lực sau HTTPS.
          { key: 'Strict-Transport-Security', value: 'max-age=31536000' },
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
