// Hội Trường Lớn & Sân Khấu Chính UMT (pano_*_2). Tách từ buildAuditoriumScene() trong
// umt_3d_virtual_campus_tour_a_kh_ng_gian_3d.html, theo khuôn phòng (lib/rooms/contract.js).
import * as kit from './_lib/umt-kit.js';

// Khán đài: 6 hàng bậc mỗi bên lối đi giữa (|z| < 1,4), hàng đầu ở x -1,8, mỗi hàng lùi 1,25 m và cao thêm 0,26 m.
const ROWS = 6;
const rowX = (row) => -1.8 - row * 1.25;
const RISE = 0.26;
const tierTop = (row) => RISE + row * RISE; // mặt bậc của hàng (sàn chỗ ghế)
const SIDE_Z = 4.6; // tâm dãy ghế mỗi bên
// Màn LED giữa sân khấu, mặt phát sáng quay về khán đài (-X)
const LED = { x: 9.8 - 0.13, y: 2.75, w: 8.5, h: 3.7 };

// Ghế ngồi xem: mỗi hàng, mỗi bên hai chỗ – đầu dãy sát lối đi giữa và giữa-ngoài dãy, vào từ lối đi biên. Đứng ở
// lối đi (standX/standZ) nhấn E để ngồi; mắt cao hơn mặt bậc 1,15 m, nhìn thẳng vào tâm màn LED. Ghế ngoài không
// đặt sát mép dãy: từ đó khối U-M-T / bục phát biểu che nhiều góc dưới của màn hơn.
const SEAT_ENDS = [
  { end: 'giua', z: 2.0, standZ: 0.75 },
  { end: 'bien', z: 5.0, standZ: 8.7 },
];
const r1 = (v) => Math.round(v * 10) / 10;
const SEATS = [];
for (let row = 0; row < ROWS; row++) {
  for (const side of [-1, 1]) {
    for (const { end, z, standZ } of SEAT_ENDS) {
      const x = rowX(row);
      const rot = r1((Math.atan2(-(LED.x - x), -side * z) * 180) / Math.PI);
      SEATS.push({ id: `h${row + 1}-${side < 0 ? 'T' : 'P'}-${end}`, x, z: side * z, rot, y: Math.round(tierTop(row) * 100) / 100, standX: x, standZ: side * standZ });
    }
  }
}

