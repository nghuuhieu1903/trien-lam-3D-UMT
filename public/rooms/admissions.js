// Phòng Tuyển Sinh UMT — Trung Tâm Tư Vấn & Trải Nghiệm (pano_*_8). Tách từ buildAdmissionsOfficeScene()
// trong umt_3d_virtual_campus_tour_a_kh_ng_gian_3d.html, theo khuôn phòng (lib/rooms/contract.js).
import * as kit from './_lib/umt-kit.js';

const ORIG_W = 14.0;
const ORIG_L = 12.0;

export const meta = {
  id: 'admissions',
  name: 'Phòng Tuyển Sinh',
  floor: 1,
  size: { w: 14.0, d: 12.0, h: 5.0 },
  doors: [
    // cửa kính đôi "EXIT LỐI THOÁT" ở vách kính bên trái (-X), thông ra hành lang Sảnh Tầng 1
    { id: 'main', wall: 'W', offset: 2.45, width: 2.0, height: 2.6 },
  ],
  frames: [
    { id: 'f1', wall: 'N', offset: -5.8, y: 1.7, w: 1.4, h: 1.0 },
    { id: 'f2', wall: 'E', offset: -4.75, y: 1.7, w: 1.4, h: 1.0 },
    { id: 'f3', wall: 'E', offset: -2.6, y: 1.7, w: 1.4, h: 1.0 },
    { id: 'f4', wall: 'E', offset: -0.45, y: 1.7, w: 1.4, h: 1.0 },
    { id: 'board-journey', kind: 'standee', x: -5.02, y: 1.15, z: 1.35, rot: -90, w: 1.35, h: 0.92, standX: -0.8, standZ: 0.25 },
    { id: 'art-lotus', kind: 'standee', x: -4.92, y: 1.08, z: -1.05, rot: -96.9, w: 1.48, h: 0.96, standX: -0.8, standZ: -0.8 },
  ],
  spawn: { x: -0.3, z: -0.2, facing: 'N' },
  points: [
    {
      id: 'adm-glass-room',
      title: 'Phòng Kính Ban Giám Đốc, 4 Ghế Đa Sắc & Máy In Brother',
      tag: 'Mặt Trước Phòng Tuyển Sinh',
      desc: 'Phòng làm việc & tiếp khách riêng ngăn bằng vách kính cường lực dán dải decal hộp quà đỏ-vàng dọc chân kính. Ngay phía trong kính là hàng 4 chiếc ghế nhựa đục lỗ rực rỡ (1 Xanh biển, 2 Xanh lá, 1 Vàng tươi), bàn làm việc của Quản lý cùng cây xanh và bảng lật flipchart. Bên trái ngoài vách kính là tủ gỗ đặt máy in đa năng Brother đen.',
      specs: [
        { label: 'Điểm nhấn', value: '4 Ghế Xanh - Lá - Vàng & Decal Quà' },
        { label: 'Thiết bị', value: 'Máy in Brother & Phòng Quản lý' },
      ],
      x: 0.8, y: 1.35, z: -3.55, standX: 0.4, standZ: -1.1,
    },
    {
      id: 'adm-consult-table',
      title: 'Bàn Tư Vấn Tuyển Sinh, Vòng Quay May Mắn & Tranh Hoa Sen',
      tag: 'Khu Tư Vấn Trực Tiếp',
      desc: 'Bàn tư vấn gỗ sáng màu nơi hai chuyên viên Tuyển sinh mặc áo polo trắng UMT đang tư vấn trực tiếp cùng laptop Dell cho hai bạn học sinh/phụ huynh ngồi trên ghế xoay lưới xám. Phía sau là Vòng Quay May Mắn (Lucky Wheel), giá vẽ Tranh Hoa Sen xanh-vàng rực rỡ và bảng sơ đồ tư duy UMT.',
      specs: [
        { label: 'Trải nghiệm', value: 'Vòng Quay May Mắn Quà Tặng UMT' },
        { label: 'Nghệ thuật', value: 'Tranh Sơn Dầu Hoa Sen & Mindmap' },
      ],
      x: -3.2, y: 1.35, z: 0.25, standX: -0.8, standZ: 0.25,
    },
    {
      id: 'adm-bear-tree',
      title: 'Tháp Cây Thông Gấu Bông Teddy UMT Khổng Lồ',
      tag: 'Góc Check-in Đặc Trưng',
      desc: 'Biểu tượng check-in cực kỳ độc đáo của Phòng Tuyển Sinh UMT: hai cây thông hình tháp nón được xếp hoàn toàn từ hàng chục chú Gấu bông Teddy nâu mặc áo thun xanh dương in chữ UMT, kế bên là cờ lưu niệm đỏ và các ngôi sao vàng treo trên vách kính.',
      specs: [
        { label: 'Cấu tạo', value: 'Tháp 6 tầng Gấu bông Teddy UMT' },
        { label: 'Trang trí', value: 'Sao vàng & Cờ lưu niệm UMT' },
      ],
      x: -5.15, y: 1.45, z: 2.85, standX: -0.9, standZ: 1.85,
    },
    {
      id: 'adm-certificates-desk',
      title: 'Dãy Bàn Chữ L, Bộ Sưu Tập Bằng Khen & Cột Tròn Xám',
      tag: 'Khu Làm Việc Chuyên Viên',
      desc: 'Hệ thống bàn làm việc chữ L chân sắt trắng có vách kính mờ bo tròn ngăn cách. Dọc trên mặt bàn trưng bày trang trọng hàng loạt khung Giấy Khen ("Team 2"), Thư Cảm Ơn các trường THPT, ảnh tập thể, bình hoa khô và cặp Gấu bông UMT. Phía sau là cột trụ tròn lớn màu xám bê tông và tường hiệu ứng cam đất.',
      specs: [
        { label: 'Thành tích', value: '14+ Khung Giấy Khen & Thư Cảm Ơn' },
        { label: 'Kiến trúc', value: 'Cột tròn bê tông & Tường hồng-xám' },
      ],
      x: 2.15, y: 1.25, z: 1.2, standX: 0.2, standZ: 0.4,
    },
    {
      id: 'adm-curved-beam',
      title: 'Dầm Vòm Trần Màu Đồng Cam Đất, Trần LED Phẳng & Nơ Hồng',
      tag: 'Kiến Trúc Trần & Lối Ra Sảnh',
      desc: 'Trên hệ trần phẳng sáng đồng bộ gắn đèn LED âm trần nổi bật dải dầm vòm cong mềm mại sơn hiệu ứng màu nâu đồng/cam đất ấm áp kết hợp đôi nơ hồng lớn rực rỡ. Cửa kính đôi bên trái có biển "EXIT LỐI THOÁT" dẫn thẳng ra hành lang Sảnh Tầng 1 và ONE UMT HUB.',
      specs: [
        { label: 'Điểm nhấn trần', value: 'Dầm vòm cong Cam đất & Nơ hồng' },
        { label: 'Kết nối', value: 'Cửa kính thông ra Sảnh Tầng 1' },
      ],
      x: -0.5, y: 4.35, z: -0.5, standX: -0.8, standZ: 0.5,
    },
  ],
  // Chữ vẽ trong phòng, admin sửa ở "Sửa phòng" > Nội dung (ctx.text)
  texts: {
    'board.title': { label: 'Bảng hành trình – tiêu đề', default: 'HÀNH TRÌNH TÂN SINH VIÊN UMT', maxLength: 60 },
    'board.step1': { label: 'Bảng hành trình – bước 1', default: '1. Tư vấn Ngành học', maxLength: 40 },
    'board.step2': { label: 'Bảng hành trình – bước 2', default: '2. Xét tuyển Học bổng', maxLength: 40 },
    'board.step3': { label: 'Bảng hành trình – bước 3', default: '3. Nhập học ONE HUB', maxLength: 40 },
    'wheel.1': { label: 'Vòng quay may mắn – ô 1', default: 'GẤU UMT', maxLength: 16 },
    'wheel.2': { label: 'Vòng quay may mắn – ô 2', default: 'BALO', maxLength: 16 },
    'wheel.3': { label: 'Vòng quay may mắn – ô 3', default: 'BÌNH NƯỚC', maxLength: 16 },
    'wheel.4': { label: 'Vòng quay may mắn – ô 4', default: 'ÁO THUN', maxLength: 16 },
    'wheel.5': { label: 'Vòng quay may mắn – ô 5', default: 'SỔ TAY', maxLength: 16 },
    'wheel.6': { label: 'Vòng quay may mắn – ô 6', default: 'MÓC KHÓA', maxLength: 16 },
    'wheel.7': { label: 'Vòng quay may mắn – ô 7', default: 'VOUCHER', maxLength: 16 },
    'wheel.8': { label: 'Vòng quay may mắn – ô 8', default: 'QUÀ VIP', maxLength: 16 },
    'cert.sponsor.title': { label: 'Khung chứng nhận tài trợ – dòng 1', default: 'CHỨNG NHẬN TÀI TRỢ', maxLength: 40 },
    'cert.sponsor.sub': { label: 'Khung chứng nhận tài trợ – dòng 2', default: 'TUYỂN SINH UMT', maxLength: 40 },
    'cert.merit.title': { label: 'Khung giấy khen – tiêu đề', default: 'GIẤY KHEN', maxLength: 30 },
    'cert.thanks.title': { label: 'Khung thư cảm ơn – tiêu đề', default: 'THƯ CẢM ƠN', maxLength: 30 },
    'cert.team': { label: 'Khung giấy khen / thư cảm ơn – tên đội', default: 'Team Tuyển Sinh', maxLength: 40 },
  },
  displayZones: {
    'board-journey': {
      label: 'Bảng sơ đồ Hành trình Tân sinh viên',
      textKeys: ['board.title', 'board.step1', 'board.step2', 'board.step3'],
      pointId: 'adm-consult-table',
    },
    'art-lotus': {
      label: 'Giá vẽ Tranh Hoa Sen',
      textKeys: [],
      pointId: 'adm-consult-table',
    },
  },
};

