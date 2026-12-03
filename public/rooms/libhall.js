// Sảnh Thư Viện UMT — Central Library Hall (pano_*_11). Tách từ buildLibraryHallScene() trong
// umt_3d_virtual_campus_tour_a_kh_ng_gian_3d.html, theo khuôn phòng (lib/rooms/contract.js).
import * as kit from './_lib/umt-kit.js';

export const meta = {
  id: 'libhall',
  name: 'Sảnh Thư Viện UMT',
  floor: 3,
  size: { w: 17.6, d: 16.4, h: 5.0 },
  doors: [
    // bản gốc không vẽ tường/cửa nên đặt ở tường S, chính giữa
    { id: 'main', wall: 'S', offset: 0, width: 2.0, height: 2.6 },
  ],
  frames: [
    { id: 'f1', wall: 'S', offset: 5, y: 1.75, w: 1.2, h: 0.9 },
    { id: 'f2', wall: 'S', offset: -5, y: 1.75, w: 1.2, h: 0.9 },
    { id: 'f3', wall: 'W', offset: 5.5, y: 1.75, w: 1.2, h: 0.9 },
    { id: 'f4', wall: 'W', offset: -4.5, y: 1.75, w: 1.2, h: 0.9 },
    { id: 'f5', wall: 'E', offset: -2.5, y: 1.9, w: 1.2, h: 0.9 },
    { id: 'f6', wall: 'E', offset: 3, y: 1.9, w: 1.2, h: 0.9 },
    { id: 'f7', wall: 'N', offset: -5, y: 1.9, w: 1.2, h: 0.9 },
    { id: 'f8', wall: 'N', offset: 2.5, y: 1.9, w: 1.2, h: 0.9 },
    { id: 'screen-librarian', kind: 'standee', x: 0.43, y: 1.02, z: -2.68, rot: 0, w: 0.52, h: 0.34, standX: 0.15, standZ: -0.65 },
    { id: 'railing-library', kind: 'standee', x: 3.2, y: 0.54, z: -5.205, rot: 0, w: 8.6, h: 1.08, standX: 0.15, standZ: -0.65 },
    { id: 'easel-magazine', kind: 'standee', x: 1.02, y: 0.42, z: 2.65, rot: -158.4, w: 0.36, h: 0.48, standX: 0.25, standZ: 1.15 },
  ],
  spawn: { x: 0.2, z: -0.4, facing: 'N' },
  points: [
    {
      id: 'lh-bonsai-desk',
      title: 'Quầy Thủ Thư, Cây Bonsai Đá Đỏ Phong Thủy & Lan Can "UMT LIBRARY"',
      tag: 'Khu vực Trung tâm Sảnh Thư viện',
      desc: 'Quầy thủ thư gỗ sồi mặt đá trắng đặt trên đảo thảm tròn xanh dương. Trên mặt quầy nổi bật với chậu Cây Bonsai Đá Đỏ trong chậu gốm đỏ khắc chữ vàng "Giảng viên... UMT Kính tặng", đèn bàn LED trắng uốn cong, lịch để bàn xanh, cùng thủ thư áo đen và bạn sinh viên áo đỏ đô. Phía sau là dải lan can kính xanh dương đậm mang chữ "+ UMT LIBRARY".',
      specs: [
        { label: 'Điểm nhấn quầy', value: 'Bonsai Đá Đỏ & Đèn LED cong' },
        { label: 'Vách kính thông tầng', value: 'Lan can xanh + UMT LIBRARY' },
      ],
      x: 0.15, y: 1.35, z: -2.85, standX: 0.15, standZ: -0.65,
    },
    {
      id: 'lh-sailboat-shelves',
      title: 'Hai Dãy Kệ Sách Gỗ Thấp Uốn Cong & Mô Hình Thuyền Buồm UMT',
      tag: 'Khu Sách Mở Phía Trái',
      // mã màu trong câu gốc đổi theo màu navy của dự án (test cấm chuỗi màu cũ trong mã nguồn phòng)
      desc: 'Hai dãy kệ sách gỗ 3 tầng uốn cong bo tròn hai đầu đặt trên nền thảm xám phối các đảo tròn xanh dương. Trên đỉnh kệ đầu tiên trưng bày Mô hình Thuyền buồm UMT với cánh buồm xanh navy (#1E376C) và trắng, kế bên là bạn nam mặc áo trắng đeo kính và bạn nam mặc áo polo UMT đang đứng đọc sách.',
      specs: [
        { label: 'Biểu tượng', value: 'Mô hình Thuyền buồm UMT' },
        { label: 'Thiết kế kệ', value: '2 Đảo kệ gỗ 3 tầng bo tròn' },
      ],
      x: -2.65, y: 1.35, z: -0.25, standX: -0.65, standZ: -0.25,
    },
    {
      id: 'lh-newspaper-column',
      title: 'Cột Trụ Bê Tông Tròn, Kệ Báo 5 Tầng & Giá Vẽ Tạp Chí "NGƯỜI ĐÔ THỊ"',
      tag: 'Khu Báo Chí & Tự Học Phía Sau',
      desc: 'Cột trụ bê tông tròn lớn đặt giữa đảo thảm tròn xanh dương. Ngay sát cột là kệ sắt trắng 5 tầng xếp đầy báo in hằng ngày và giá vẽ gỗ nhỏ trưng bày ấn phẩm "NGƯỜI ĐÔ THỊ". Ở bàn học bên trái là bạn nam mặc áo polo UMT đeo đồng hồ đang chống cằm chăm chú đọc sách.',
      specs: [
        { label: 'Ấn phẩm', value: 'Kệ báo 5 tầng & Tạp chí Đô Thị' },
        { label: 'Không gian', value: 'Bàn tự học & Quạt cây mát mẻ' },
      ],
      x: -0.55, y: 1.45, z: 3.15, standX: 0.25, standZ: 1.15,
    },
    {
      id: 'lh-group-study',
      title: 'Bàn Thảo Luận Nhóm 4 Ghế Gỗ, Bàn Dài Tự Học & Trần Phẳng Đèn LED',
      tag: 'Khu Học Nhóm Phía Phải',
      desc: 'Cụm bàn vuông mặt gỗ kết hợp 4 ghế gỗ tối màu có tay vịn nơi hai bạn nữ sinh viên mặc đồng phục UMT đang ngồi trao đổi bài học. Dọc vách gỗ bên phải là bàn dài tự học có ổ cắm điện và ghế xoay lưới đen, phía trên là hệ trần phẳng sáng đồng bộ tích hợp lưới đèn LED âm trần hiện đại.',
      specs: [
        { label: 'Trần kiến trúc', value: 'Trần phẳng sáng & Đèn LED âm trần' },
        { label: 'Kết nối', value: 'Đi sang Kho sách & OPAC Search' },
      ],
      x: 3.25, y: 1.25, z: -1.25, standX: 1.25, standZ: -0.65,
    },
  ],
  // Chữ vẽ trong phòng, admin sửa ở "Sửa phòng" > Nội dung (ctx.text)
  texts: {
    'railing.title': { label: 'Lan can kính – chữ lớn', default: 'LIBRARY', maxLength: 30 },
    'screen.title': { label: 'Màn hình thủ thư – tiêu đề', default: 'HỆ THỐNG QUẢN LÝ MƯỢN / TRẢ RFID', maxLength: 60 },
    'screen.note': { label: 'Màn hình thủ thư – hướng dẫn', default: 'Quét thẻ Sinh viên UMT để mượn sách tự động', maxLength: 80 },
    'magazine.line1': { label: 'Bìa tạp chí trên giá vẽ – dòng 1', default: 'NGƯỜI', maxLength: 20 },
    'magazine.line2': { label: 'Bìa tạp chí trên giá vẽ – dòng 2', default: 'ĐÔ THỊ', maxLength: 20 },
  },
  displayZones: {
    'screen-librarian': {
      label: 'Màn hình quầy thủ thư RFID',
      textKeys: [],
      pointId: 'lh-bonsai-desk',
    },
    'railing-library': {
      label: 'Dải biển kính UMT Library',
      textKeys: [],
      pointId: 'lh-bonsai-desk',
    },
    'easel-magazine': {
      label: 'Giá vẽ ấn phẩm tạp chí',
      textKeys: [],
      pointId: 'lh-newspaper-column',
    },
  },
};