export const meta = {
  id: 'auditorium',
  name: 'Hội Trường Lớn UMT',
  floor: 9,
  size: { w: 24.0, d: 22.0, h: 6.0 },
  doors: [
    // Lầu 9: hội trường xoay 90° (sân khấu về phía Nam, đúng chỗ Giảng đường trên bản vẽ lau_9.jpg) nên tường W
    // nhìn ra Sảnh lớn. Cửa ở sau khán đài, giữa hai khung f1 và f2.
    { id: 'main', wall: 'W', offset: 3, width: 2.0, height: 2.6 },
  ],
  frames: [
    { id: 'f1', wall: 'W', offset: 6, y: 2.2, w: 1.4, h: 1.0 },
    { id: 'f2', wall: 'W', offset: 0, y: 2.2, w: 1.4, h: 1.0 },
    { id: 'f3', wall: 'W', offset: -6, y: 2.2, w: 1.4, h: 1.0 },
    { id: 'f4', wall: 'N', offset: -6, y: 2.0, w: 1.4, h: 1.0 },
    { id: 'f5', wall: 'N', offset: 1, y: 2.0, w: 1.4, h: 1.0 },
    { id: 'f6', wall: 'S', offset: 6, y: 2.0, w: 1.4, h: 1.0 },
    { id: 'f7', wall: 'S', offset: -2.5, y: 2.0, w: 1.4, h: 1.0 },
    // Màn hình lớn: chính tấm LED (đặt bằng x, z trên mặt màn). Admin gán ảnh thì màn hiện ảnh, chưa gán thì giữ
    // ảnh LED. Đứng xem từ trước sân khấu (standX/standZ, lệch khỏi chỗ đứng của điểm aud-led) vì sân khấu là vật cản.
    { id: 'screen', wall: 'E', offset: 0, x: LED.x, z: 0, rot: 90, y: LED.y, w: LED.w, h: LED.h, standX: 1.2, standZ: 0 },
  ],
  seats: SEATS,
  spawn: { x: 2.2, z: 0, facing: 'E' },
  points: [
    {
      id: 'aud-led',
      title: 'Màn Hình LED "UMT - You Make Tomorrow"',
      tag: 'Sân khấu Chính',
      desc: 'Màn hình LED cỡ lớn đặt tại trung tâm sân khấu bên phải (+X), hiển thị thông điệp thương hiệu "UMT - YOU MAKE TOMORROW" với chữ 3D nổi, tòa nhà UMT, hai sinh viên năng động và dải lụa đa sắc.',
      specs: [
        { label: 'Công nghệ', value: 'LED P2.5 Siêu nét' },
        { label: 'Âm thanh', value: '3 Loa Monitor + 4 Lưới Sub' },
      ],
      x: 8.9, y: 3.1, z: 0, standX: 2.4, standZ: 0,
    },
    {
      id: 'aud-cubes',
      title: 'Khối Biểu Tượng U-M-T 3D & Rèm Nhung Đỏ',
      tag: 'Góc Trái Sân Khấu',
      desc: 'Cụm mô hình khối lập phương 3D màu xanh dương xếp tầng mang chữ "U - U / M / T - T" kèm biểu tượng dấu cộng đa sắc của Đại học UMT, đặt nổi bật trên mặt sàn gỗ sân khấu có viền vàng an toàn.',
      specs: [
        { label: 'Điểm nhấn', value: 'Khối Decor UMT 3 tầng' },
        { label: 'Cánh gà trước', value: 'Rèm nhung đỏ & Cửa thoát hiểm' },
      ],
      x: 6.2, y: 1.85, z: -4.4, standX: 2.5, standZ: -4.2,
    },
    {
      id: 'aud-podium',
      title: 'Bục Phát Biểu UMT & Lẵng Hoa Tươi',
      tag: 'Góc Phải Sân Khấu',
      desc: 'Bục phát biểu bằng gỗ phủ sơn đỏ nâu sang trọng in logo UMT cùng lẵng hoa tươi nhiều màu sắc trên mặt bục, hướng tầm nhìn bao quát toàn bộ khán đài.',
      specs: [
        { label: 'Thiết kế', value: 'Gỗ đỏ nâu + Hoa tươi' },
        { label: 'Tầm nhìn', value: 'Bao quát 8 hàng ghế khán đài' },
      ],
      x: 6.2, y: 2.15, z: 4.4, standX: 2.5, standZ: 4.2,
    },
    {
      id: 'aud-truss',
      title: 'Khung Truss Đen & 14 Đèn Spotlight Sân Khấu',
      tag: 'Trần Hội Trường',
      desc: 'Hệ khung giàn hợp kim đen treo dọc trần hội trường, trang bị 14 đèn Par LED và Moving Head ánh sáng xanh dương chiếu thẳng vào sân khấu, kết hợp trần ô vuông cách âm và đèn Downlight vàng ấm.',
      specs: [
        { label: 'Chiếu sáng', value: '14 Đèn Spotlight Xanh Dương' },
        { label: 'Trần hội trường', value: 'Ô vuông tiêu âm & Điều hòa' },
      ],
      x: 3.5, y: 5.2, z: 0, standX: 1.5, standZ: 0,
    },
    {
      id: 'aud-vip',
      title: 'Bàn Đại Biểu VIP & Khán Đài Bậc Thang 8 Hàng',
      tag: 'Khu vực Khán giả',
      desc: 'Hai dãy bàn gỗ dài hàng đầu dành cho Ban Giám hiệu và đại biểu VIP. Phía sau là 8 hàng ghế nệm xanh dương (xen kẽ các ghế màu kem) tay vịn gỗ xếp theo bậc thang hai bên lối đi trung tâm.',
      specs: [
        { label: 'Hàng đầu', value: '2 Dãy bàn gỗ Đại biểu VIP' },
        { label: 'Khán đài', value: '8 Hàng ghế xanh & kem tay gỗ' },
      ],
      x: -1.2, y: 1.35, z: -4.2, standX: 1.8, standZ: -2.5,
    },
    {
      id: 'aud-booth',
      title: 'Cầu Thang Sọc Trung Tâm & Phòng Điều Khiển',
      tag: 'Đỉnh Khán Đài',
      desc: 'Lối đi bậc thang trung tâm trải thảm phối sọc xanh - xám dẫn lên đỉnh khán đài. Phía trên cùng là Phòng điều khiển âm thanh - ánh sáng với ô cửa kính quan sát ngang và rèm nhung đỏ.',
      specs: [
        { label: 'Khu kỹ thuật', value: 'Phòng Âm thanh & Ánh sáng' },
        { label: 'Lối đi giữa', value: 'Cầu thang thảm sọc xanh xám' },
      ],
      x: -9.8, y: 3.6, z: 0, standX: -6.2, standZ: 0,
    },
  ],
};