// ------------------------------------------------------------------ texture riêng của phòng

// Tranh hoa sen (mode 0) / sơ đồ hành trình tân sinh viên (mode 1) – drawAdmissionsLotusArt
function createAdmissionsArtTexture(THREE, ctx, mode = 0) {
  const canvas = ctx.createCanvas(512, 320);
  const g = canvas.getContext('2d');
  if (mode === 0) {
    const grad = g.createLinearGradient(0, 0, 512, 320);
    grad.addColorStop(0, '#fef08a');
    grad.addColorStop(0.45, '#86efac');
    grad.addColorStop(1, '#0284c7');
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 320);
    const padColors = ['#0369a1', '#0d9488', '#15803d', '#0284c7', '#2dd4bf', '#65a30d'];
    for (let i = 0; i < 24; i++) {
      g.fillStyle = padColors[i % padColors.length];
      g.beginPath();
      g.ellipse(((i * 67) % 480) + 20, ((i * 43) % 260) + 35, 36 + (i % 3) * 14, 22 + (i % 2) * 10, (i % 4) * 0.3, 0, Math.PI * 2);
      g.fill();
    }
    for (let f = 0; f < 14; f++) {
      const fx = 45 + ((f * 73) % 430);
      const fy = 40 + ((f * 53) % 240);
      g.fillStyle = '#ffffff';
      for (let p = 0; p < 6; p++) {
        const ang = (p / 6) * Math.PI * 2;
        g.beginPath();
        g.ellipse(fx + Math.cos(ang) * 10, fy + Math.sin(ang) * 10, 11, 6, ang, 0, Math.PI * 2);
        g.fill();
      }
      g.fillStyle = '#facc15';
      g.beginPath();
      g.arc(fx, fy, 6, 0, Math.PI * 2);
      g.fill();
    }
  } else {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 512, 320);
    g.fillStyle = '#0284c7';
    g.font = '900 32px "Plus Jakarta Sans", sans-serif';
    g.textAlign = 'center';
    ctx.fitText(g, ctx.text('board.title'), 256, 55, { maxWidth: 480 });
    ['board.step1', 'board.step2', 'board.step3'].forEach((key, idx) => {
      kit.drawRoundedRect(g, 32 + idx * 154, 110, 140, 140, 16, '#e0f2fe', '#0284c7', 3);
      g.fillStyle = '#0f172a';
      g.font = '800 14px "Plus Jakarta Sans", sans-serif';
      ctx.fitText(g, ctx.text(key), 102 + idx * 154, 180, { maxWidth: 128, maxLines: 3 });
    });
  }
  g.strokeStyle = '#d4a373';
  g.lineWidth = 8;
  g.strokeRect(4, 4, 504, 312);
  return kit.canvasTexture(THREE, canvas);
}

