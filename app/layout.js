import './globals.css';
import { Be_Vietnam_Pro } from 'next/font/google';
import { LICENSE_INFO, copyrightLine } from '@/lib/license';

// Font chính (token primitive.font.sans) – hỗ trợ đầy đủ tiếng Việt có dấu
const beVietnam = Be_Vietnam_Pro({
  subsets: ['latin', 'vietnamese'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-be-vietnam',
  display: 'swap',
});

export const metadata = {
  title: 'Tham quan UMT 360°',
  description: 'Tham quan khuôn viên tầng trệt UMT bằng mô hình 3D và ảnh 360°',
  applicationName: LICENSE_INFO.product,
  authors: [{ name: LICENSE_INFO.owner }],
  creator: LICENSE_INFO.owner,
  publisher: LICENSE_INFO.owner,
  other: { copyright: copyrightLine() },
};

export default function RootLayout({ children }) {
  return (
    <html lang="vi" className={beVietnam.variable}>
      <body>{children}</body>
    </html>
  );
}
