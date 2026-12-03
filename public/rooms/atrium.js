// Sảnh Chính & Cầu Thang Thư Viện — UMT Grand Atrium (pano_*_12). Tách từ buildAtriumScene() trong
// umt_3d_virtual_campus_tour_a_kh_ng_gian_3d.html, theo khuôn phòng (lib/rooms/contract.js).
import * as kit from './_lib/umt-kit.js';

export const meta = {
  id: 'atrium',
  name: 'Sảnh Chính & Cầu Thang Thư Viện',
  floor: 1,
  size: { w: 24.0, d: 22.0, h: 5.0 },
  doors: [
    // cửa kính "LỐI VÀO" ở vách kính bên trái (-X), giữa hai cột bê tông
    { id: 'main', wall: 'W', offset: -0.8, width: 2.0, height: 2.6 },
  ],
  frames: [
    { id: 'f1', wall: 'N', offset: -9.5, y: 2.0, w: 2.0, h: 1.4 },
    { id: 'f2', wall: 'N', offset: -6.5, y: 2.0, w: 2.0, h: 1.4 },
    { id: 'f3', wall: 'E', offset: -2.5, y: 2.0, w: 2.0, h: 1.4 },
    { id: 'f4', wall: 'E', offset: 0.5, y: 2.0, w: 2.0, h: 1.4 },
    { id: 'f5', wall: 'E', offset: 3.5, y: 2.0, w: 2.0, h: 1.4 },
    { id: 'f6', wall: 'E', offset: 6.5, y: 2.0, w: 2.0, h: 1.4 },
    { id: 'f7', wall: 'E', offset: 9.3, y: 2.0, w: 2.0, h: 1.4 },
    { id: 'stage-vnpr', kind: 'standee', x: -7.839, y: 1.38, z: -3.777, rot: -39.6, w: 5.6, h: 2.75, standX: -5.2, standZ: -1.8 },
    { id: 'sign-tower', kind: 'standee', x: -7.871, y: 3.28, z: -3.815, rot: -39.6, w: 2.4, h: 0.92, standX: -5.2, standZ: -1.8 },
    { id: 'pod-1', kind: 'standee', x: 2.215, y: 1.52, z: 2.438, rot: 129.6, w: 1.38, h: 2.12, standX: 0.85, standZ: 1.45 },
    { id: 'pod-2', kind: 'standee', x: 0.356, y: 1.52, z: 4.202, rot: 147.6, w: 1.38, h: 2.12, standX: 0.85, standZ: 1.45 },
    { id: 'pod-3', kind: 'standee', x: -1.714, y: 1.52, z: 5.687, rot: 158.4, w: 1.38, h: 2.12, standX: 0.85, standZ: 1.45 },
    { id: 'pod-4', kind: 'standee', x: 3.687, y: 1.52, z: 0.786, rot: 111.6, w: 1.38, h: 2.12, standX: 0.85, standZ: 1.45 },
    { id: 'pod-5', kind: 'standee', x: 4.977, y: 1.52, z: -0.977, rot: 99, w: 1.38, h: 2.12, standX: 0.85, standZ: 1.45 },
    { id: 'pod-6', kind: 'standee', x: 6.175, y: 1.52, z: -2.739, rot: 86.4, w: 1.38, h: 2.12, standX: 0.85, standZ: 1.45 },
    { id: 'railing-library', kind: 'standee', x: -0.35, y: 3.18, z: -7.705, rot: 0, w: 5.6, h: 0.85, standX: -0.2, standZ: -0.8 },
    { id: 'sign-bookstore', kind: 'standee', x: 7.541, y: 2.85, z: -6.718, rot: 18.33, w: 3.4, h: 0.52, standX: 3.4, standZ: -2.2 },
  ],
  spawn: { x: 0.0, z: 1.4, facing: 'N' },
  points: [
    {
      id: 'atr-grand-stairs',
      title: 'Cầu Thang Khán Đài Thư Viện ("UMT+ LIBRARY") & Cột "STUDENT COMMUNITY"',
      tag: 'Trung tâm Sảnh Chính',
      desc: 'Cầu thang lớn dẫn lên Sảnh Thư Viện UMT được thiết kế gồm 2 lối bậc gỗ sồi có đèn LED hắt sáng hai bên và khán đài bậc thang màu xanh da trời (#53C8E9) ở chính giữa nơi sinh viên ngồi đọc sách, trò chuyện. Phía trên đỉnh cầu thang là dải kính xanh navy "UMT+ LIBRARY", hệ trần sáng phẳng gắn đèn LED âm trần và cột trụ bê tông tròn lớn khắc dòng chữ dọc "STUDENT COMMUNITY".',
      specs: [
        { label: 'Kiến trúc', value: 'Khán đài Xanh Cyan + 2 Cầu thang gỗ' },
        { label: 'Kết nối', value: 'Dẫn thẳng lên Sảnh Thư Viện Tầng 2' },
      ],
      x: -0.2, y: 2.25, z: -5.2, standX: -0.2, standZ: -0.8,
    },
    {
      id: 'atr-bookstore',
      title: 'Không Gian Sách & Học Liệu UMT BOOKSTORE',
      tag: 'Cánh Phải Sảnh Chính',
      desc: 'Phân khu UMT BOOKSTORE (nằm ở mũi đảo Pod bên phải trên sơ đồ.jpg) nổi bật với mặt tiền ốp gỗ sáng uốn cong, dòng chữ nổi 3D phát sáng "UMT BOOKSTORE", hệ vách kính trưng bày hàng trăm đầu sách đa sắc màu và dải lồng đèn đỏ trang trí ngay lối vào.',
      specs: [
        { label: 'Vị trí Sơ đồ', value: 'Đảo BOOK STORE (Góc phải dưới)' },
        { label: 'Trưng bày', value: 'Sách chuyên ngành & Ấn phẩm UMT' },
      ],
      x: 6.8, y: 1.85, z: -5.6, standX: 3.4, standZ: -2.2,
    },
    {
      id: 'atr-exhibition-pods',
      title: 'Chuỗi 6 Trụ Gỗ Triển Lãm Ngành Học, Học Bổng Global & CLB UMT',
      tag: 'Hành Lang Kính Cong Phía Đông - Nam',
      desc: 'Hệ thống 6 bục gỗ sồi uốn cong nối tiếp nhau dọc theo vách kính lớn, bên trên dựng các trụ hộp đèn cong giới thiệu: (1) "A UNIVERSITY OF HAPPINESS AND SUCCESS", (2) "CÁC CÂU LẠC BỘ TIÊN PHONG TẠI UMT", (3) "SINH VIÊN ĐẠT HỌC BỔNG GLOBAL", (4) "NGÀNH QUẢN TRỊ KINH DOANH", (5) "NGÀNH QUẢN LÝ THỂ DỤC THỂ THAO", và (6) "NGÀNH CÔNG NGHỆ THÔNG TIN & ĐA PHƯƠNG TIỆN".',
      specs: [
        { label: 'Số lượng trụ', value: '6 Trụ Lightbox Gỗ Cong 2 Mặt' },
        { label: 'Nội dung', value: 'Ngành học • Học bổng • 9 CLB UMT' },
      ],
      x: 3.65, y: 1.65, z: 3.25, standX: 0.85, standZ: 1.45,
    },
    {
      id: 'atr-vnpr-stage',
      title: 'Sân Khấu Sự Kiện Sảnh Chính ("VNPR AWARDS 2025") & Băng Ghế Gỗ Cửa Sổ',
      tag: 'Khu Sân Khấu Chính & Lối Vào',
      desc: 'Khu vực "SÂN KHẤU CHÍNH" và "LỐI VÀO" trên sơ đồ Tầng 1: nổi bật với phông nền LED sự kiện vinh danh "Giải thưởng VNPR AWARDS 2025 — Best University Initiative in PR Education" và bảng "UMT CREATIVE TOWER". Dọc vách kính bên trái là băng ghế gỗ sồi uốn cong đón nắng sớm và hàng cây xanh.',
      specs: [
        { label: 'Giải thưởng', value: 'VNPR Awards 2025 - PR Education' },
        { label: 'Vị trí Sơ đồ', value: 'LỐI VÀO & SÂN KHẤU CHÍNH' },
      ],
      x: -7.8, y: 1.85, z: -1.6, standX: -3.8, standZ: -0.5,
    },
    {
      id: 'atr-coffee-link',
      title: 'Không Gian Liên Thông Sang Quầy Bar Coffee Tầng 1',
      tag: 'Cánh Trái Sảnh Chính',
      desc: 'Từ phía bên trái chân cầu thang Thư viện, không gian mở thông suốt sang khu vực Coffee Tầng 1 với khối vòm trụ gỗ tròn treo trần đặc trưng và khu sofa thư giãn.',
      specs: [
        { label: 'Liên thông', value: 'Coffee Tầng 1 & Student Lounge' },
        { label: 'Trần sảnh', value: 'Trần phẳng sáng & Đèn LED âm trần' },
      ],
      x: -7.2, y: 1.65, z: -6.5, standX: -3.6, standZ: -2.5, // gốc -3.2: sát bậc thang đầu, lùi ra để lối ≥ 1.5 m
    },
  ],
  // Chữ vẽ trong phòng, admin sửa ở "Sửa phòng" > Nội dung (ctx.text)
  texts: {
    'railing.title': { label: 'Lan can cầu thang – chữ lớn', default: 'LIBRARY', maxLength: 30 },
    'column.title': { label: 'Cột trụ – chữ dọc', default: 'STUDENT COMMUNITY', maxLength: 40 },
    'clubs.title': { label: 'Poster câu lạc bộ – tiêu đề', default: 'CÁC CÂU LẠC BỘ', maxLength: 40 },
    'clubs.subtitle': { label: 'Poster câu lạc bộ – dòng phụ', default: 'tiên phong', maxLength: 40 },
    'clubs.1': { label: 'Poster câu lạc bộ – ô 1', default: 'ICREAL', maxLength: 20 },
    'clubs.2': { label: 'Poster câu lạc bộ – ô 2', default: 'UC', maxLength: 20 },
    'clubs.3': { label: 'Poster câu lạc bộ – ô 3', default: 'PIXEL', maxLength: 20 },
    'clubs.4': { label: 'Poster câu lạc bộ – ô 4', default: 'MUSIC', maxLength: 20 },
    'clubs.5': { label: 'Poster câu lạc bộ – ô 5', default: 'GDSC', maxLength: 20 },
    'clubs.6': { label: 'Poster câu lạc bộ – ô 6', default: 'MEDIA', maxLength: 20 },
    'clubs.7': { label: 'Poster câu lạc bộ – ô 7', default: 'ESPORTS', maxLength: 20 },
    'clubs.8': { label: 'Poster câu lạc bộ – ô 8', default: 'BLOW', maxLength: 20 },
    'clubs.9': { label: 'Poster câu lạc bộ – ô 9', default: 'ACADEMIC', maxLength: 20 },
    'scholarship.line1': { label: 'Poster học bổng – dòng 1', default: 'SINH VIÊN', maxLength: 40 },
    'scholarship.line2': { label: 'Poster học bổng – dòng 2', default: 'ĐẠT HỌC BỔNG GLOBAL', maxLength: 40 },
    'business.line1': { label: 'Poster ngành Quản trị kinh doanh – dòng 1', default: 'NGÀNH', maxLength: 40 },
    'business.line2': { label: 'Poster ngành Quản trị kinh doanh – dòng 2', default: 'QUẢN TRỊ KINH DOANH', maxLength: 40 },
    'sports.line1': { label: 'Poster ngành Thể dục thể thao – dòng 1', default: 'NGÀNH QUẢN LÝ', maxLength: 40 },
    'sports.line2': { label: 'Poster ngành Thể dục thể thao – dòng 2', default: 'THỂ DỤC THỂ THAO', maxLength: 40 },
    'it.line1': { label: 'Poster ngành CNTT – dòng 1', default: 'NGÀNH', maxLength: 40 },
    'it.line2': { label: 'Poster ngành CNTT – dòng 2', default: 'CÔNG NGHỆ THÔNG TIN', maxLength: 40 },
    'it.screen1': { label: 'Poster ngành CNTT – màn hình dòng 1', default: 'AI • Cloud • CyberSecurity', maxLength: 60 },
    'it.screen2': { label: 'Poster ngành CNTT – màn hình dòng 2', default: 'UMT Future Tech Lab 2026', maxLength: 60 },
    'stage.badge': { label: 'Phông sân khấu – nhãn nhỏ', default: 'VNPR', maxLength: 16 },
    'stage.kicker': { label: 'Phông sân khấu – dòng trên', default: 'Giải thưởng', maxLength: 60 },
    'stage.title': { label: 'Phông sân khấu – tiêu đề', default: 'VNPR AWARDS 2025', maxLength: 60 },
    'stage.subtitle': { label: 'Phông sân khấu – dòng dưới', default: 'Hạng mục: Best University Initiative in PR Education', maxLength: 120 },
    'sign.bookstore': { label: 'Biển nhà sách', default: 'UMT BOOKSTORE', maxLength: 40 },
    'sign.tower.title': { label: 'Biển cạnh sân khấu – tên', default: 'UMT CREATIVE TOWER', maxLength: 40 },
    'sign.tower.sub': { label: 'Biển cạnh sân khấu – dòng phụ', default: '6 SCHOOLS • 18 PROGRAMS', maxLength: 60 },
  },
  displayZones: {
    'stage-vnpr': {
      label: 'Phông sân khấu VNPR Awards 2025',
      textKeys: ['stage.badge', 'stage.kicker', 'stage.title', 'stage.subtitle'],
      pointId: 'atr-vnpr-stage',
    },
    'sign-tower': {
      label: 'Biển UMT Creative Tower (trên sân khấu)',
      textKeys: ['sign.tower.title', 'sign.tower.sub'],
      pointId: 'atr-vnpr-stage',
    },
    'pod-1': {
      label: 'Trụ triển lãm 1 – Quản trị kinh doanh',
      textKeys: ['business.line1', 'business.line2'],
      pointId: 'atr-exhibition-pods',
    },
    'pod-2': {
      label: 'Trụ triển lãm 2 – Thể dục thể thao',
      textKeys: ['sports.line1', 'sports.line2'],
      pointId: 'atr-exhibition-pods',
    },
    'pod-3': {
      label: 'Trụ triển lãm 3 – Happiness & Success',
      textKeys: [],
      pointId: 'atr-exhibition-pods',
    },
    'pod-4': {
      label: 'Trụ triển lãm 4 – Câu lạc bộ UMT',
      textKeys: [
        'clubs.title',
        'clubs.subtitle',
        'clubs.1',
        'clubs.2',
        'clubs.3',
        'clubs.4',
        'clubs.5',
        'clubs.6',
        'clubs.7',
        'clubs.8',
        'clubs.9',
      ],
      pointId: 'atr-exhibition-pods',
    },
    'pod-5': {
      label: 'Trụ triển lãm 5 – Học bổng Global',
      textKeys: ['scholarship.line1', 'scholarship.line2'],
      pointId: 'atr-exhibition-pods',
    },
    'pod-6': {
      label: 'Trụ triển lãm 6 – Công nghệ thông tin',
      textKeys: ['it.line1', 'it.line2', 'it.screen1', 'it.screen2'],
      pointId: 'atr-exhibition-pods',
    },
    'railing-library': {
      label: 'Dải biển kính cầu thang UMT Library',
      textKeys: ['railing.title'],
      pointId: 'atr-grand-stairs',
    },
    'sign-bookstore': {
      label: 'Biển hiệu UMT Bookstore',
      textKeys: ['sign.bookstore'],
      pointId: 'atr-bookstore',
    },
  },
};