// ------------------------------------------------------------------ texture riêng của phòng

// Thảm xám lốm đốm (createLibHallCarpetTexture)
function createCarpetTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(512, 512);
  const g = canvas.getContext('2d');
  g.fillStyle = '#78808a';
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2400; i++) {
    g.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.09)';
    g.fillRect((i * 47) % 512, (i * 83) % 512, 3, 3);
  }
  return kit.canvasTexture(THREE, canvas, [6, 6]);
}

// Lan can kính xanh mang logo "+ UMT LIBRARY" (createUMTLibraryGlassRailingTexture)
function createRailingTexture(THREE, ctx) {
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

// Màn hình thủ thư (drawLibHallLibrarianScreen, chế độ 0)
function createLibrarianScreenTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(512, 320);
  const g = canvas.getContext('2d');
  g.fillStyle = ctx.palette.navy;
  g.fillRect(0, 0, 512, 320);
  kit.drawOfficialUMTLogo(g, ctx.palette, 135, 58, 160, true);
  g.fillStyle = ctx.palette.cyan;
  g.font = '800 20px "Plus Jakarta Sans", sans-serif';
  g.textAlign = 'center';
  ctx.fitText(g, ctx.text('screen.title'), 256, 155, { maxWidth: 490 });
  kit.drawRoundedRect(g, 56, 195, 400, 74, 14, 'rgba(83, 200, 233, 0.18)', ctx.palette.cyan, 2);
  g.fillStyle = '#ffffff';
  g.font = '700 16px "Plus Jakarta Sans", sans-serif';
  ctx.fitText(g, ctx.text('screen.note'), 256, 238, { maxWidth: 384, maxLines: 2 });
  return kit.canvasTexture(THREE, canvas);
}

