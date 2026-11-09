// BUILD_TARGET=static: xuất tĩnh cho hosting PHP, các file route.node.js không được coi là route.
// Mặc định: bản Node, có thêm các route API trong route.node.js.
const isStatic = process.env.BUILD_TARGET === 'static';

/** @type {import('next').NextConfig} */
const nextConfig = isStatic
  ? { output: 'export', pageExtensions: ['jsx', 'js'], images: { unoptimized: true } }
  : { pageExtensions: ['node.js', 'jsx', 'js'], images: { unoptimized: true } };

export default nextConfig;
