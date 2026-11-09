// Phòng Thực Hành Apple iMac — UMT Creative Lab (pano_*_4). Tách từ buildImacLabScene() trong
// umt_3d_virtual_campus_tour_a_kh_ng_gian_3d.html, theo khuôn phòng (lib/rooms/contract.js).
import * as kit from './_lib/umt-kit.js';

export const meta = {
  id: 'imac',
  name: 'Phòng Thực Hành Apple iMac',
  floor: 3,
  size: { w: 11.6, d: 14.4, h: 4.0 },
  doors: [
    // cửa kính đôi ở vách kính -Z, kế bên tháp hộp iMac (điểm imac-boxes)
    { id: 'main', wall: 'N', offset: 3.6, width: 2.0, height: 2.6 },
  ],
  frames: [
    { id: 'f1', wall: 'W', offset: 6, y: 1.7, w: 1.2, h: 0.9 },
    { id: 'f2', wall: 'W', offset: -5.5, y: 1.7, w: 1.2, h: 0.9 },
    { id: 'f3', wall: 'E', offset: -2, y: 1.7, w: 1.2, h: 0.9 },
    { id: 'f4', wall: 'E', offset: 2, y: 1.7, w: 1.2, h: 0.9 },
    { id: 'f5', wall: 'E', offset: 5, y: 1.7, w: 1.2, h: 0.9 },
    { id: 'f6', wall: 'S', offset: 4.3, y: 1.7, w: 1.2, h: 0.9 },
    { id: 'f7', wall: 'S', offset: -3.9, y: 1.7, w: 1.2, h: 0.9 },
  ],
  spawn: { x: -1.35, z: 1.4, facing: 'N' },
  points: [
    {
      id: 'imac-left-row',
      title: 'Dãy Máy Tính Apple iMac 24" M-Series (Tường Trái)',
      tag: 'Khu Thực Hành Đồ Họa (pano_l_4, pano_f_4)',
      desc: 'Dãy bàn gỗ dài khung chân sắt sơn tĩnh điện trắng chạy dọc tường trái, trang bị đồng bộ dàn máy tính Apple iMac 24-inch màu Xanh Dương (Blue) với màn hình Retina 4.5K, bàn phím không dây Magic Keyboard, chuột Magic Mouse và ghế xoay/quỳ lưới đen hiện đại.',
      specs: [
        { label: 'Thiết bị', value: 'Apple iMac 24" M-Series Blue' },
        { label: 'Phụ kiện', value: 'Magic Keyboard & Magic Mouse' },
      ],
      x: -4.65, y: 1.35, z: -0.5, standX: -1.6, standZ: -0.5,
    },
    {
      id: 'imac-island',
      title: 'Đảo Bàn Đôi Apple iMac 24" Trung Tâm (Back-to-Back)',
      tag: 'Trung Tâm Phòng Lab (pano_r_4, pano_f_4)',
      desc: 'Cụm bàn đôi trung tâm bố trí các máy Apple iMac 24" quay lưng vào nhau (mặt lưng xanh navy đậm nổi bật với logo Táo bạc và chân đế nhôm xanh vát chéo), tối ưu hóa không gian làm việc nhóm và thực hành thiết kế truyền thông đa phương tiện.',
      specs: [
        { label: 'Bố cục', value: '2 Hàng iMac Quay Lưng Đôi' },
        { label: 'Màn hình', value: 'Retina 4.5K (UMT Wallpaper)' },
      ],
      x: 0.85, y: 1.38, z: -0.5, standX: -1.45, standZ: -0.2,
    },
    {
      id: 'imac-boxes',
      title: 'Tháp Vỏ Hộp Apple iMac & Cửa Kính Ra Vào',
      tag: 'Góc Phải Phòng Lab (pano_f_4, pano_r_4)',
      desc: 'Điểm nhấn thú vị ngay góc phải phòng máy là chồng vỏ hộp Apple iMac chính hãng màu trắng xếp cao kịch trần với nhãn màu xanh dương đặc trưng. Kế bên là cửa kính đôi khung nhôm xám đen dán decal sọc mờ mang chữ UMT.',
      specs: [
        { label: 'Điểm nhấn', value: 'Tháp 11 Hộp Apple iMac' },
        { label: 'Cửa chính', value: 'Cửa kính đôi decal mờ UMT' },
      ],
      x: 5.05, y: 1.75, z: -5.2, standX: 2.6, standZ: -4.2,
    },
    {
      id: 'imac-teacher',
      title: 'Bàn Giảng Viên, Bảng Từ Trắng & Màn Chiếu',
      tag: 'Khu vực Giảng dạy (pano_b_4)',
      desc: 'Phía cuối phòng (+Z) là khu vực giảng dạy với bàn giảng viên màu trắng có bánh xe di động, micro không dây, bút lông bảng và ghế xoay lưới xanh dương. Trên tường là bảng từ trắng khổ lớn và màn chiếu kéo tay viền đen phục vụ hướng dẫn thực hành.',
      specs: [
        { label: 'Trang bị GV', value: 'Bàn di động + Ghế xanh + Micro' },
        { label: 'Trình chiếu', value: 'Bảng từ lớn & Màn chiếu 120"' },
      ],
      x: -1.4, y: 1.55, z: 6.2, standX: -1.35, standZ: 2.8,
    },
    {
      id: 'imac-balcony',
      title: 'Vách Kính Lớn Nhìn Ra Ban Công & Logo UMT',
      tag: 'Mặt Tiền Phòng Máy (pano_f_4)',
      desc: 'Toàn bộ mặt tường phía trước (-Z) là hệ vách kính kịch trần gồm 3 khoang lớn dán dải decal mờ in logo UMT, mở ra tầm nhìn thoáng đãng hướng ra lan can ban công và khuôn viên xanh mát bên ngoài.',
      specs: [
        { label: 'Mặt dựng', value: 'Vách kính 3 khoang Decal UMT' },
        { label: 'Tầm nhìn', value: 'Ban công & Cảnh quan UMT' },
      ],
      x: -0.5, y: 1.75, z: -6.8, standX: -1.35, standZ: -4.2,
    },
    {
      id: 'imac-ceiling',
      title: 'Trần Mở Kỹ Thuật, Đèn LED Thanh & Điều Hòa Cassette',
      tag: 'Hệ thống Trần (pano_u_4, pano_b_4)',
      desc: 'Trần phòng máy kết hợp các dải thạch cao trắng tích hợp đèn LED âm trần và khe kỹ thuật trung tâm sơn hồng đất, lộ khung thép, đường ống chữa cháy đỏ, miệng gió hồi sọc dài và máy lạnh âm trần Cassette.',
      specs: [
        { label: 'Làm mát', value: 'Cassette 4 hướng + Lưới gió dài' },
        { label: 'Chiếu sáng', value: 'LED Linear chống chói màn hình' },
      ],
      x: -1.2, y: 3.65, z: 0.5, standX: -1.35, standZ: 1.2,
    },
  ],
};