// Vòng quay may mắn 8 ô quà (createLuckyWheelTexture)
function createLuckyWheelTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(512, 512);
  const g = canvas.getContext('2d');
  const cx = 256;
  const cy = 256;
  const r = 240;
  const colors = ['#ef4444', '#ffffff', '#38bdf8', '#facc15', '#f97316', '#ffffff', '#0284c7', '#ec4899'];
  const labels = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => ctx.text(`wheel.${n}`));
  for (let i = 0; i < 8; i++) {
    const a0 = (i / 8) * Math.PI * 2;
    const a1 = ((i + 1) / 8) * Math.PI * 2;
    g.beginPath();
    g.moveTo(cx, cy);
    g.arc(cx, cy, r, a0, a1);
    g.closePath();
    g.fillStyle = colors[i];
    g.fill();
    g.strokeStyle = '#dc2626';
    g.lineWidth = 4;
    g.stroke();
    g.save();
    g.translate(cx, cy);
    g.rotate(a0 + Math.PI / 8);
    g.fillStyle = colors[i] === '#ffffff' || colors[i] === '#facc15' ? '#0f172a' : '#ffffff';
    g.font = '800 20px "Plus Jakarta Sans", sans-serif';
    g.textAlign = 'right';
    ctx.fitText(g, labels[i], r - 28, 7, { maxWidth: 168 });
    g.restore();
  }
  g.beginPath();
  g.arc(cx, cy, r, 0, Math.PI * 2);
  g.strokeStyle = '#dc2626';
  g.lineWidth = 14;
  g.stroke();
  g.beginPath();
  g.arc(cx, cy, 32, 0, Math.PI * 2);
  g.fillStyle = '#dc2626';
  g.fill();
  g.strokeStyle = '#ffffff';
  g.lineWidth = 6;
  g.stroke();
  return kit.canvasTexture(THREE, canvas);
}