// Bìa tạp chí "NGƯỜI ĐÔ THỊ" trên giá vẽ (drawLibraryHallTextures, chế độ 0)
function createMagazineTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(256, 360);
  const g = canvas.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 256, 360);
  g.fillStyle = '#dc2626';
  g.font = '900 32px "Plus Jakarta Sans", sans-serif';
  g.textAlign = 'center';
  ctx.fitText(g, ctx.text('magazine.line1'), 128, 52, { maxWidth: 236 });
  ctx.fitText(g, ctx.text('magazine.line2'), 128, 88, { maxWidth: 236 });
  kit.drawRoundedRect(g, 24, 110, 208, 215, 10, '#e0f2fe', '#0284c7', 3);
  g.fillStyle = '#1e293b';
  g.beginPath();
  g.arc(145, 165, 22, 0, Math.PI * 2);
  g.fill();
  g.fillRect(120, 190, 50, 110);
  g.fillStyle = '#f59e0b';
  g.beginPath();
  g.arc(72, 275, 28, 0, Math.PI * 2);
  g.fill();
  return kit.canvasTexture(THREE, canvas);
}

// ------------------------------------------------------------------ đồ vật riêng

// Đảo kệ gỗ thấp 3 tầng bo tròn hai đầu (createCurvedLowBookshelfIsland)
function addShelfIsland(wood, books, x, z, rotY) {
  wood.pushTRS([x, 0, z], [0, rotY, 0]);
  books.pushTRS([x, 0, z], [0, rotY, 0]);
  [0.08, 0.44, 0.8, 1.14].forEach((sy, level) => {
    wood.box(3.4, 0.04, 0.68, 0xd4a373, { pos: [0, sy, 0] });
    [-1.7, 1.7].forEach((ex) => wood.cyl(0.34, 0.34, 0.04, 16, 0xd4a373, { pos: [ex, sy, 0] }));
    if (level < 3) books.box(3.1, 0.28, 0.48, 0xffffff, { pos: [0, sy + 0.16, 0] });
  });
  books.pop();
  wood.pop();
}