// ------------------------------------------------------------------ texture riêng của phòng

// Dải kính xanh navy "UMT LIBRARY" trên đỉnh cầu thang (createUMTLibraryGlassRailingTexture)
function createLibraryRailingTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(1024, 256);
  const g = canvas.getContext('2d');
  g.fillStyle = ctx.palette.navy;
  g.fillRect(0, 0, 1024, 256);
  kit.drawOfficialUMTLogo(g, ctx.palette, 210, 128, 220, true);
  g.fillStyle = ctx.palette.cyan;
  g.font = '900 96px "Plus Jakarta Sans", sans-serif';
  g.textAlign = 'left';
  g.textBaseline = 'middle';
  ctx.fitText(g, ctx.text('railing.title'), 370, 134, { maxWidth: 630 });
  g.strokeStyle = '#d4a373';
  g.lineWidth = 10;
  g.strokeRect(4, 4, 1016, 248);
  return kit.canvasTexture(THREE, canvas);
}

// Cột bê tông sọc teal chữ dọc "STUDENT COMMUNITY" (createStudentCommunityColumnTexture)
function createStudentCommunityColumnTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(512, 1024);
  const g = canvas.getContext('2d');
  g.fillStyle = '#c4c9d0';
  g.fillRect(0, 0, 512, 1024);
  g.fillStyle = '#0891b2';
  g.fillRect(180, 0, 130, 1024);
  g.save();
  g.translate(245, 512);
  g.rotate(-Math.PI / 2);
  g.fillStyle = 'rgba(255, 255, 255, 0.88)';
  g.font = '900 68px "Plus Jakarta Sans", sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  ctx.fitText(g, ctx.text('column.title'), 0, 0, { maxWidth: 990 });
  g.restore();
  return kit.canvasTexture(THREE, canvas);
}