// Khung Giấy Khen / Thư Cảm Ơn / Chứng nhận tài trợ (createCertificateFrameTexture)
function createCertificateFrameTexture(THREE, ctx, type = 'merit') {
  const canvas = ctx.createCanvas(256, 192);
  const g = canvas.getContext('2d');
  g.textAlign = 'center';
  if (type === 'dark') {
    g.fillStyle = '#1e3a8a';
    g.fillRect(0, 0, 256, 192);
    g.strokeStyle = '#0f172a';
    g.lineWidth = 14;
    g.strokeRect(0, 0, 256, 192);
    g.fillStyle = '#fde047';
    g.font = '800 18px "Plus Jakarta Sans", sans-serif';
    ctx.fitText(g, ctx.text('cert.sponsor.title'), 128, 82, { maxWidth: 236 });
    g.fillStyle = '#bae6fd';
    g.font = '700 13px "Plus Jakarta Sans", sans-serif';
    ctx.fitText(g, ctx.text('cert.sponsor.sub'), 128, 115, { maxWidth: 224 });
  } else {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, 256, 192);
    g.strokeStyle = type === 'gold' ? '#d97706' : '#f1f5f9';
    g.lineWidth = 14;
    g.strokeRect(0, 0, 256, 192);
    g.strokeStyle = '#eab308';
    g.lineWidth = 3;
    g.strokeRect(18, 18, 220, 156);
    g.fillStyle = '#0284c7';
    g.font = '900 15px "Plus Jakarta Sans", sans-serif';
    g.fillText('UMT UNIVERSITY', 128, 46);
    g.fillStyle = '#dc2626';
    g.font = '900 22px "Plus Jakarta Sans", sans-serif';
    ctx.fitText(g, ctx.text(type === 'gold' ? 'cert.thanks.title' : 'cert.merit.title'), 128, 82, { maxWidth: 210 });
    g.fillStyle = '#0f172a';
    g.font = '800 16px "Plus Jakarta Sans", sans-serif';
    ctx.fitText(g, ctx.text('cert.team'), 128, 114, { maxWidth: 210 });
    g.fillStyle = '#eab308';
    g.beginPath();
    g.arc(64, 144, 12, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ef4444';
    g.beginPath();
    g.arc(192, 144, 11, 0, Math.PI * 2);
    g.fill();
  }
  return kit.canvasTexture(THREE, canvas);
}

// ------------------------------------------------------------------ đồ vật riêng (thêm vào khối gộp)

// Gấu bông Teddy nâu mặc áo xanh UMT (createUMTTeddyPlush), mặt hướng +Z, cao ≈ 0.38·s m
function addTeddy(p, s, seg = 8) {
  const fur = 0xd99b52;
  p.box(0.2 * s, 0.18 * s, 0.15 * s, 0x1d4ed8, { pos: [0, 0.11 * s, 0] });
  p.sphere(0.105 * s, seg, seg - 2, fur, { pos: [0, 0.26 * s, 0] });
  [-0.075, 0.075].forEach((ex) => {
    p.sphere(0.038 * s, 6, 4, fur, { pos: [ex * s, 0.34 * s, 0] });
    p.box(0.07 * s, 0.07 * s, 0.11 * s, fur, { pos: [ex * s, 0.04 * s, 0.05 * s] });
  });
}

