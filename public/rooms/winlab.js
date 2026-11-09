// Phòng Lab Windows — UMT ASUS PC & Engineering Lab (pano_*_5). Tách từ buildWinLabScene() trong
// umt_3d_virtual_campus_tour_a_kh_ng_gian_3d.html, theo khuôn phòng (lib/rooms/contract.js).
import * as kit from './_lib/umt-kit.js';

export const meta = {
  id: 'winlab',
  name: 'Phòng Lab Windows',
  floor: 3,
  size: { w: 12.2, d: 14.8, h: 4.0 },
  doors: [
    // cửa kính ban công ở giữa vách kính -Z (điểm win-balcony-door)
    { id: 'main', wall: 'N', offset: -0.5, width: 2.0, height: 2.6 },
  ],
  frames: [
    { id: 'f1', wall: 'W', offset: -4.5, y: 1.7, w: 1.2, h: 0.9 },
    { id: 'f2', wall: 'W', offset: 6, y: 1.7, w: 1.2, h: 0.9 },
    { id: 'f3', wall: 'E', offset: 4.5, y: 1.7, w: 1.2, h: 0.9 },
    { id: 'f4', wall: 'E', offset: -6, y: 1.7, w: 1.2, h: 0.9 },
    { id: 'f5', wall: 'S', offset: 4.5, y: 1.7, w: 1.2, h: 0.9 },
    { id: 'f6', wall: 'S', offset: -5.3, y: 1.7, w: 0.9, h: 0.9 },
  ],
  spawn: { x: -0.65, z: 1.5, facing: 'N' },
  points: [
    {
      id: 'win-island',
      title: 'Đảo Bàn Đôi Máy Tính ASUS & Thùng PC Gầm Bàn',
      tag: 'Khu vực Thực hành Chính (pano_f_5, pano_l_5, pano_d_5)',
      desc: 'Hệ thống bàn đôi mặt gỗ sáng màu khung chân sắt trắng tích hợp lỗ luồn dây tròn màu trắng. Trang bị đồng bộ màn hình ASUS 24-inch viền mỏng đen có logo ASUS bạc phía sau, bàn phím cơ/giả cơ full-size đen, chuột quang có dây và thùng máy PC (Case) đặt gọn dưới khung chân bàn.',
      specs: [
        { label: 'Màn hình', value: 'ASUS 24" FHD (Logo ASUS sau)' },
        { label: 'Cấu hình', value: 'PC Tower Gầm Bàn + Phím Chuột' },
      ],
      x: -2.35, y: 1.35, z: -0.8, standX: -0.65, standZ: -0.8,
    },
    {
      id: 'win-right-wall',
      title: 'Dãy 8 Máy Tính ASUS Chạy Dọc Tường Phải',
      tag: 'Khu Thực hành Mở rộng (pano_r_5)',
      desc: 'Dãy bàn dài kê sát bức tường bên phải với 8 bộ máy tính ASUS xếp liền kề ngay ngắn. Phía trên trần là máy chiếu trắng treo cố định với ống ruột gà bọc dây tín hiệu và hệ thống ống gió bạc lộ thiên.',
      specs: [
        { label: 'Số lượng', value: '8 Bộ PC ASUS Liên tiếp' },
        { label: 'Trình chiếu', value: 'Máy chiếu Trần + Hộp điện âm' },
      ],
      // gốc standX = 3.2: chỗ đó sát cụm bàn sau khi dãn lối, dời vào giữa lối đi phải
      x: 5.2, y: 1.35, z: -0.6, standX: 3.9, standZ: -0.6,
    },
    {
      id: 'win-teacher',
      title: 'Bàn Giảng Viên, Bảng Từ Trắng & Màn Chiếu Kéo Tay',
      tag: 'Khu vực Giảng dạy (pano_b_5)',
      desc: 'Cuối phòng Lab (+Z) bố trí bàn giảng viên trắng có bánh xe di động, micro không dây, túi bút lông và ghế xoay lưới xanh dương. Trên tường là bảng từ trắng tràn viền ở giữa và màn chiếu viền đen bên trái.',
      specs: [
        { label: 'Bàn Giảng viên', value: 'Bàn trắng + Micro + Ghế xanh' },
        { label: 'Bảng & Màn', value: 'Bảng từ lớn & Màn chiếu 120"' },
      ],
      x: -0.2, y: 1.55, z: 6.4, standX: -0.65, standZ: 3.2,
    },
    {
      id: 'win-balcony-door',
      title: 'Cửa Kính Khung Nhôm Xanh Đen & Vách Kính Ban Công "+ UMT"',
      tag: 'Mặt Tiền Phòng Lab (pano_f_5, thumb_4)',
      desc: 'Mặt tiền phòng Lab (-Z) là hệ vách kính lớn kịch trần dán dải decal mờ mang chữ "+ UMT", tích hợp cửa kính 1 cánh khung nhôm xanh đen có tay nắm ở chính giữa mở trực tiếp ra hành lang ban công thoáng đãng.',
      specs: [
        { label: 'Cửa ban công', value: 'Cửa kính khung nhôm xanh đen' },
        { label: 'Ánh sáng', value: 'Vách kính Decal mờ + UMT' },
      ],
      x: -0.5, y: 1.75, z: -7.0, standX: -0.65, standZ: -4.4,
    },
    {
      id: 'win-ceiling',
      title: 'Khe Kỹ Thuật Trần, Đường Ống Bảo Ôn & Điều Hòa Cassette',
      tag: 'Hệ thống Kỹ thuật Trần (pano_u_5, pano_b_5, pano_f_5)',
      desc: 'Trần phòng Lab kết hợp các tấm thạch cao trắng gắn đèn LED thanh dài và các khe kỹ thuật lộ đường ống đồng bọc bảo ôn trắng uốn góc vuông, ống gió tôn kẽm, ống cứu hỏa đỏ và 2 máy lạnh Cassette 4 hướng.',
      specs: [
        { label: 'Làm mát', value: '2 Máy lạnh Cassette Âm trần' },
        { label: 'Kỹ thuật trần', value: 'Ống bảo ôn trắng & PCCC đỏ' },
      ],
      x: -0.65, y: 3.65, z: -1.2, standX: -0.65, standZ: 1.2,
    },
  ],
};