// Poster hộp đèn trên 6 trụ triển lãm (createAtriumPosterTexture)
function createAtriumPosterTexture(THREE, ctx, type = 'happiness') {
  const { navy, red, cyan } = ctx.palette;
  const canvas = ctx.createCanvas(512, 768);
  const g = canvas.getContext('2d');
  g.textAlign = 'center';
  if (type === 'happiness') {
    const grad = g.createLinearGradient(0, 0, 512, 768);
    grad.addColorStop(0, '#1e3a8a');
    grad.addColorStop(0.5, '#0f172a');
    grad.addColorStop(1, '#701a75');
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 768);
    g.strokeStyle = 'rgba(83, 200, 233, 0.28)';
    g.lineWidth = 2;
    for (let i = 0; i <= 512; i += 42) {
      g.beginPath();
      g.moveTo(i, 0);
      g.lineTo(256 + (i - 256) * 1.6, 220);
      g.moveTo(i, 768);
      g.lineTo(256 + (i - 256) * 1.6, 540);
      g.stroke();
    }
    kit.drawRoundedRect(g, 46, 175, 420, 58, 8, '#0284c7');
    g.fillStyle = '#ffffff';
    g.font = '900 36px "Plus Jakarta Sans", sans-serif';
    g.fillText('A UNIVERSITY OF', 256, 216);
    g.fillStyle = red;
    g.font = '900 72px "Plus Jakarta Sans", sans-serif';
    g.fillText('HAPPINESS', 256, 305);
    g.fillStyle = '#ffffff';
    g.font = 'italic 700 42px Georgia, serif';
    g.fillText('And', 256, 352);
    g.fillStyle = cyan;
    g.font = '900 78px "Plus Jakarta Sans", sans-serif';
    g.fillText('SUCCESS', 256, 428);
    g.strokeStyle = 'rgba(255,255,255,0.22)';
    g.lineWidth = 2.5;
    g.strokeText('SUCCESS', 256, 505);
  } else if (type === 'clubs') {
    g.fillStyle = '#0f294a';
    g.fillRect(0, 0, 512, 768);
    g.fillStyle = '#ffffff';
    g.font = '900 34px "Plus Jakarta Sans", sans-serif';
    ctx.fitText(g, ctx.text('clubs.title'), 256, 72, { maxWidth: 480 });
    g.fillStyle = cyan;
    g.font = 'italic 700 26px Georgia, serif';
    ctx.fitText(g, ctx.text('clubs.subtitle'), 256, 108, { maxWidth: 480 });
    kit.drawOfficialUMTLogo(g, ctx.palette, 256, 152, 130, true);
    const tileColors = ['#0284c7', '#38bdf8', '#ea580c', '#db2777', '#334155', '#dc2626', '#7dd3fc', '#0369a1', '#0284c7'];
    const clubNames = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => ctx.text(`clubs.${n}`));
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const k = r * 3 + c;
        const tx = 48 + c * 144;
        const ty = 205 + r * 172;
        kit.drawRoundedRect(g, tx, ty, 128, 154, 10, tileColors[k], '#ffffff', 2);
        g.fillStyle = '#ffffff';
        g.font = '900 20px "Plus Jakarta Sans", sans-serif';
        ctx.fitText(g, clubNames[k], tx + 64, ty + 90, { maxWidth: 120, maxLines: 2 });
      }
    }
  } else if (type === 'scholarship') {
    const grad = g.createLinearGradient(0, 0, 0, 768);
    grad.addColorStop(0, navy);
    grad.addColorStop(1, '#0284c7');
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 768);
    kit.drawOfficialUMTLogo(g, ctx.palette, 256, 56, 120, true);
    g.fillStyle = '#ffffff';
    g.font = '900 28px "Plus Jakarta Sans", sans-serif';
    ctx.fitText(g, ctx.text('scholarship.line1'), 256, 114, { maxWidth: 480 });
    g.fillStyle = '#fde047';
    ctx.fitText(g, ctx.text('scholarship.line2'), 256, 152, { maxWidth: 480 });
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 4; c++) {
        const px = 52 + c * 106;
        const py = 188 + r * 134;
        kit.drawRoundedRect(g, px, py, 90, 112, 12, '#e0f2fe', cyan, 2);
        g.fillStyle = '#fed7aa';
        g.beginPath();
        g.arc(px + 45, py + 42, 20, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = navy;
        g.fillRect(px + 18, py + 66, 54, 34);
      }
    }
  } else if (type === 'business') {
    const grad = g.createLinearGradient(0, 0, 0, 768);
    grad.addColorStop(0, '#059669');
    grad.addColorStop(0.28, '#065f46');
    grad.addColorStop(0.55, '#1e293b');
    grad.addColorStop(1, '#0f172a');
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 768);
    g.fillStyle = '#ffffff';
    g.font = 'italic 900 40px "Plus Jakarta Sans", sans-serif';
    ctx.fitText(g, ctx.text('business.line1'), 256, 108, { maxWidth: 490 });
    ctx.fitText(g, ctx.text('business.line2'), 256, 158, { maxWidth: 490 });
    g.strokeStyle = '#f97316';
    g.lineWidth = 6;
    g.beginPath();
    const pts = [[60, 540], [125, 460], [185, 510], [250, 410], [315, 480], [385, 375], [445, 435]];
    pts.forEach(([x, y], i) => (i === 0 ? g.moveTo(x, y) : g.lineTo(x, y)));
    g.stroke();
    pts.forEach(([x, y]) => {
      g.fillStyle = 'rgba(251, 146, 60, 0.35)';
      g.fillRect(x - 8, y, 16, 560 - y);
      g.fillStyle = '#fef08a';
      g.beginPath();
      g.arc(x, y, 9, 0, Math.PI * 2);
      g.fill();
    });
    g.fillStyle = red;
    g.beginPath();
    g.moveTo(0, 620);
    g.lineTo(68, 675);
    g.lineTo(52, 768);
    g.lineTo(24, 768);
    g.lineTo(38, 685);
    g.lineTo(0, 650);
    g.closePath();
    g.fill();
  } else if (type === 'sports') {
    const grad = g.createLinearGradient(0, 0, 0, 768);
    grad.addColorStop(0, '#0d9488');
    grad.addColorStop(0.5, '#0284c7');
    grad.addColorStop(1, '#1e3a8a');
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 768);
    g.fillStyle = '#ffffff';
    g.font = 'italic 900 36px "Plus Jakarta Sans", sans-serif';
    ctx.fitText(g, ctx.text('sports.line1'), 256, 105, { maxWidth: 490 });
    ctx.fitText(g, ctx.text('sports.line2'), 256, 152, { maxWidth: 490 });
    g.strokeStyle = cyan;
    g.lineWidth = 5;
    g.beginPath();
    g.ellipse(256, 310, 180, 70, -0.2, 0, Math.PI * 2);
    g.stroke();
    g.fillStyle = '#fed7aa';
    g.beginPath();
    g.arc(256, 430, 46, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = navy;
    g.fillRect(186, 485, 140, 220);
  } else {
    const grad = g.createLinearGradient(0, 0, 0, 768);
    grad.addColorStop(0, '#0284c7');
    grad.addColorStop(0.5, '#1e1b4b');
    grad.addColorStop(1, '#090d16');
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 768);
    g.fillStyle = '#ffffff';
    g.font = '900 36px "Plus Jakarta Sans", sans-serif';
    ctx.fitText(g, ctx.text('it.line1'), 256, 102, { maxWidth: 490 });
    ctx.fitText(g, ctx.text('it.line2'), 256, 148, { maxWidth: 490 });
    kit.drawRoundedRect(g, 48, 220, 416, 260, 14, '#0f172a', cyan, 4);
    g.fillStyle = '#38bdf8';
    g.font = '700 20px monospace';
    ctx.fitText(g, ctx.text('it.screen1'), 256, 310, { maxWidth: 396 });
    g.fillStyle = '#a7f3d0';
    ctx.fitText(g, ctx.text('it.screen2'), 256, 365, { maxWidth: 396 });
  }
  return kit.canvasTexture(THREE, canvas);
}