// Nơ hồng treo miệng gió (createPinkCeilingBow)
function createPinkCeilingBow(THREE, ctx) {
  const pink = 0xf43f5e;
  return kit
    .parts(THREE)
    .box(0.24, 0.16, 0.08, pink, { pos: [-0.11, 0, 0], rot: [0, 0, 0.22] })
    .box(0.24, 0.16, 0.08, pink, { pos: [0.11, 0, 0], rot: [0, 0, -0.22] })
    .box(0.09, 0.09, 0.1, 0xe11d48)
    .box(0.07, 0.24, 0.04, pink, { pos: [-0.05, -0.15, 0], rot: [0, 0, 0.18] })
    .box(0.07, 0.24, 0.04, pink, { pos: [0.05, -0.15, 0], rot: [0, 0, -0.18] })
    .mesh(ctx, { outlineColor: 0x9f1239 });
}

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
  const glass = (w, h, d, opacity = 0.28) =>
    kit.box(THREE, ctx, w, h, d, 0xe0f2fe, { transparent: true, opacity, outlineOpacity: 0.3 });
  const plant = (x, z, s) => {
    add(kit.createLushPottedPlant(THREE, ctx, s), x, 0, z);
    colliders.push({ x, z, w: 0.7, d: 0.7 });
  };

  // 1. Sàn thảm ô xám be, trần phẳng đồng bộ + lưới đèn LED âm trần
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), ctx.mat('floorCarpet', { map: kit.createOneHubCarpetTexture(THREE, ctx), repeat: [W / 1.2, L / 1.2] }));
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);
  group.add(kit.createCeiling(THREE, ctx, W, L, H));

  // 2. Dầm vòm cong cam đất (22 đoạn) & đôi nơ hồng treo trần
  const beam = kit.parts(THREE);
  for (let i = 0; i < 22; i++) {
    const angle = -Math.PI * 0.15 + (i / 21) * Math.PI * 1.15;
    beam.box(0.92, 0.22, 0.34, 0xb85d2e, {
      pos: [Math.cos(angle) * 4.8 - 0.5, H - 0.11, Math.sin(angle) * 4.2 - 0.8],
      rot: [0, -angle, 0],
    });
  }
  group.add(beam.mesh(ctx, { outlineColor: 0x7c2d12, outlineOpacity: 0.32 }));

  const swirls = [
    { x: -3.6, z: -2.2 }, // nơ hồng trên lối cửa kính
    { x: 2.2, z: 2.4 }, // nơ hồng trên dãy bàn sau
  ];
  const bows = swirls.map((sp) => add(createPinkCeilingBow(THREE, ctx), sp.x, H - 0.26, sp.z, sp.x < 0 ? Math.PI / 2 : Math.PI));

  // 3. Tường: vữa xám be; W là vách kính có cửa đôi; mảng màu tường sau (S) và tường phải (E)
  const isOpen = (w) => meta.walls?.[w]?.kind === 'open';
  group.add(kit.buildWalls(THREE, ctx, meta, { color: 0xd6d1c7, glassWalls: ['W'] }).group);
  group.add(kit.buildFrames(THREE, ctx, { ...meta, frames: meta.frames.filter((f) => !meta.displayZones?.[f.id]) }));
  const paint = kit.parts(THREE);
  const inS = L / 2 - 0.104;
  if (!isOpen('S') && meta.walls?.S?.kind !== 'glass') {
    paint.box(4.1, H, 0.008, 0xb45309, { pos: [4.85, H / 2, inS] }); // cam đất
    paint.box(4.5, H, 0.008, 0xd98282, { pos: [0.55, H / 2, inS] }); // hồng san hô
    paint.box(5.2, H, 0.008, 0xc4c4c0, { pos: [-4.3, H / 2, inS] }); // xám bê tông
  }
  if (!isOpen('E') && meta.walls?.E?.kind !== 'glass') {
    paint.box(0.008, H, 5.5, 0xb85d2e, { pos: [W / 2 - 0.104, H / 2, 3.15] }); // tường phải cam đất
  }
  if (!paint.empty) group.add(paint.mesh(ctx, { outline: false }));
  if (!isOpen('W')) {
    const exitSign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.34),
      ctx.toon(ctx.palette.white, { map: kit.createDoorSignTexture(THREE, ctx, 'EXIT', 'LỐI THOÁT', '#16a34a') }),
    );
    add(exitSign, -W / 2 + 0.13, 2.95, -2.45, kit.FACING_ROT.W);
  }

  // 4. Góc trước trái (áp tường N): chậu cây, hộc tủ trắng, tủ gỗ + máy in Brother (pano_f_8)
  const NZ = -ORIG_L / 2 + 0.4;
  plant(-4.25, NZ + 0.05, 1.08);
  const front = kit.parts(THREE);
  front.box(0.54, 0.62, 0.56, 0xf8fafc, { pos: [-3.45, 0.31, NZ] });
  front.box(1.18, 0.84, 0.58, 0xe5d3b8, { pos: [-2.52, 0.42, NZ] });
  front.box(0.58, 0.44, 0.46, 0x1e293b, { pos: [-2.62, 1.06, NZ] });
  front.box(0.54, 0.08, 0.42, 0x0f172a, { pos: [-2.62, 1.31, NZ] });
  colliders.push({ x: -2.825, z: NZ, w: 1.8, d: 0.6 });

  // 5. Phòng kính Quản lý (x -1.6…4.8, z -3.55…-5.9): decal hộp quà, 4 ghế màu, bàn + quản lý, flipchart
  add(glass(6.4, H, 0.06), 1.6, H / 2, -3.55);
  add(glass(0.06, H, 2.35), -1.6, H / 2, -4.72);
  colliders.push({ x: 1.6, z: -3.55, w: 6.4, d: 0.12 }, { x: -1.6, z: -4.72, w: 0.12, d: 2.35 });
  front.box(0.06, 1.65, 0.06, 0xd4a373, { pos: [2.75, 1.05, -3.5] }); // tay nắm cửa kính
  const gifts = kit.parts(THREE);
  for (let gx = -1.45; gx <= 4.55; gx += 0.34) {
    gifts.box(0.26, 0.22, 0.08, 0xdc2626, { pos: [gx, 0.12, -3.54] });
    gifts.box(0.27, 0.05, 0.09, 0xfacc15, { pos: [gx, 0.22, -3.54] });
  }
  group.add(gifts.mesh(ctx, { outlineColor: 0xfacc15, outlineOpacity: 0.3 }));
  [0x0284c7, 0x22c55e, 0x22c55e, 0xfacc15].forEach((col, idx) => {
    front.pushTRS([[0.05, 0.72, 1.38, 2.05][idx], 0, -3.88]);
    front.box(0.48, 0.045, 0.46, col, { pos: [0, 0.44, 0] });
    front.box(0.48, 0.42, 0.045, col, { pos: [0, 0.68, -0.2] });
    [[-0.21, -0.19], [0.21, -0.19], [-0.21, 0.19], [0.21, 0.19]].forEach(([lx, lz]) =>
      front.box(0.035, 0.44, 0.035, col, { pos: [lx, 0.22, lz] }),
    );
    front.pop();
  });
  colliders.push({ x: 1.05, z: -3.88, w: 2.6, d: 0.5 });
  plant(-0.95, -4.35, 1.18);
  front.box(1.55, 0.75, 0.72, 0xd4a373, { pos: [0.35, 0.375, -4.95] });
  front.box(0.34, 0.22, 0.02, 0x0f172a, { pos: [0.35, 0.86, -4.75] });
  front.box(0.72, 1.35, 0.05, 0xffffff, { pos: [2.45, 1.05, -4.85], rot: [-0.12, -0.35, 0] }); // flipchart
  [-0.3, 0.3].forEach((lx) =>
    front.box(0.04, 1.0, 0.04, 0x64748b, { pos: [2.45 + lx * Math.cos(0.35), 0.5, -4.85 + lx * Math.sin(0.35) + 0.12] }),
  );
  group.add(front.mesh(ctx));
  const manager = kit.createCartoonPersonNPC(THREE, ctx, {
    shirtColor: 0xf8fafc,
    collarColor: 0xcbd5e1,
    pantsColor: 0x0f172a,
    hairColor: 0x1e293b,
    merge: true,
  });
  manager.scale.set(1, 0.88, 1);
  add(manager, 0.35, 0, -5.35);
  colliders.push({ x: 0.35, z: -5.15, w: 1.6, d: 1.2 });
  colliders.push(kit.rotCollider(2.45, -4.78, 0.8, 0.4, -0.35));

  // 6. Dãy bàn chữ L: vách kính mờ, bằng khen, bình hoa khô, gấu bông, chuyên viên (pano_b_8, pano_r_8)
  const desks = kit.parts(THREE);
  const frost = kit.parts(THREE);
  desks.box(5.6, 0.045, 0.85, 0xd4a373, { pos: [-1.0, 0.74, 2.85] });
  [-3.7, -1.9, -0.1, 1.7].forEach((lx) => desks.box(0.05, 0.72, 0.78, 0xf8fafc, { pos: [lx, 0.36, 2.85] }));
  [-2.8, -1.0, 0.8].forEach((px) => frost.box(1.65, 0.42, 0.025, 0xffffff, { pos: [px, 0.96, 3.05] }));
  desks.box(0.85, 0.045, 4.1, 0xd4a373, { pos: [2.15, 0.74, 0.8] });
  [-1.1, 0.8, 2.6].forEach((lz) => desks.box(0.78, 0.72, 0.05, 0xf8fafc, { pos: [2.15, 0.36, lz] }));
  [-0.2, 1.6].forEach((pz) => frost.box(0.025, 0.42, 1.75, 0xffffff, { pos: [2.35, 0.96, pz] }));
  desks.cyl(0.09, 0.11, 0.28, 12, 0x9ca3af, { pos: [1.52, 0.9, 2.68] }); // bình hoa khô
  desks.box(0.28, 0.38, 0.22, 0xfde68a, { pos: [1.52, 1.18, 2.68] });
  desks.box(0.36, 0.24, 0.02, 0x0f172a, { pos: [1.95, 0.86, 0.35], rot: [0, -Math.PI / 2, 0] }); // laptop góc bàn
  [0.95, -3.35].forEach((bx) => {
    desks.pushTRS([bx, 0.76, 2.65], [0, Math.PI, 0]);
    addTeddy(desks, 1.05, 10);
    desks.pop();
  });
  group.add(desks.mesh(ctx));
  group.add(new THREE.Mesh(frost.geometry(), ctx.toon('#cbd5e1', { transparent: true, opacity: 0.65, depthWrite: false })));
  colliders.push({ x: -1.0, z: 2.85, w: 5.6, d: 0.85 }, { x: 2.15, z: 0.8, w: 0.85, d: 4.1 });

  // Khung bằng khen trên hai dãy bàn – gom theo texture (giấy khen / thư cảm ơn / chứng nhận tối màu)
  const certs = { merit: kit.parts(THREE), gold: kit.parts(THREE), dark: kit.parts(THREE) };
  [0.25, -0.35, -0.95, -1.55, -2.15, -2.75].forEach((cx, i) => {
    const type = i === 5 ? 'dark' : i % 2 === 0 ? 'gold' : 'merit';
    certs[type].box(0.32, 0.24, 0.03, 0xffffff, { pos: [cx, 0.88, 2.68], rot: [0.18, 0, 0] });
  });
  [-0.85, -0.35, 0.15, 0.65, 1.15, 1.65, 2.15].forEach((cz, idx) => {
    const type = idx === 6 ? 'dark' : idx === 3 || idx === 5 ? 'gold' : 'merit';
    certs[type].box(0.03, 0.24, 0.32, 0xffffff, { pos: [2.22, 0.88, cz], rot: [0, 0, -0.15] });
  });
  for (const [type, p] of Object.entries(certs)) {
    group.add(p.mesh(ctx, { map: createCertificateFrameTexture(THREE, ctx, type), outlineOpacity: 0.25 }));
  }

  [
    { x: 0.75, shirt: 0xf8fafc, longHair: false },
    { x: -0.95, shirt: 0x1e293b, longHair: true },
    { x: -2.65, shirt: 0xf8fafc, longHair: false },
  ].forEach((st) => {
    const npc = kit.createCartoonPersonNPC(THREE, ctx, {
      shirtColor: st.shirt,
      collarColor: 0x0d47a1,
      pantsColor: 0x0f172a,
      longHair: st.longHair,
      merge: true,
    });
    npc.scale.set(0.96, 0.86, 0.96);
    add(npc, st.x, 0, 3.45, Math.PI);
    colliders.push({ x: st.x, z: 3.45, w: 0.5, d: 0.45 });
  });
  [0.25, 1.65].forEach((sz) => {
    const npc = kit.createCartoonPersonNPC(THREE, ctx, {
      shirtColor: 0xf8fafc,
      collarColor: 0x0d47a1,
      pantsColor: 0x0f172a,
      longHair: true,
      glasses: true,
      merge: true,
    });
    npc.scale.set(0.96, 0.86, 0.96);
    add(npc, 2.85, 0, sz, -Math.PI / 2);
  });
  colliders.push({ x: 2.85, z: 0.95, w: 0.45, d: 1.9 });

  // Cột tròn bê tông xám lớn phía sau phải (pano_r_8)
  const column = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, H, 36), ctx.toon(0xbec3c9));
  kit.addOutline(THREE, ctx, column, 0x475569, 0.35);
  kit.addColumnCap(THREE, column, 1.15, H / 2 - 0.255, 36);
  add(column, 4.85, H / 2, 2.35);
  colliders.push(...kit.circleColliders(4.85, 2.35, 1.15));

  // 7. Bàn tư vấn: 2 laptop Dell, 2 chuyên viên (quay +X), 2 khách trên ghế xoay lưới xám (pano_l_8)
  const consult = kit.parts(THREE);
  consult.box(1.05, 0.045, 2.2, 0xe5d9c5, { pos: [-2.35, 0.74, 0.35] });
  [[-2.8, -0.68], [-1.9, -0.68], [-2.8, 1.38], [-1.9, 1.38]].forEach(([lx, lz]) =>
    consult.box(0.045, 0.74, 0.045, 0xf8fafc, { pos: [lx, 0.37, lz] }),
  );
  [-0.15, 0.85].forEach((lz) => consult.box(0.24, 0.2, 0.34, 0x111827, { pos: [-2.52, 0.85, lz] }));
  [0.85, -0.15].forEach((vz) => {
    consult.box(0.48, 0.05, 0.48, 0x334155, { pos: [-1.58, 0.44, vz] });
    consult.box(0.05, 0.54, 0.46, 0xcbd5e1, { pos: [-1.35, 0.72, vz] });
    consult.cyl(0.03, 0.03, 0.41, 14, 0x334155, { pos: [-1.58, 0.21, vz] });
    consult.cyl(0.24, 0.24, 0.03, 18, 0x0f172a, { pos: [-1.58, 0.015, vz] });
    consult.box(0.46, 0.05, 0.46, 0x1e293b, { pos: [-3.08, 0.44, vz] });
    consult.box(0.05, 0.5, 0.44, 0x1e293b, { pos: [-3.29, 0.7, vz] });
    consult.cyl(0.03, 0.03, 0.41, 14, 0x334155, { pos: [-3.08, 0.21, vz] });
    consult.cyl(0.22, 0.22, 0.03, 18, 0x0f172a, { pos: [-3.08, 0.015, vz] });
  });
  group.add(consult.mesh(ctx));
  colliders.push({ x: -2.35, z: 0.35, w: 1.05, d: 2.2 });

  const femaleCounselor = kit.createCartoonPersonNPC(THREE, ctx, {
    shirtColor: 0xf8fafc,
    collarColor: 0x0d47a1,
    pantsColor: 0x0f172a,
    longHair: true,
    rightArmRot: [-0.75, 0, 0],
  });
  femaleCounselor.scale.set(0.98, 0.86, 0.98);
  add(femaleCounselor, -3.05, 0, 0.85, Math.PI / 2);
  const maleCounselor = kit.createCartoonPersonNPC(THREE, ctx, {
    shirtColor: 0xf8fafc,
    collarColor: 0xdc2626,
    pantsColor: 0x0f172a,
    leftArmRot: [-0.75, 0, 0],
  });
  maleCounselor.scale.set(1.0, 0.86, 1.0);
  add(maleCounselor, -3.05, 0, -0.15, Math.PI / 2);
  colliders.push({ x: -3.05, z: 0.35, w: 0.5, d: 1.5 });
  [
    { z: 0.85, shirt: 0xf8fafc, longHair: false },
    { z: -0.15, shirt: 0xdbeafe, longHair: true },
  ].forEach((v) => {
    const npc = kit.createCartoonPersonNPC(THREE, ctx, {
      shirtColor: v.shirt,
      collarColor: 0x94a3b8,
      pantsColor: 0x0f172a,
      longHair: v.longHair,
      merge: true,
    });
    npc.scale.set(0.98, 0.86, 0.98);
    add(npc, -1.65, 0, v.z, -Math.PI / 2);
  });
  colliders.push({ x: -1.6, z: 0.35, w: 0.6, d: 1.5 });

  // 8. Dãy trưng bày trái: tháp gấu bông, bảng sơ đồ tư duy, vòng quay may mắn, tranh hoa sen (pano_l_8)
  const tree = kit.parts(THREE);
  tree.pushTRS([-5.15, 0, 2.85]);
  tree.cyl(0.68, 0.68, 0.52, 20, 0xf8fafc, { pos: [0, 0.26, 0] });
  for (let tier = 0; tier < 6; tier++) {
    const radius = 0.54 - tier * 0.088;
    const count = Math.max(1, 12 - tier * 2);
    for (let b = 0; b < count; b++) {
      const ang = (b / count) * Math.PI * 2;
      tree.pushTRS([Math.cos(ang) * radius, 0.52 + tier * 0.24, Math.sin(ang) * radius], [0, -ang + Math.PI / 2, 0]);
      addTeddy(tree, 0.76);
      tree.pop();
    }
  }
  tree.pop();
  group.add(tree.mesh(ctx, { outline: false }));
  colliders.push(...kit.circleColliders(-5.15, 2.85, 0.68));

  const easels = kit.parts(THREE);
  [0.72, 1.98].forEach((lz) => easels.box(0.05, 1.6, 0.05, 0xd4a373, { pos: [-5.1, 0.8, lz] })); // chân giá bảng sơ đồ
  easels.cyl(0.03, 0.04, 1.62, 12, 0xf8fafc, { pos: [-5.08, 0.81, 0.15] }); // trụ vòng quay
  easels.box(0.35, 1.45, 0.85, 0xf8fafc, { pos: [-5.12, 0.72, -1.05] }); // giá tranh hoa sen
  group.add(easels.mesh(ctx, { outlineColor: 0x78350f, outlineOpacity: 0.3 }));

  const hasFrame = (id) => (meta.frames || []).some((f) => f.id === id);
  if (hasFrame('board-journey')) {
    add(kit.box(THREE, ctx, 0.05, 0.92, 1.35, 0x1e293b, { outlineColor: 0xd4a373 }), -5.05, 1.15, 1.35);
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(1.35, 0.92),
      new THREE.MeshBasicMaterial({ map: createAdmissionsArtTexture(THREE, ctx, 1) }),
    );
    plate.name = 'frame:board-journey';
    plate.userData.keepWhenEmpty = true;
    add(plate, -5.02, 1.15, 1.35, Math.PI / 2);
  } else {
    add(kit.box(THREE, ctx, 0.05, 0.92, 1.35, 0xffffff, { map: createAdmissionsArtTexture(THREE, ctx, 1), outlineColor: 0xd4a373 }), -5.05, 1.15, 1.35);
  }
  colliders.push({ x: -5.07, z: 1.35, w: 0.3, d: 1.4 });

  const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.04, 32), ctx.toon('#ffffff', { map: createLuckyWheelTexture(THREE, ctx) }));
  wheel.rotation.z = Math.PI / 2;
  add(wheel, -5.02, 1.62, 0.15);
  colliders.push({ x: -5.05, z: 0.15, w: 0.3, d: 0.95 });

  if (hasFrame('art-lotus')) {
    add(kit.box(THREE, ctx, 0.05, 0.96, 1.48, 0x1e293b), -4.95, 1.08, -1.05, 0.12);
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(1.48, 0.96),
      new THREE.MeshBasicMaterial({ map: createAdmissionsArtTexture(THREE, ctx, 0) }),
    );
    plate.name = 'frame:art-lotus';
    plate.userData.keepWhenEmpty = true;
    add(plate, -4.92, 1.08, -1.05, Math.PI / 2 + 0.12);
  } else {
    add(kit.box(THREE, ctx, 0.05, 0.96, 1.48, 0xffffff, { map: createAdmissionsArtTexture(THREE, ctx, 0) }), -4.95, 1.08, -1.05, 0.12);
  }
  colliders.push(kit.rotCollider(-5.03, -1.05, 0.45, 1.5, 0.12));

  // chậu cây cạnh cửa kính đôi (dời sát vách kính, phía nam lối cửa)
  plant(-6.35, -0.95, 1.15);

  // Chuyển động tự chạy: vòng quay may mắn quay chậm, nơ hồng đung đưa, hai chuyên viên quay đầu
  const update = (dt, t) => {
    wheel.rotation.x = t * 0.35;
    bows.forEach((bow, idx) => {
      bow.rotation.z = Math.sin(t * 2.0 + idx) * 0.05;
    });
    maleCounselor.userData.headGroup.rotation.y = Math.sin(t * 1.7) * 0.14;
    femaleCounselor.userData.headGroup.rotation.y = Math.cos(t * 1.5) * 0.12;
  };

  return { group, colliders, update };
}