// Màn hình nền UMT Windows (drawWinLabScreenContent, chế độ 0, đang bật)
function createScreenTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(512, 288);
  const g = canvas.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 512, 288);
  grad.addColorStop(0, '#38bdf8');
  grad.addColorStop(1, '#bae6fd');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 288);
  g.fillStyle = '#0284c7';
  g.font = '900 72px "Plus Jakarta Sans", sans-serif';
  g.fillText('UMT', 36, 130);
  g.fillStyle = '#ef4444';
  g.fillRect(0, 210, 512, 20);
  g.fillStyle = '#1d4ed8';
  g.fillRect(0, 230, 512, 26);
  return kit.canvasTexture(THREE, canvas);
}

const CHAIR_Z_LOCAL = 0.46; // gốc 0.52: kéo ghế sát bàn 0.06 m để dãn lối đi

// Một bộ máy ASUS (addAsusStation), bàn đứng giữa (x, z), ghế về phía +Z cục bộ trước khi xoay.
function addStation(THREE, body, screens, x, z, rotY) {
  body.pushTRS([x, 0, z], [0, rotY, 0]);
  screens.pushTRS([x, 0, z], [0, rotY, 0]);
  body.box(1.25, 0.05, 0.72, 0xd4a373, { pos: [0, 0.74, 0] });
  [-0.56, 0.56].forEach((lx) => body.box(0.05, 0.71, 0.62, 0xf8fafc, { pos: [lx, 0.36, 0] })); // chân sắt trắng
  body.box(0.2, 0.42, 0.42, 0x0f172a, { pos: [0.42, 0.22, 0] }); // thùng PC gầm bàn
  body.box(0.56, 0.34, 0.03, 0x111827, { pos: [0, 0.98, -0.14] });
  body.box(0.14, 0.16, 0.06, 0x111827, { pos: [0, 0.83, -0.16] });
  body.box(0.14, 0.05, 0.005, 0xcbd5e1, { pos: [0, 0.98, -0.158] }); // logo ASUS bạc sau lưng
  body.box(0.38, 0.02, 0.14, 0x0f172a, { pos: [0, 0.77, 0.12] });
  body.box(0.46, 0.85, 0.46, 0x1e293b, { pos: [0, 0.42, CHAIR_Z_LOCAL] });
  screens.add(new THREE.PlaneGeometry(0.52, 0.3), 0xffffff, { pos: [0, 0.98, -0.12] });
  screens.pop();
  body.pop();
}

