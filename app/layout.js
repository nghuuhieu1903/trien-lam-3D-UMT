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
  title: 'Không gian Văn hóa Hồ Chí Minh · UMT',
  description:
    'Không gian Văn hóa Hồ Chí Minh trực tuyến kết hợp tham quan triển lãm 3D đa tầng và ảnh Panorama 360° tại Trường Đại học Quản lý và Công nghệ TP.HCM (UMT)',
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