// Phông sân khấu "VNPR AWARDS 2025" (drawAtriumVnprStageBanner, chỉ giữ nội dung mặc định)
function createVnprStageTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(1024, 512);
  const g = canvas.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 1024, 512);
  grad.addColorStop(0, '#001a45');
  grad.addColorStop(0.6, ctx.palette.navy);
  grad.addColorStop(1, '#3b0764');
  g.fillStyle = grad;
  g.fillRect(0, 0, 1024, 512);
  kit.drawOfficialUMTLogo(g, ctx.palette, 360, 68, 150, true);
  kit.drawRoundedRect(g, 540, 42, 160, 48, 8, '#ffffff');
  g.fillStyle = ctx.palette.red;
  g.font = '900 26px "Plus Jakarta Sans", sans-serif';
  g.textAlign = 'center';
  ctx.fitText(g, ctx.text('stage.badge'), 620, 74, { maxWidth: 150 });
  g.fillStyle = '#fde047';
  g.font = 'italic 700 34px Georgia, serif';
  ctx.fitText(g, ctx.text('stage.kicker'), 512, 175, { maxWidth: 980 });
  g.font = '900 68px "Plus Jakarta Sans", sans-serif';
  ctx.fitText(g, ctx.text('stage.title'), 512, 245, { maxWidth: 980 });
  g.fillStyle = ctx.palette.cyan;
  g.font = '800 26px "Plus Jakarta Sans", sans-serif';
  ctx.fitText(g, ctx.text('stage.subtitle'), 512, 305, { maxWidth: 980 });
  const wave = g.createLinearGradient(0, 380, 1024, 512);
  wave.addColorStop(0, ctx.palette.cyan);
  wave.addColorStop(0.5, '#f43f5e');
  wave.addColorStop(1, '#facc15');
  g.fillStyle = wave;
  g.fillRect(0, 410, 1024, 102);
  return kit.canvasTexture(THREE, canvas);
}