export function build(THREE, ctx) {
  const group = new THREE.Group();
  const colliders = [];
  const { w: W, d: L, h: H } = meta.size;
  const { navy, red } = ctx.palette;
  const add = (obj, x, y, z, ry = 0) => {
    obj.position.set(x, y, z);
    if (ry) obj.rotation.y = ry;
    group.add(obj);
    return obj;
  };
  const npc = (opts) => kit.createCartoonPersonNPC(THREE, ctx, opts);

  // 1. Sàn thảm xám + 4 đảo thảm tròn xanh dương + hộp ổ điện âm sàn
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), ctx.mat('floorCarpet', { map: createCarpetTexture(THREE, ctx), repeat: [W / 1.2, L / 1.2] }));
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);
  const rugs = kit.parts(THREE);
  [
    { x: -0.25, z: -2.95, r: 2.65 },
    { x: -0.65, z: 3.15, r: 2.55 },
    { x: -3.25, z: 1.55, r: 2.15 },
    { x: -5.45, z: -2.25, r: 1.85 },
  ].forEach((c) => rugs.add(new THREE.CircleGeometry(c.r, 36), 0x026aa7, { pos: [c.x, 0.01, c.z], rot: [-Math.PI / 2, 0, 0] }));
  rugs.box(0.16, 0.015, 0.16, 0xcbd5e1, { pos: [0.65, 0.01, 0.85] });
  group.add(rugs.mesh(ctx, { outline: false }));

  // 2. Trần phẳng đồng bộ + lưới đèn LED âm trần
  group.add(kit.createCeiling(THREE, ctx, W, L, H));

  // 3. Tường
  group.add(kit.buildWalls(THREE, ctx, meta, { color: 0xe8e4da }).group);
  const hasFrame = (id) => (meta.frames || []).some((f) => f.id === id);
  group.add(kit.buildFrames(THREE, ctx, { ...meta, frames: meta.frames.filter((f) => !meta.displayZones?.[f.id]) }));

  // 4. Hai cột bê tông tròn lớn
  const colMat = ctx.toon(0xbec3c9);
  [
    { x: -1.15, z: -3.65 },
    { x: -0.65, z: 3.15 },
  ].forEach((c) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, H, 36), colMat);
    kit.addOutline(THREE, ctx, col, 0x475569, 0.35);
    kit.addColumnCap(THREE, col, 1.08, H / 2 - 0.255, 36);
    add(col, c.x, H / 2, c.z);
    colliders.push(...kit.circleColliders(c.x, c.z, 1.08));
  });

  // 5. Quầy thủ thư: thân gỗ, mặt đá, bonsai đá đỏ chậu gốm đỏ, đèn LED, lịch bàn, màn hình
  const DESK = { x: 0.15, z: -2.65 };
  const desk = kit.parts(THREE);
  desk.pushTRS([DESK.x, 0, DESK.z]);
  desk.box(1.85, 0.76, 0.92, 0xd4a373, { pos: [0, 0.38, 0] });
  desk.box(1.92, 0.05, 0.98, 0xf8fafc, { pos: [0, 0.785, 0] });
  desk.pushTRS([-0.55, 0.81, 0.12]);
  desk.sphere(0.21, 18, 14, 0x991b1b, { pos: [0, 0.15, 0], scale: [1, 0.82, 1] });
  desk.cyl(0.025, 0.045, 0.28, 8, 0x451a03, { pos: [0, 0.34, 0] });
  const coral = [0xdc2626, 0xef4444, 0xb91c1c, 0xf87171];
  for (let i = 0; i < 18; i++) {
    const ang = (i / 18) * Math.PI * 2;
    const rad = 0.06 + (i % 3) * 0.08;
    desk.box(0.14, 0.09, 0.12, coral[i % coral.length], { pos: [Math.cos(ang) * rad, 0.44 + (i % 4) * 0.07, Math.sin(ang) * rad] });
  }
  desk.pop();
  desk.cyl(0.07, 0.08, 0.08, 12, 0xf8fafc, { pos: [-0.78, 0.85, 0.22] });
  desk.box(0.22, 0.18, 0.1, ctx.palette.cyan, { pos: [-0.18, 0.89, 0.24] });
  desk.pop();
  group.add(desk.mesh(ctx));
  if (hasFrame('screen-librarian')) {
    add(kit.box(THREE, ctx, 0.52, 0.34, 0.03, 0x1e293b), DESK.x + 0.28, 1.02, DESK.z - 0.05);
    const screenPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.52, 0.34),
      new THREE.MeshBasicMaterial({ map: createLibrarianScreenTexture(THREE, ctx) }),
    );
    screenPlate.name = 'frame:screen-librarian';
    screenPlate.userData.keepWhenEmpty = true;
    add(screenPlate, DESK.x + 0.28, 1.02, DESK.z - 0.03);
  } else {
    add(kit.box(THREE, ctx, 0.52, 0.34, 0.03, 0xffffff, { map: createLibrarianScreenTexture(THREE, ctx) }), DESK.x + 0.28, 1.02, DESK.z - 0.05);
  }
  colliders.push({ x: DESK.x, z: DESK.z, w: 1.92, d: 0.98 });

  const librarian = npc({ shirtColor: 0x111827, collarColor: 0x334155, pantsColor: 0x0f172a, hairColor: 0x090d16 });
  librarian.scale.set(0.98, 0.86, 0.98);
  add(librarian, 0.28, 0, -3.35);
  const crimsonStudent = npc({ shirtColor: 0x881337, collarColor: 0x9f1239, pantsColor: 0x18181b, hairColor: 0x78350f, glasses: true });
  add(crimsonStudent, 1.25, 0, -2.55, -Math.PI / 2);
  colliders.push({ x: 0.28, z: -3.35, w: 0.5, d: 0.5 }, { x: 1.25, z: -2.55, w: 0.5, d: 0.5 });

  // Lan can kính xanh "+ UMT LIBRARY"
  if (hasFrame('railing-library')) {
    add(kit.box(THREE, ctx, 8.6, 1.08, 0.08, 0x1e293b), 3.2, 0.54, -5.25);
    const railPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(8.6, 1.08),
      new THREE.MeshBasicMaterial({ map: createRailingTexture(THREE, ctx) }),
    );
    railPlate.name = 'frame:railing-library';
    railPlate.userData.keepWhenEmpty = true;
    add(railPlate, 3.2, 0.54, -5.205);
  } else {
    add(kit.box(THREE, ctx, 8.6, 1.08, 0.08, 0xffffff, { map: createRailingTexture(THREE, ctx) }), 3.2, 0.54, -5.25);
  }
  colliders.push({ x: 3.2, z: -5.25, w: 8.6, d: 0.12 });

  // 6. Hai đảo kệ gỗ thấp cong, thuyền buồm UMT, 2 bạn nam đứng đọc sách
  const wood = kit.parts(THREE);
  const islandBooks = kit.parts(THREE);
  const SHELVES = [
    { x: -3.25, z: 0.25, rotY: 0.18 },
    { x: -6.05, z: -1.25, rotY: 0.28 }, // gốc x = -5.65, z = -1.35: dời để lối sang góc tây bắc ≥ 1.5 m
  ];
  SHELVES.forEach((s) => {
    addShelfIsland(wood, islandBooks, s.x, s.z, s.rotY);
    colliders.push(kit.rotCollider(s.x, s.z, 4.08, 0.68, s.rotY));
  });
  group.add(wood.mesh(ctx, { outlineColor: 0x78350f, outlineOpacity: 0.32, material: ctx.mat('wood', { color: '#ffffff', vertexColors: true }) }));
  group.add(islandBooks.mesh(ctx, { map: kit.createBookshelfRowTexture(THREE, ctx, 3), outline: false }));

  const sailboat = new THREE.Group();
  const boat = kit.parts(THREE);
  boat.box(0.56, 0.1, 0.16, 0xf8fafc, { pos: [0, 0.06, 0] });
  boat.cyl(0.01, 0.01, 0.62, 8, 0xd4a373, { pos: [0, 0.36, 0] });
  boat.box(0.26, 0.48, 0.015, navy, { pos: [-0.14, 0.36, 0] });
  boat.box(0.2, 0.42, 0.015, navy, { pos: [0.13, 0.34, 0] });
  sailboat.add(boat.mesh(ctx, { outlineColor: 0xffffff, outlineOpacity: 0.5 }));
  add(sailboat, -3.25, 1.18, 0.25);

  const whiteReader = npc({
    shirtColor: 0xf8fafc, collarColor: 0xe2e8f0, pantsColor: 0x0f172a, glasses: true,
    rightArmRot: [-0.9, -0.2, 0], leftArmRot: [-0.9, 0.2, 0], merge: true,
  });
  add(whiteReader, -2.25, 0, 0.85, -Math.PI * 0.35);
  const poloReader = npc({
    shirtColor: navy, collarColor: red, pantsColor: 0x1e293b, glasses: true,
    rightArmRot: [-0.85, -0.2, 0], leftArmRot: [-0.85, 0.2, 0], merge: true,
  });
  add(poloReader, -4.45, 0, -0.45, Math.PI * 0.25);
  colliders.push({ x: -2.25, z: 0.85, w: 0.5, d: 0.5 }, { x: -4.45, z: -0.45, w: 0.5, d: 0.5 });

  // 7. Khu sau: kệ báo 5 tầng trắng, giá vẽ tạp chí "NGƯỜI ĐÔ THỊ", bàn tự học + bạn nam chống cằm
  const back = kit.parts(THREE);
  [0.18, 0.44, 0.7, 0.96, 1.2].forEach((ny) => back.box(0.5, 0.08, 0.34, 0xd6d3d1, { pos: [0.48, ny, 2.55] }));
  back.box(0.32, 0.62, 0.28, 0xd4a373, { pos: [1.02, 0.31, 2.72] });
  back.box(1.55, 0.045, 0.85, 0xe5d3b8, { pos: [2.35, 0.74, 2.25] });
  [[-0.7, -0.35], [0.7, -0.35], [-0.7, 0.35], [0.7, 0.35]].forEach(([lx, lz]) => {
    back.box(0.05, 0.72, 0.05, 0x334155, { pos: [2.35 + lx, 0.36, 2.25 + lz] });
  });
  group.add(back.mesh(ctx, { outlineColor: 0x475569, outlineOpacity: 0.3 }));
  add(kit.box(THREE, ctx, 0.58, 1.32, 0.38, 0xf8fafc, { transparent: true, opacity: 0.35, outlineColor: 0xe2e8f0 }), 0.48, 0.66, 2.55);
  if (hasFrame('easel-magazine')) {
    const easelFace = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.04), ctx.toon(0x1e293b));
    kit.addOutline(THREE, ctx, easelFace, red, 0.5);
    add(easelFace, 1.02, 0.42, 2.65, Math.PI * 0.88);
    const magPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.36, 0.48),
      new THREE.MeshBasicMaterial({ map: createMagazineTexture(THREE, ctx) }),
    );
    magPlate.name = 'frame:easel-magazine';
    magPlate.userData.keepWhenEmpty = true;
    magPlate.position.set(0, 0, 0.025);
    easelFace.add(magPlate);
  } else {
    const easelFace = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.48, 0.04), ctx.toon('#ffffff', { map: createMagazineTexture(THREE, ctx) }));
    kit.addOutline(THREE, ctx, easelFace, red, 0.5);
    add(easelFace, 1.02, 0.42, 2.65, Math.PI * 0.88);
  }
  const chinStudent = npc({
    shirtColor: navy, collarColor: red, pantsColor: 0x64748b,
    rightArmRot: [-1.15, -0.3, 0], leftArmRot: [-0.75, 0.15, 0], merge: true,
  });
  chinStudent.scale.set(0.98, 0.86, 0.98);
  add(chinStudent, 1.85, 0, 1.85, Math.PI * 0.35);
  colliders.push(
    { x: 0.48, z: 2.55, w: 0.58, d: 0.38 },
    { x: 1.02, z: 2.68, w: 0.42, d: 0.42 },
    { x: 2.35, z: 2.25, w: 1.55, d: 0.85 },
    { x: 1.85, z: 1.85, w: 0.5, d: 0.5 },
  );

  // 8. Bàn nhóm vuông + 2 bạn nữ; vách gỗ thấp phải, quầy tự học dài, 5 ghế lưới
  const right = kit.parts(THREE);
  right.box(1.15, 0.045, 1.15, 0xd4a373, { pos: [3.25, 0.74, -1.85] });
  right.box(0.12, 0.74, 0.12, 0x451a03, { pos: [3.25, 0.37, -1.85] });
  right.box(0.24, 1.25, 10.5, 0xd8b48a, { pos: [6.45, 0.625, 0.5] });
  right.box(0.65, 0.05, 9.8, 0xe5d3b8, { pos: [6.05, 0.75, 0.5] });
  const CHAIR_Z = [-2.2, -0.6, 1.0, 2.6, 4.2];
  CHAIR_Z.forEach((cz) => {
    right.box(0.44, 0.05, 0.44, 0x111827, { pos: [5.55, 0.44, cz] });
    right.box(0.05, 0.42, 0.42, 0x1e293b, { pos: [5.35, 0.66, cz] });
    right.cyl(0.03, 0.03, 0.42, 12, 0x334155, { pos: [5.55, 0.21, cz] });
    right.cyl(0.22, 0.22, 0.03, 16, 0x0f172a, { pos: [5.55, 0.015, cz] });
  });
  // Bổ sung 2 ghế gỗ cho 2 bạn nữ ở bàn nhóm vuông (3.25, -1.85)
  [2.65, 3.85].forEach((cx, idx) => {
    const dir = idx === 0 ? -1 : 1;
    right.box(0.42, 0.045, 0.42, 0x78350f, { pos: [cx, 0.43, -1.85] });
    right.box(0.045, 0.42, 0.42, 0x78350f, { pos: [cx + dir * 0.19, 0.65, -1.85] });
    right.cyl(0.03, 0.03, 0.41, 12, 0x334155, { pos: [cx, 0.205, -1.85] });
    right.cyl(0.2, 0.2, 0.025, 16, 0x1e293b, { pos: [cx, 0.015, -1.85] });
  });
  group.add(right.mesh(ctx));
  colliders.push(
    { x: 3.25, z: -1.85, w: 1.7, d: 1.15 },
    { x: 6.45, z: 0.5, w: 0.24, d: 10.5 },
    { x: 6.05, z: 0.5, w: 0.65, d: 9.8 },
    ...CHAIR_Z.map((cz) => ({ x: 5.55, z: cz, w: 0.46, d: 0.46 })),
  );
  [
    { x: 2.65, rotY: Math.PI / 2 },
    { x: 3.85, rotY: -Math.PI / 2 },
  ].forEach((st) => {
    const f = npc({ shirtColor: navy, collarColor: red, pantsColor: 0x0f172a, longHair: true, glasses: true, merge: true });
    f.scale.set(0.96, 0.86, 0.96);
    add(f, st.x, 0, -1.85, st.rotY);
  });

  // Chuyển động tự chạy: thuyền buồm dập dềnh, thủ thư và bạn áo đỏ quay đầu
  const update = (dt, t) => {
    sailboat.rotation.z = Math.sin(t * 1.8) * 0.03;
    librarian.userData.headGroup.rotation.y = Math.sin(t * 1.6) * 0.14;
    crimsonStudent.userData.headGroup.rotation.y = Math.cos(t * 1.5) * 0.12;
  };

  return { group, colliders, update };
}

// Ghi chú: giữ sàn thảm xám + 4 đảo thảm xanh, trần đen + lam gỗ + đèn ống, 2 cột bê tông, quầy thủ thư + bonsai
// đá đỏ + đèn LED + lịch + màn hình, thủ thư + bạn áo đỏ, lan can "+ UMT LIBRARY", 2 đảo kệ gỗ cong + thuyền buồm
// + 2 bạn đọc sách, kệ báo 5 tầng + giá vẽ, bàn tự học + bạn chống cằm, bàn nhóm + 2 bạn nữ, vách gỗ + quầy dài +
// 5 ghế. Bìa "NGƯỜI ĐÔ THỊ" dán lên giá vẽ (gốc vẽ texture nhưng tấm giá vẽ chưa gán map).
// Đổi: bản gốc không dựng tường → thêm kit.buildWalls, cửa 'main' tường S; mỗi đảo kệ chung 1 texture gáy sách.
// Bỏ: nút đổi giao diện màn hình thủ thư và biến trạng thái; dải banner chữ ngược "YRARBIL + TMU" (gốc không gắn).