// Màn hình nền UMT macOS (drawImacScreenContent, chế độ 0, đang bật)
function createScreenTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(512, 288);
  const g = canvas.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 512, 288);
  grad.addColorStop(0, '#38bdf8');
  grad.addColorStop(1, '#e0f2fe');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 288);
  g.fillStyle = '#0369a1';
  g.font = '900 74px "Plus Jakarta Sans", sans-serif';
  g.fillText('UMT', 40, 130);
  g.fillStyle = '#ef4444';
  g.fillRect(0, 205, 512, 20);
  g.fillStyle = '#0284c7';
  g.fillRect(0, 225, 512, 24);
  return kit.canvasTexture(THREE, canvas);
}

// Một bộ iMac (addImacStation), bàn đứng giữa (x, z), ghế về phía +Z cục bộ trước khi xoay.
function addStation(THREE, body, screens, x, z, rotY) {
  body.pushTRS([x, 0, z], [0, rotY, 0]);
  screens.pushTRS([x, 0, z], [0, rotY, 0]);
  body.box(1.25, 0.05, 0.72, 0xd4a373, { pos: [0, 0.74, 0] });
  [-0.56, 0.56].forEach((lx) => body.box(0.05, 0.71, 0.62, 0xf8fafc, { pos: [lx, 0.36, 0] })); // chân sắt trắng
  body.box(0.55, 0.36, 0.025, 0x38bdf8, { pos: [0, 1.02, -0.12] });
  body.box(0.14, 0.16, 0.14, 0x0284c7, { pos: [0, 0.82, -0.14] });
  body.box(0.32, 0.015, 0.12, 0xffffff, { pos: [0, 0.77, 0.12] });
  body.box(0.46, 0.05, 0.44, 0x111827, { pos: [0, 0.45, 0.5] });
  body.box(0.44, 0.46, 0.05, 0x111827, { pos: [0, 0.7, 0.7] });
  body.box(0.06, 0.42, 0.06, 0x111827, { pos: [0, 0.21, 0.5] }); // trụ ghế
  screens.add(new THREE.PlaneGeometry(0.51, 0.32), 0xffffff, { pos: [0, 1.02, -0.1] });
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
      leds: [-3.4, 0, 3.4].flatMap((x) => [-3.4, 3.0].map((z) => ({ x, z, w: 0.18, d: 3.2 }))),
    }),
  );

  // Tường: N là vách kính ban công, W/E/S tường trắng
  group.add(kit.buildWalls(THREE, ctx, meta, { color: 0xf1f5f9, glassWalls: ['N'] }).group);
  group.add(kit.buildFrames(THREE, ctx, meta));

  // 15 bộ iMac gộp thành 2 mesh (thân + mặt màn hình): 1 dãy tường trái, 1 đảo bàn đôi
  const body = kit.parts(THREE);
  const screens = kit.parts(THREE);
  const ROWS = [-3.8, -2.1, -0.4, 1.3, 3.0];
  const COLUMNS = [
    { x: -4.8, rotY: Math.PI / 2 },
    { x: 0.4, rotY: -Math.PI / 2 },
    { x: 1.2, rotY: Math.PI / 2 },
  ];
  ROWS.forEach((z) => COLUMNS.forEach((c) => addStation(THREE, body, screens, c.x, z, c.rotY)));
  group.add(body.mesh(ctx));
  group.add(new THREE.Mesh(screens.geometry(), new THREE.MeshBasicMaterial({ map: createScreenTexture(THREE, ctx), vertexColors: true })));

  const zc = (ROWS[0] + ROWS[4]) / 2;
  const zd = ROWS[4] - ROWS[0] + 1.25;
  colliders.push(
    { x: -4.6175, z: zc, w: 1.085, d: zd }, // dãy tường trái (gồm ghế)
    { x: 0.8, z: zc, w: 2.25, d: zd }, // đảo bàn đôi (gồm ghế hai bên)
  );

  // Tháp 11 vỏ hộp iMac trắng ở góc trước phải, bàn giảng viên + bảng từ, 2 máy lạnh cassette
  const props = kit.parts(THREE);
  for (let b = 0; b < 11; b++) props.box(0.68, 0.34, 0.24, 0xf8fafc, { pos: [5.1, 0.17 + b * 0.35, -5.4] });
  props.box(1.5, 0.76, 0.75, 0xf8fafc, { pos: [-2.1, 0.38, 5.6] });
  props.box(4.2, 1.6, 0.05, 0xffffff, { pos: [-0.4, 2.0, L / 2 - 0.14] });
  [-2.8, 2.8].forEach((x) => props.box(0.7, 0.06, 0.7, 0xe2e8f0, { pos: [x, H - 0.03, -1.0] }));
  group.add(props.mesh(ctx, { outlineColor: 0x0284c7, outlineOpacity: 0.3 }));
  colliders.push({ x: 5.1, z: -5.4, w: 0.72, d: 0.3 }, { x: -2.1, z: 5.6, w: 1.5, d: 0.75 });

  return { group, colliders };
}

// Ghi chú: giữ 15 bộ iMac, tháp hộp, bàn giảng viên, bảng từ, tường W/E/S và vách kính N. Bố cục bàn giữ nguyên.
// Đổi: thân máy gộp 1 mesh, mặt màn hình gộp 1 mesh dùng chung 1 texture; thêm chân sắt trắng cho bàn và trụ ghế
// (gốc lơ lửng), trần phẳng + dải LED + 2 máy lạnh cassette (gốc không có trần); tháp hộp 11 hộp theo đúng mô tả
// (vòng lặp gốc chỉ tạo 10).
// Bỏ: nút bật/tắt dàn iMac, đổi giao diện (chế độ 1, 2, tắt), biến isImacPowerOn/imacScreenMode.