export function build(THREE, ctx) {
  const group = new THREE.Group();
  const colliders = [];
  const { w: W, d: L, h: H } = meta.size;

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), ctx.toon(0x94a3b8));
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);
  group.add(
    kit.createCeiling(THREE, ctx, W, L, H, {
      leds: [-3.6, 0, 3.6].flatMap((x) => [-3.4, 3.0].map((z) => ({ x, z, w: 0.18, d: 3.2 }))),
    }),
  );

  // Tường: N là vách kính ban công, W/E/S tường trắng
  group.add(kit.buildWalls(THREE, ctx, meta, { color: 0xf1f5f9, glassWalls: ['N'] }).group);
  group.add(kit.buildFrames(THREE, ctx, meta));

  // 30 bộ máy ASUS gộp thành 2 mesh (thân + mặt màn hình); 6 cột bàn, mỗi cột 5 máy.
  // Vị trí đã dãn so với gốc (x = ±5.2, -2.7/-1.9, 1.4/2.2) để 3 lối đi rộng ≥ 1.65 m.
  const body = kit.parts(THREE);
  const screens = kit.parts(THREE);
  const ROWS = [-4.2, -2.6, -1.0, 0.6, 2.2];
  const COLUMNS = [
    { x: -5.62, rotY: Math.PI / 2 },
    { x: -2.56, rotY: -Math.PI / 2 },
    { x: -1.84, rotY: Math.PI / 2 },
    { x: 1.69, rotY: -Math.PI / 2 },
    { x: 2.41, rotY: Math.PI / 2 },
    { x: 5.62, rotY: -Math.PI / 2 },
  ];
  ROWS.forEach((z) => COLUMNS.forEach((c) => addStation(THREE, body, screens, c.x, z, c.rotY)));
  group.add(body.mesh(ctx));
  group.add(new THREE.Mesh(screens.geometry(), new THREE.MeshBasicMaterial({ map: createScreenTexture(THREE, ctx), vertexColors: true })));

  // Vật cản: mỗi dải máy (gồm cả ghế) một hộp chạy dọc Z
  const zc = (ROWS[0] + ROWS[4]) / 2;
  const zd = ROWS[4] - ROWS[0] + 1.25;
  colliders.push(
    { x: -5.455, z: zc, w: 1.05, d: zd },
    { x: -2.2, z: zc, w: 2.1, d: zd },
    { x: 2.05, z: zc, w: 2.1, d: zd },
    { x: 5.455, z: zc, w: 1.05, d: zd },
  );

  // Bàn giảng viên, bảng từ, màn chiếu, 2 máy lạnh cassette
  const front = kit.parts(THREE);
  front.box(1.5, 0.76, 0.75, 0xf8fafc, { pos: [-2.5, 0.38, 5.8] });
  front.box(4.2, 1.6, 0.05, 0xffffff, { pos: [-0.5, 2.0, L / 2 - 0.14] });
  front.box(2.6, 1.75, 0.05, 0xf8fafc, { pos: [3.2, 2.15, L / 2 - 0.14] });
  [-2.8, 2.8].forEach((x) => front.box(0.7, 0.06, 0.7, 0xe2e8f0, { pos: [x, H - 0.03, -1.0] }));
  group.add(front.mesh(ctx));
  colliders.push({ x: -2.5, z: 5.8, w: 1.5, d: 0.75 });

  return { group, colliders };
}

// Ghi chú: giữ 30 bộ máy (bàn gỗ, thùng PC, màn hình, bàn phím, ghế), bàn giảng viên, bảng từ, màn chiếu,
// tường W/E/S trắng và vách kính N.
// Đổi: 3 lối đi dãn thành ≥ 1.65 m: dải bàn tường trái/phải sát tường hơn (x = ±5.62, gốc ±5.2), hai đảo bàn đôi
// đặt ở tâm -2.2 và +2.05 (gốc -2.3, +1.8), ghế kéo sát bàn 0.06 m; thân máy gộp 1 mesh, mặt màn hình gộp 1 mesh
// dùng chung 1 texture; thêm 2 chân sắt trắng cho mỗi bàn (gốc mặt bàn lơ lửng), trần phẳng + dải LED + 2 máy lạnh
// cassette (gốc không có trần).
// Bỏ: nút bật/tắt dàn máy, đổi giao diện (chế độ 1, 2, tắt), biến isWinLabPowerOn/winScreenMode.