// Thảm sọc hai tông (createAuditoriumCarpetTexture)
function createCarpetTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(512, 512);
  const g = canvas.getContext('2d');
  g.fillStyle = '#64748b';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1600; i++) {
    g.fillStyle = i % 2 === 0 ? '#94a3b8' : '#475569';
    g.fillRect((i * 37) % 512, (i * 73) % 512, 1.5 + (i % 3), 22 + (i % 35));
  }
  g.strokeStyle = 'rgba(15, 23, 42, 0.14)';
  g.lineWidth = 2;
  g.strokeRect(0, 0, 256, 256);
  g.strokeRect(256, 0, 256, 256);
  g.strokeRect(0, 256, 256, 256);
  g.strokeRect(256, 256, 256, 256);
  return kit.canvasTexture(THREE, canvas, [6, 10]);
}

// Màn hình LED "UMT – YOU MAKE TOMORROW" (drawAuditoriumLEDBanner, chế độ 0)
function createLedTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(1024, 512);
  const g = canvas.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 1024, 512);
  grad.addColorStop(0, '#bae6fd');
  grad.addColorStop(0.5, '#e0f2fe');
  grad.addColorStop(1, '#7dd3fc');
  g.fillStyle = grad;
  g.fillRect(0, 0, 1024, 512);
  ['#0284c7', '#ef4444', '#f59e0b', '#1d4ed8'].forEach((col, i) => {
    g.fillStyle = col;
    g.fillRect(0, 360 + i * 28, 1024, 22);
  });
  g.textAlign = 'left';
  g.fillStyle = '#0369a1';
  g.font = '900 135px "Plus Jakarta Sans", sans-serif';
  g.fillText('UMT', 70, 210);
  g.textAlign = 'right';
  g.fillStyle = '#0f172a';
  g.font = '800 54px "Plus Jakarta Sans", sans-serif';
  g.fillText('YOU MAKE', 950, 155);
  g.fillText('TOMORROW', 950, 225);
  return kit.canvasTexture(THREE, canvas);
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

  // thảm: màu sọc từ canvas, sợi thảm (normal + độ nhám) lặp mỗi 1,2 m
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), ctx.mat('floorCarpet', { map: createCarpetTexture(THREE, ctx), repeat: [W / 1.2, L / 1.2] }));
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);
  const downlights = [];
  [-8, -3, 3, 8].forEach((x) => [-7, -2, 2, 7].forEach((z) => downlights.push({ x, z, w: 0.42, d: 0.42 })));
  group.add(kit.createCeiling(THREE, ctx, W, L, H, { color: 0x334155, leds: downlights, ledColor: 0xfde68a }));
  group.add(kit.buildWalls(THREE, ctx, meta, { color: 0xcbd5e1 }).group);
  // khung 'screen' là tấm LED dựng ở bước 2, không thêm tấm trắng trên tường E
  group.add(kit.buildFrames(THREE, ctx, { ...meta, frames: meta.frames.filter((f) => f.id !== 'screen') }));

  // 1. Sân khấu gỗ cao 0.82 m (đứng dưới sàn nên là vật cản), rèm nhung đỏ, khối U-M-T, bục phát biểu, giàn truss
  const stage = kit.parts(THREE);
  const curtains = kit.parts(THREE);
  stage.box(7.2, 0.82, 18.0, 0xd4a373, { pos: [8.2, 0.41, 0] });
  [-8.2, 8.2].forEach((z) => curtains.box(4.8, H - 0.4, 0.35, 0xb91c1c, { pos: [7.5, H / 2, z] }));
  stage.box(1.1, 1.35, 1.1, 0x1d4ed8, { pos: [6.2, 1.5, -4.4] });
  stage.box(0.75, 1.25, 0.75, 0x991b1b, { pos: [6.2, 1.45, 4.4] });
  stage.box(0.35, 0.35, 16.5, 0x0f172a, { pos: [3.5, H - 0.45, 0] });
  const stageMesh = stage.mesh(ctx, { material: ctx.mat('wood', { color: '#ffffff', vertexColors: true }) });
  stageMesh.name = 'stage';
  group.add(stageMesh);
  // rèm nhung: vải, không viền hoạt hình
  group.add(curtains.mesh(ctx, { outline: false, material: ctx.mat('fabric', { color: '#ffffff', vertexColors: true }) }));
  colliders.push({ x: 8.2, z: 0, w: 7.2, d: 18.0 });

  // 2. Màn hình LED lớn giữa sân khấu: khung + mặt phát sáng quay về phía khán đài (-X)
  add(kit.box(THREE, ctx, 0.25, 3.8, 8.6, 0x0f172a), 9.8, LED.y, 0);
  const led = new THREE.Mesh(new THREE.PlaneGeometry(LED.w, LED.h), new THREE.MeshBasicMaterial({ map: createLedTexture(THREE, ctx) }));
  led.name = 'frame:screen';
  led.userData.keepWhenEmpty = true; // chưa gán ảnh thì tour giữ ảnh LED, không thay bằng tấm trống
  add(led, LED.x, LED.y, 0, -Math.PI / 2);

  // 3. 6 chùm đèn spotlight xanh trên giàn truss (dao động trong update)
  const coneGeo = new THREE.ConeGeometry(1.1, 3.8, 12, 1, true);
  const cones = [];
  for (let z = -6.5; z <= 6.5; z += 2.6) {
    const cone = new THREE.Mesh(
      coneGeo,
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.11, side: THREE.DoubleSide, depthWrite: false }),
    );
    add(cone, 4.5, H - 2.1, z);
    cone.rotation.z = Math.PI / 5;
    cones.push(cone);
  }

  // 4. Khán đài bậc thang hai bên lối đi giữa: bàn VIP + 6 hàng (bậc + dãy ghế), gộp 1 mesh
  const seating = kit.parts(THREE);
  [-SIDE_Z, SIDE_Z].forEach((zSide) => {
    seating.box(0.75, 0.76, 6.4, 0xb45309, { pos: [-0.5, 0.38, zSide] });
    colliders.push({ x: -0.5, z: zSide, w: 0.75, d: 6.4 });
    for (let row = 0; row < ROWS; row++) {
      const rx = rowX(row);
      const ry = row * RISE;
      seating.box(1.15, tierTop(row), 6.4, 0x334155, { pos: [rx, tierTop(row) / 2, zSide] });
      seating.box(0.55, 0.65, 6.0, row % 3 === 1 ? 0xd6d3d1 : 0x1d4ed8, { pos: [rx, ry + 0.55, zSide] });
    }
    colliders.push({ x: -4.925, z: zSide, w: 7.4, d: 6.4 }); // cả khối khán đài một bên
  });
  // ghế nệm + bậc trải thảm: vải (màu theo đỉnh giữ xanh / kem / gỗ của từng khối)
  group.add(seating.mesh(ctx, { outline: false, material: ctx.mat('fabric', { color: '#ffffff', vertexColors: true }) }));

  // Chuyển động tự chạy: chùm đèn sân khấu lắc nhẹ, nhấp nháy độ sáng (chế độ show mặc định bật)
  const update = (dt, t) => {
    cones.forEach((cone, idx) => {
      cone.rotation.x = Math.sin(t * 2.0 + idx) * 0.25;
      cone.material.opacity = 0.08 + Math.sin(t * 3.5 + idx) * 0.03;
    });
  };

  return { group, colliders, update };
}

// Lầu 9: cửa main chuyển từ tường S sang tường W (nhìn ra Sảnh lớn khi phòng xoay 90°); thêm ghế ngồi xem
// (meta.seats) và khung 'screen' trên mặt màn LED. Hình phòng giữ nguyên.
// Ghi chú: giữ sàn thảm sọc, sân khấu gỗ, màn LED chế độ 0, rèm đỏ hai cánh gà, khối U-M-T, bục phát biểu, giàn
// truss + 6 chùm đèn, 2 khán đài bậc thang 6 hàng + bàn VIP. Tường dựng bằng kit.buildWalls (gốc không có), thêm
// trần phẳng + đèn downlight (gốc không có trần). Khán đài và sân khấu là hộp vật cản: người chơi đi ở sàn,
// aud-booth bỏ độ cao đứng y = 1.3 (khuôn chỉ có standX/standZ).
// Bỏ: nút đổi LED (chế độ 1, 2), bật/tắt show mode và biến trạng thái.
