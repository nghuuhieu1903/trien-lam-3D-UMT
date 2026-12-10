// Thông tin giấy phép hiển thị trên website. Nguồn gốc pháp lý là file LICENSE ở gốc dự án:
// sửa file đó thì sửa cả đây (tests/data/license.test.js kiểm tra hai bên khớp nhau).

export const LICENSE_INFO = {
  owner: 'Trường Đại học Quản lý và Công nghệ TP.HCM',
  ownerEn: 'University of Management and Technology, Ho Chi Minh City',
  short: 'UMT',
  year: 2026,
  spdx: 'LicenseRef-UMT-Proprietary',
  product: 'UMT Virtual Tour',
  summary:
    'Phần mềm, mã nguồn, bố cục kiến trúc 3D và tài nguyên thương hiệu của hệ thống "UMT Virtual Tour" là tài sản nội bộ của Trường Đại học Quản lý và Công nghệ TP.HCM (UMT). Nghiêm cấm sao chép, phân phối lại, sửa đổi hoặc khai thác thương mại một phần hay toàn bộ dự án khi chưa có sự chấp thuận bằng văn bản của UMT.',
};

export const copyrightLine = () => `© ${LICENSE_INFO.year} ${LICENSE_INFO.owner} (UMT). Bảo lưu mọi quyền.`;

// Thành phần bên thứ ba vẫn theo giấy phép gốc của tác giả.
// kind 'npm': phải khớp đúng danh sách dependencies trong package.json (test kiểm tra).
export const THIRD_PARTY_NOTICES = [
  { kind: 'npm', name: 'next', license: 'MIT', url: 'https://github.com/vercel/next.js/blob/canary/license.md' },
  { kind: 'npm', name: 'react', license: 'MIT', url: 'https://github.com/facebook/react/blob/main/LICENSE' },
  { kind: 'npm', name: 'react-dom', license: 'MIT', url: 'https://github.com/facebook/react/blob/main/LICENSE' },
  { kind: 'npm', name: 'three', license: 'MIT', url: 'https://github.com/mrdoob/three.js/blob/dev/LICENSE' },
  { kind: 'npm', name: 'gsap', license: "Standard 'no charge' license: https://gsap.com/standard-license.", url: 'https://gsap.com/standard-license' },
  { kind: 'npm', name: 'lucide-react', license: 'ISC', url: 'https://github.com/lucide-icons/lucide/blob/main/LICENSE' },
  { kind: 'asset', name: 'Texture vật liệu PBR – ambientCG', license: 'CC0 1.0', url: 'https://docs.ambientcg.com/license/' },
  { kind: 'asset', name: 'Hoạt ảnh nhân vật Hip Hop, Chạy bộ – Adobe Mixamo', license: 'Điều khoản sử dụng Adobe Mixamo', url: 'https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html' },
];