// Ghi chú: giữ sàn thảm ô, dầm vòm cam đất 22 đoạn, 5 miệng gió xoáy + 2 nơ hồng, 16 đèn LED, phòng kính
// Quản lý (decal hộp quà, 4 ghế màu, bàn + quản lý, cây, flipchart), tủ gỗ + máy in Brother, dãy bàn chữ L
// (vách kính mờ, 13 khung bằng khen, bình hoa khô, 2 gấu bông, 5 chuyên viên), cột tròn bê tông, bàn tư vấn
// (2 chuyên viên + 2 khách, ghế xoay), tháp 42 gấu bông, bảng sơ đồ tư duy, vòng quay may mắn, tranh hoa sen.
// Đổi: tường dựng bằng kit.buildWalls (W là vách kính có cửa 'main' + biển EXIT thay vách kính đặt ở
// x = -5.55); mảng màu tường S (cam đất / hồng / xám) và E (cam đất) thành tấm sơn mỏng; cụm chậu cây + tủ
// máy in lùi sát tường N; chậu cây cạnh cửa dời sát vách kính phía nam cửa để chừa lối vào ≥ 1.5 m; bảng sơ
// đồ tư duy vẽ nội dung "Hành trình tân sinh viên" (chế độ 1 của tranh) và có thêm 2 chân giá; người không
// cử động gộp thành 1 mesh. Vòng quay chỉ để trang trí, quay chậm liên tục.
// Bỏ: nút quay vòng quay / đổi tranh, biến trạng thái và thông báo trúng quà; tranh chế độ 2 (băng rôn học bổng).