// ------------------------------------------------------------------ dựng phòng

export function build(THREE, ctx) {
  const group = new THREE.Group();
  const colliders = [];
  const { w: W, d: L, h: H } = meta.size;
  const add = (obj, x, y, z, ry = 0) => {
    obj.position.set(x, y, z);
    if (ry) obj.rotation.y = ry;
    group.add(obj);
    return obj;
  };
  const glow = (color) => new THREE.MeshBasicMaterial({ color }); // đèn / hộp đèn tự phát sáng

  // 1. Sàn gạch kem, thảm terrazzo bán nguyệt trước cầu thang, thảm xám chân cầu thang phải
  const tileRepeat = [W / 2.4, L / 2.4];
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(W, L),
    ctx.mat('floorTile', { map: kit.createCreamTileTexture(THREE, ctx, tileRepeat), repeat: tileRepeat }),
  );
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);
  const flat = kit.parts(THREE);
  flat.add(new THREE.CircleGeometry(5.6, 40), 0x9ca3af, { pos: [0.15, 0.01, -2.55], rot: [-Math.PI / 2, 0, 0], scale: [1.22, 0.72, 1] });
  flat.box(1.55, 0.015, 0.82, 0x475569, { pos: [3.85, 0.01, -3.45] });
  group.add(flat.mesh(ctx, { outline: false }));

  // 2. Trần phẳng đồng bộ + lưới đèn LED âm trần
  group.add(kit.createCeiling(THREE, ctx, W, L, H));

  // 3. Tường: vách kính hai tầng ở trái (W) và sau (S), tường kem ở N, E
  group.add(kit.buildWalls(THREE, ctx, meta, { color: ctx.palette.wall, glassWalls: ['S', 'W'] }).group);
  const hasFrame = (id) => (meta.frames || []).some((f) => f.id === id);
  group.add(kit.buildFrames(THREE, ctx, { ...meta, frames: meta.frames.filter((f) => !meta.displayZones?.[f.id]) }));

  // 4. Cầu thang khán đài "UMT+ LIBRARY" (gốc ở z = -3.6, như stairGroup bản gốc)
  const SZ = -3.6;
  const stair = kit.parts(THREE);
  const glowStrips = kit.parts(THREE);
  stair.pushTRS([0, 0, SZ]);
  glowStrips.pushTRS([0, 0, SZ]);
  for (let s = 0; s < 12; s++) {
    const stepH = (s + 1) * 0.22;
    const stepZ = -s * 0.34;
    stair.box(2.45, 0.22, 0.36, 0xd8b48a, { pos: [-2.98, stepH - 0.11, stepZ] });
    stair.box(2.25, 0.22, 0.36, 0xd8b48a, { pos: [3.08, stepH - 0.11, stepZ] });
    glowStrips.box(2.4, 0.03, 0.03, 0xfde047, { pos: [-2.98, stepH - 0.02, stepZ + 0.17] });
  }
  for (let b = 0; b < 6; b++) {
    stair.box(3.52, 0.44, 0.7, 0x8be0f7, { pos: [0.05, (b + 1) * 0.44 - 0.22, -b * 0.68 - 0.15] });
  }
  [-4.28, 4.26].forEach((bx) => stair.box(0.22, 1.85, 4.5, 0xc88a4b, { pos: [bx, 1.45, -1.95], rot: [0.48, 0, 0] }));
  stair.box(9.2, 0.28, 2.2, 0xe5d3b8, { pos: [0, 2.64, -4.85] });
  [-0.65, 0.58].forEach((bx) => stair.box(0.28, 0.34, 0.2, 0x0f172a, { pos: [bx, 0.62, -0.58] })); // 2 balo
  stair.cyl(0.48, 0.48, H - 2.4, 24, 0x0891b2, { pos: [-3.15, 2.4 + (H - 2.4) / 2, -3.55] }); // cột teal phía trên
  stair.cyl(0.476, 0.476, 0.01, 24, 0x0891b2, { pos: [-3.15, H - 0.26, -3.55] });
  stair.pop();
  glowStrips.pop();
  group.add(stair.mesh(ctx));
  group.add(new THREE.Mesh(glowStrips.geometry(), glow(0xfde047)));
  colliders.push({ x: 0, z: -6.5, w: 8.8, d: 6.3 });

  const railBack = kit.box(THREE, ctx, 5.6, 0.85, 0.08, 0x1e293b);
  railBack.name = 'zone-group:railing-library';
  add(railBack, -0.35, 3.18, SZ - 4.15);
  if (hasFrame('railing-library')) {
    const railPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 0.85),
      new THREE.MeshBasicMaterial({ map: createLibraryRailingTexture(THREE, ctx) }),
    );
    railPlate.name = 'frame:railing-library';
    railPlate.userData.keepWhenEmpty = true;
    railPlate.position.set(0, 0, 0.045);
    railBack.add(railPlate);
  }

  const commCol = new THREE.Mesh(
    new THREE.CylinderGeometry(0.64, 0.64, H, 36),
    ctx.toon('#ffffff', { map: createStudentCommunityColumnTexture(THREE, ctx) }),
  );
  kit.addOutline(THREE, ctx, commCol, 0x475569, 0.35);
  kit.addColumnCap(THREE, commCol, 0.64, H / 2 - 0.255, 36);
  add(commCol, 1.55, H / 2, SZ - 0.25);
  colliders.push(...kit.circleColliders(1.55, SZ - 0.25, 0.64));

  // Sinh viên trên cầu thang: 2 bạn nữ ngồi bậc cyan dưới (quay đầu), 2 bạn đi xuống, 3 bạn ngồi bậc trên
  const girls = [-0.32, 0.22].map((x) => {
    const girl = kit.createCartoonPersonNPC(THREE, ctx, {
      shirtColor: 0xf8fafc,
      collarColor: 0x0284c7,
      pantsColor: 0x0f172a,
      longHair: true,
    });
    girl.scale.set(0.95, 0.84, 0.95);
    return add(girl, x, 0.42, SZ - 0.62);
  });
  add(
    kit.createCartoonPersonNPC(THREE, ctx, { shirtColor: 0x991b1b, collarColor: 0xf8fafc, pantsColor: 0x0f172a, merge: true }),
    -2.85, 1.54, SZ - 2.15,
  );
  add(
    kit.createCartoonPersonNPC(THREE, ctx, { shirtColor: 0x0284c7, collarColor: 0xf8fafc, pantsColor: 0x475569, longHair: true, merge: true }),
    -2.25, 1.76, SZ - 2.45,
  );
  [-0.35, 0.12, 0.55].forEach((ux) => {
    const st = kit.createCartoonPersonNPC(THREE, ctx, {
      shirtColor: 0xf8fafc,
      collarColor: ctx.palette.navy,
      pantsColor: 0x1e293b,
      merge: true,
    });
    st.scale.set(0.9, 0.8, 0.9);
    add(st, ux, 1.76, SZ - 2.65);
  });

  // 5. Đảo "UMT BOOKSTORE": mặt tiền gỗ kem, biển tên, 3 kệ sách mặt kính (group xoay như bản gốc)
  const BX = 8.2;
  const BZ = -6.8;
  const BR = -0.32;
  const bookstore = new THREE.Group();
  bookstore.position.set(BX, 0, BZ);
  bookstore.rotation.y = BR;
  group.add(bookstore);
  const bsHeader = kit.box(THREE, ctx, 5.8, 1.45, 0.45, 0xe7dfd3);
  bsHeader.position.set(0, 3.35, 0);
  const bsBack = kit.box(THREE, ctx, 3.4, 0.52, 0.08, 0x1e293b);
  bsBack.position.set(-0.6, 2.85, 0.24);
  if (hasFrame('sign-bookstore')) {
    const bsPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 0.52),
      new THREE.MeshBasicMaterial({
        map: kit.createDoorSignTexture(THREE, ctx, ctx.text('sign.bookstore'), '', ctx.palette.navy),
      }),
    );
    bsPlate.name = 'frame:sign-bookstore';
    bsPlate.userData.keepWhenEmpty = true;
    bsPlate.position.set(0, 0, 0.045);
    bsBack.add(bsPlate);
  }
  bookstore.add(bsHeader, bsBack);

  const bayW = 1.58;
  const bayH = 2.55;
  const bayD = 0.38;
  const wood = kit.parts(THREE);
  const backs = kit.parts(THREE);
  const books = kit.parts(THREE);
  for (let bx = -1.2; bx <= 2.2; bx += 1.65) {
    kit.addBookshelfBay({ wood, backs, books }, { x: bx, w: bayW, h: bayH, d: bayD, backColor: 0xe0f2fe });
  }
  bookstore.add(wood.mesh(ctx, { material: ctx.mat('wood', { color: '#ffffff', vertexColors: true }) })); // kệ gỗ: vân gỗ thật
  bookstore.add(new THREE.Mesh(backs.geometry(), ctx.toon('#e0f2fe', { transparent: true, opacity: 0.42, depthWrite: false })));
  bookstore.add(books.mesh(ctx, { map: kit.createBookshelfRowTexture(THREE, ctx, 0), outline: false }));
  // vật cản: dãy kệ từ x cục bộ -2.0 đến 2.9 (tâm 0.45)
  const bsLocal = (lx, lz) => [BX + lx * Math.cos(BR) + lz * Math.sin(BR), BZ - lx * Math.sin(BR) + lz * Math.cos(BR)];
  const [bcx, bcz] = bsLocal(0.45, 0);
  colliders.push(kit.rotCollider(bcx, bcz, 4.9, 0.6, BR));

  // 6. Chuỗi 6 trụ triển lãm gỗ cong trên bục gỗ, poster hộp đèn hai mặt
  const monoliths = [
    { x: 2.35, z: 2.55, rotY: -Math.PI * 0.72, type: 'business', backType: 'happiness' },
    { x: 0.45, z: 4.35, rotY: -Math.PI * 0.82, type: 'sports', backType: 'clubs' },
    { x: -1.65, z: 5.85, rotY: -Math.PI * 0.88, type: 'happiness', backType: 'scholarship' },
    { x: 3.85, z: 0.85, rotY: -Math.PI * 0.62, type: 'clubs', backType: 'it' },
    { x: 5.15, z: -0.95, rotY: -Math.PI * 0.55, type: 'scholarship', backType: 'sports' },
    { x: 6.35, z: -2.75, rotY: -Math.PI * 0.48, type: 'it', backType: 'business' },
  ];
  const posterMats = {};
  const posterMat = (type) =>
    posterMats[type] || (posterMats[type] = new THREE.MeshBasicMaterial({ map: createAtriumPosterTexture(THREE, ctx, type) }));
  const posterGeo = new THREE.PlaneGeometry(1.38, 2.12);
  for (let idx = 0; idx < monoliths.length; idx++) {
    const m = monoliths[idx];
    const pod = new THREE.Group();
    pod.name = `zone-group:pod-${idx + 1}`;
    pod.position.set(m.x, 0, m.z);
    pod.rotation.y = m.rotY;
    const podPart = kit.parts(THREE);
    podPart.cyl(1.45, 1.45, 0.38, 28, 0xd99b4e, { pos: [0, 0.19, 0], scale: [1.35, 1, 0.82] });
    podPart.box(1.52, 2.28, 0.34, 0xc88a4b, { pos: [0, 1.52, 0] });
    pod.add(podPart.mesh(ctx, { outlineColor: 0x78350f, outlineOpacity: 0.35 }));
    const podId = `pod-${idx + 1}`;
    const frontMat = hasFrame(podId) ? posterMat(m.type).clone() : posterMat(m.type);
    const front = new THREE.Mesh(posterGeo, frontMat);
    if (hasFrame(podId)) {
      front.name = 'frame:' + podId;
      front.userData.keepWhenEmpty = true;
    }
    front.position.set(0, 1.52, 0.175);
    const backP = new THREE.Mesh(posterGeo, posterMat(m.backType));
    backP.rotation.y = Math.PI;
    backP.position.set(0, 1.52, -0.175);
    pod.add(front, backP);
    group.add(pod);
    colliders.push(kit.rotCollider(m.x, m.z, 3.0, 1.4, m.rotY));
  }

  // 7. Băng ghế gỗ cong cạnh vách kính, cột bê tông vuông + chậu cây ở lối vào (pano_l_12)
  add(kit.box(THREE, ctx, 1.25, 0.42, 5.8, 0xd99b4e), -4.85, 0.21, 3.85, 0.38);
  colliders.push(kit.rotCollider(-4.85, 3.85, 1.3, 5.85, 0.38));
  const cols = kit.parts(THREE);
  [-1.2, 2.8, 6.8].forEach((cz) => {
    cols.box(0.78, H, 0.78, 0xcbd5e1, { pos: [-7.8, H / 2, cz] });
    colliders.push({ x: -7.8, z: cz, w: 0.8, d: 0.8 });
    add(kit.createLushPottedPlant(THREE, ctx, 1.18), -7.1, 0, cz - 0.65);
    colliders.push({ x: -7.1, z: cz - 0.65, w: 0.75, d: 0.75 });
  });
  group.add(cols.mesh(ctx));

  // 8. Phông sân khấu "VNPR AWARDS 2025" + bảng "UMT CREATIVE TOWER" (pano_l_12)
  const stageRot = Math.PI * 0.22;
  const stageBack = kit.box(THREE, ctx, 5.6, 2.75, 0.18, 0x1e293b);
  stageBack.name = 'zone-group:stage-vnpr';
  add(stageBack, -7.9, 1.38, -3.85, stageRot);
  if (hasFrame('stage-vnpr')) {
    const stagePlate = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 2.75),
      new THREE.MeshBasicMaterial({ map: createVnprStageTexture(THREE, ctx) }),
    );
    stagePlate.name = 'frame:stage-vnpr';
    stagePlate.userData.keepWhenEmpty = true;
    stagePlate.position.set(0, 0, 0.095);
    stageBack.add(stagePlate);
  }

  const towerBack = kit.box(THREE, ctx, 2.4, 0.92, 0.08, 0x1e293b);
  towerBack.name = 'zone-group:sign-tower';
  add(towerBack, -7.9, 3.28, -3.85, stageRot);
  if (hasFrame('sign-tower')) {
    const towerPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 0.92),
      new THREE.MeshBasicMaterial({
        map: kit.createDoorSignTexture(THREE, ctx, ctx.text('sign.tower.title'), ctx.text('sign.tower.sub'), ctx.palette.navy),
      }),
    );
    towerPlate.name = 'frame:sign-tower';
    towerPlate.userData.keepWhenEmpty = true;
    towerPlate.position.set(0, 0, 0.045);
    towerBack.add(towerPlate);
  }
  colliders.push(kit.rotCollider(-7.9, -3.85, 5.6, 0.24, stageRot));

  // Chuyển động tự chạy: 2 bạn nữ ngồi bậc cyan quay đầu trò chuyện
  const update = (dt, t) => {
    girls[0].userData.headGroup.rotation.y = Math.sin(t * 1.6) * 0.14;
    girls[1].userData.headGroup.rotation.y = Math.cos(t * 1.5) * 0.14;
  };

  return { group, colliders, update };
}

// Ghi chú: giữ sàn gạch kem + thảm terrazzo bán nguyệt, trần với vòm lam gỗ elip và 5 ray đèn, cầu thang
// 2 lối bậc gỗ + khán đài cyan + lan can gỗ + chiếu nghỉ, dải kính "UMT LIBRARY", cột teal và cột
// "STUDENT COMMUNITY", 7 sinh viên trên cầu thang, đảo UMT BOOKSTORE (3 kệ sách), 6 trụ triển lãm poster
// hai mặt, băng ghế gỗ, 3 cột bê tông + chậu cây, phông VNPR AWARDS 2025 + bảng UMT CREATIVE TOWER.
// Đổi: 4 tường dựng bằng kit.buildWalls (W, S là vách kính; cửa 'main' ở vách kính W), cầu thang chỉ để
// ngắm (cả khối là vật cản), các khối lặp lại gộp mesh / InstancedMesh, mỗi đảo sách dùng chung 1 texture
// gáy sách. Bỏ: nút đổi banner sân khấu / bật tắt đèn và biến trạng thái, dải LED hắt sáng bật/tắt theo nút.
