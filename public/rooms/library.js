// Thư Viện / Book Store UMT — OPAC Search & Reading Lounge (pano_*_10). Tách từ buildLibraryScene() trong
// umt_3d_virtual_campus_tour_a_kh_ng_gian_3d.html, theo khuôn phòng (lib/rooms/contract.js).
import * as kit from './_lib/umt-kit.js';

const ORIG_W = 13.6;
const ORIG_L = 12.4;

export const meta = {
  id: 'library',
  name: 'Thư Viện UMT',
  floor: 1,
  size: { w: 13.6, d: 12.4, h: 5.0 },
  doors: [
    // cửa kính phía trước bên phải có biển "EXIT LỐI THOÁT" ra hành lang nắng (pano_f_10, pano_r_10)
    { id: 'main', wall: 'N', offset: 2.05, width: 2.0, height: 2.6 },
  ],
  frames: [
    { id: 'f1', wall: 'W', offset: -3.6, y: 1.7, w: 1.2, h: 0.9 },
    { id: 'f2', wall: 'W', offset: -5.3, y: 1.7, w: 1.0, h: 0.9 },
    { id: 'f3', wall: 'S', offset: 5.6, y: 1.7, w: 1.2, h: 0.9 },
    { id: 'f4', wall: 'S', offset: -5.4, y: 1.7, w: 1.2, h: 0.9 },
    { id: 'screen-opac', kind: 'standee', x: -1.35, y: 0.98, z: -2.39, rot: 180, w: 0.54, h: 0.32, standX: -1.35, standZ: -4.2 },
    { id: 'sign-kiosk', kind: 'standee', x: -1.35, y: 0.98, z: -2.35, rot: 0, w: 0.58, h: 0.36, standX: -0.35, standZ: -0.85 },
  ],
  spawn: { x: 0.1, z: -0.2, facing: 'N' },
  points: [
    {
      id: 'lib-search-pc',
      title: 'Bàn Tròn Trắng & Máy Tính Tra Cứu Sách OPAC ("UMT LIBRARY Search")',
      tag: 'Khu Tra Cứu Dữ Liệu',
      desc: 'Bàn tròn mặt trắng chân gỗ tự nhiên kết hợp 3 ghế trắng Eames chân gỗ và thùng máy PC đặt dưới gầm bàn nối với đường nẹp điện chữ L trên sàn gạch kem. Phía sau màn hình dán bảng "UMT LIBRARY - MÁY TRA CỨU DÀNH CHO NGƯỜI SỬ DỤNG - Search", nơi bạn nam sinh viên đeo kính mặc áo UMT xanh đang tra cứu tài liệu.',
      specs: [
        { label: 'Chức năng', value: 'Tra cứu OPAC & Cơ sở dữ liệu số' },
        { label: 'Trang bị', value: 'PC Tower + Bàn tròn + 3 Ghế trắng' },
      ],
      x: -1.35, y: 1.25, z: -2.45, standX: -0.35, standZ: -0.85,
    },
    {
      id: 'lib-teal-sofa',
      title: 'Sofa Xanh Ngọc (Turquoise), Bàn Đá Tròn & Ghế Bành Nhung Xám',
      tag: 'Góc Đọc Sách Thư Giãn',
      desc: 'Không gian đọc sách ngập tràn nắng tự nhiên bên khung cửa kính: chiếc sofa băng màu xanh ngọc (Turquoise) rút cúc êm ái nơi hai bạn nữ sinh viên mặc áo polo UMT đang chăm chú đọc sách. Phía trước là bàn trà tròn mặt đá cẩm thạch trắng chân đế trụ đen và chiếc ghế bành đơn bọc nhung xám bo tròn.',
      specs: [
        { label: 'Nội thất', value: 'Sofa Turquoise + Bàn đá + Ghế nhung' },
        { label: 'Ánh sáng', value: 'Đón nắng tự nhiên từ sân vườn' },
      ],
      x: 2.85, y: 1.15, z: -1.65, standX: 0.85, standZ: -1.05,
    },
    {
      id: 'lib-curved-shelves',
      title: 'Hệ Kệ Sách Gỗ Sồi Uốn Cong 6 Tầng & Chữ "MAKE"',
      tag: 'Kho Sách Mở & Trưng Bày',
      desc: 'Hệ thống kệ sách gỗ sồi 6 tầng thiết kế uốn cong mềm mại ôm theo vách kính lớn nhìn ra hàng cây xanh bên ngoài. Các khoang kệ trưng bày hàng ngàn đầu sách chuyên ngành có dán nhãn phân loại màu sắc, các kệ trưng bày bìa sách hướng ra ngoài, bộ chữ "MAKE" đỏ-trắng và bạn nam sinh viên UMT đang đứng đọc sách.',
      specs: [
        { label: 'Kiến trúc kệ', value: 'Gỗ sồi 6 tầng uốn cong + Vách kính' },
        { label: 'Điểm nhấn', value: 'Chữ nổi MAKE & Sách chuyên ngành' },
      ],
      x: 3.65, y: 1.75, z: 1.35, standX: 1.45, standZ: 0.55,
    },
    {
      id: 'lib-back-ldesk',
      title: 'Bàn Thủ Thư / Học Nhóm Chữ L, Cột Tròn Bê Tông & Cửa Quạt Đỏ',
      tag: 'Khu Quản Lý & Tự Học Phía Sau',
      desc: 'Cụm bàn chữ L gỗ sáng màu có nắp luồn dây tròn nâu, hộc tủ di động trắng dưới gầm bàn và ghế xoay lưới đen có tựa đầu. Ở cạnh bàn bên trái là bạn nam mặc áo polo trắng-xanh UMT đang làm việc trên laptop cùng khay hồ sơ 3 tầng màu xanh, chồng tài liệu và ly cà phê. Phía sau là cột trụ tròn lớn bằng bê tông xám và cửa kính treo 6 quạt giấy đỏ lễ hội.',
      specs: [
        { label: 'Bàn trung tâm', value: 'Bàn gỗ chữ L + Hộc tủ + Ghế công thái học' },
        { label: 'Kiến trúc sau', value: 'Cột tròn bê tông & Cửa kính 6 quạt đỏ' },
      ],
      x: -0.45, y: 1.25, z: 2.35, standX: -0.25, standZ: 0.35,
    },
    {
      id: 'lib-left-wall-shelves',
      title: 'Tường Kệ Sách Chuyên Ngành 6 Tầng, Bìa Hồ Sơ Màu & Tủ Gỗ Đôi',
      tag: 'Khu Lưu Trữ Sách Học Thuật',
      desc: 'Dãy kệ gỗ sồi 6 tầng chạy suốt bức tường bên trái với hàng ngàn cuốn sách gáy nhiều màu dán tem mã số phân loại Dewey, bảng hướng dẫn tra cứu ép plastic treo giữa kệ, cùng dãy bìa còng hồ sơ màu Vàng - Cam - Xanh dương nổi bật và tủ gỗ 2 cánh ở góc sau.',
      specs: [
        { label: 'Phân loại', value: 'Hệ thống Dewey & Tem màu môn học' },
        { label: 'Góc lưu trữ', value: 'Bìa còng Vàng/Cam/Xanh & Tủ gỗ 2 cánh' },
      ],
      x: -4.85, y: 1.75, z: 0.25, standX: -2.15, standZ: 0.25,
    },
  ],
  // Chữ vẽ trong phòng, admin sửa ở "Sửa phòng" > Nội dung (ctx.text)
  texts: {
    'kiosk.title': { label: 'Giấy dán sau máy tra cứu – tiêu đề', default: 'UMT LIBRARY', maxLength: 30 },
    'kiosk.line1': { label: 'Giấy dán sau máy tra cứu – dòng 1', default: 'MÁY TRA CỨU DÀNH', maxLength: 30 },
    'kiosk.line2': { label: 'Giấy dán sau máy tra cứu – dòng 2', default: 'CHO NGƯỜI SỬ DỤNG', maxLength: 30 },
    'opac.title': { label: 'Màn hình tra cứu OPAC – tiêu đề', default: 'UMT DIGITAL LIBRARY — OPAC SEARCH', maxLength: 60 },
    'opac.search': { label: 'Màn hình tra cứu OPAC – ô tìm kiếm', default: '🔍 Nhập tên sách, tác giả, ISBN...', maxLength: 60 },
    'opac.cat1': { label: 'Màn hình tra cứu OPAC – danh mục 1', default: 'Kinh tế & Quản trị (330-338)', maxLength: 50 },
    'opac.cat2': { label: 'Màn hình tra cứu OPAC – danh mục 2', default: 'Khoa học Máy tính & AI (004-006)', maxLength: 50 },
    'opac.cat3': { label: 'Màn hình tra cứu OPAC – danh mục 3', default: 'Thiết kế Sáng tạo & Truyền thông', maxLength: 50 },
  },
  displayZones: {
    'screen-opac': {
      label: 'Màn hình tra cứu sách OPAC',
      textKeys: [],
      pointId: 'lib-search-pc',
    },
    'sign-kiosk': {
      label: 'Bảng hướng dẫn máy tra cứu',
      textKeys: [],
      pointId: 'lib-search-pc',
    },
  },
};

// ------------------------------------------------------------------ texture riêng của phòng

// Tờ giấy dán sau màn hình "UMT LIBRARY – MÁY TRA CỨU – Search" (drawLibraryMonitorAndSearchTextures)
function createMonitorSignTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(512, 320);
  const g = canvas.getContext('2d');
  g.fillStyle = '#111827';
  g.fillRect(0, 0, 512, 320);
  kit.drawRoundedRect(g, 96, 36, 320, 228, 10, '#ffffff', '#cbd5e1', 3);
  g.textAlign = 'center';
  g.fillStyle = '#0284c7';
  g.font = '900 22px "Plus Jakarta Sans", sans-serif';
  ctx.fitText(g, ctx.text('kiosk.title'), 256, 76, { maxWidth: 300 });
  g.fillStyle = '#1e293b';
  g.font = '800 20px "Plus Jakarta Sans", sans-serif';
  ctx.fitText(g, ctx.text('kiosk.line1'), 256, 118, { maxWidth: 300 });
  ctx.fitText(g, ctx.text('kiosk.line2'), 256, 148, { maxWidth: 300 });
  const letters = [
    { ch: 'S', col: '#eab308' },
    { ch: 'e', col: '#22c55e' },
    { ch: 'a', col: '#f97316' },
    { ch: 'r', col: '#ef4444' },
    { ch: 'c', col: '#3b82f6' },
    { ch: 'h', col: '#8b5cf6' },
  ];
  g.font = '900 44px "Plus Jakarta Sans", sans-serif';
  letters.forEach((lt, i) => {
    g.fillStyle = lt.col;
    g.fillText(lt.ch, 182 + i * 29, 212);
  });
  return kit.canvasTexture(THREE, canvas);
}

// Màn hình cổng tra cứu OPAC (drawLibraryMonitorAndSearchTextures, chế độ 0, đèn bật)
function createOpacScreenTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(512, 320);
  const g = canvas.getContext('2d');
  g.fillStyle = '#f8fafc';
  g.fillRect(0, 0, 512, 320);
  g.fillStyle = '#0284c7';
  g.fillRect(0, 0, 512, 64);
  g.fillStyle = '#ffffff';
  g.font = '900 24px "Plus Jakarta Sans", sans-serif';
  g.textAlign = 'center';
  ctx.fitText(g, ctx.text('opac.title'), 256, 40, { maxWidth: 496 });
  kit.drawRoundedRect(g, 56, 96, 400, 52, 26, '#ffffff', '#0284c7', 4);
  g.fillStyle = '#64748b';
  g.font = '700 18px "Plus Jakarta Sans", sans-serif';
  ctx.fitText(g, ctx.text('opac.search'), 256, 128, { maxWidth: 376 });
  ['opac.cat1', 'opac.cat2', 'opac.cat3'].map((k) => ctx.text(k)).forEach((cat, idx) => {
    kit.drawRoundedRect(g, 56, 170 + idx * 44, 400, 36, 8, '#e0f2fe');
    g.fillStyle = '#0369a1';
    g.font = '800 16px "Plus Jakarta Sans", sans-serif';
    ctx.fitText(g, cat, 256, 194 + idx * 44, { maxWidth: 384 });
  });
  return kit.canvasTexture(THREE, canvas);
}

// ------------------------------------------------------------------ đồ vật riêng (thêm vào khối gộp)

// Ghế vỏ nhựa trắng Eames chân gỗ (createWhiteEamesWoodLegChair), lưng ở +Z
function addEamesChair(p) {
  p.box(0.46, 0.04, 0.44, 0xf8fafc, { pos: [0, 0.44, 0] });
  p.box(0.44, 0.4, 0.04, 0xf8fafc, { pos: [0, 0.65, 0.2], rot: [0.12, 0, 0] });
  [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]].forEach(([lx, lz]) =>
    p.cyl(0.016, 0.011, 0.45, 6, 0xc87d32, { pos: [lx, 0.22, lz], rot: [lz > 0 ? 0.1 : -0.1, 0, lx > 0 ? -0.1 : 0.1] }),
  );
}

// Ghế lưới đen công thái học có tựa đầu, lưng ở +Z
function addMeshOfficeChair(p) {
  p.box(0.5, 0.05, 0.48, 0x0f172a, { pos: [0, 0.44, 0] });
  p.box(0.48, 0.62, 0.05, 0x111827, { pos: [0, 0.78, 0.22] });
  p.box(0.28, 0.16, 0.06, 0x0f172a, { pos: [0, 1.18, 0.22] });
  p.cyl(0.03, 0.03, 0.42, 14, 0x334155, { pos: [0, 0.21, 0] });
  p.cyl(0.24, 0.24, 0.03, 18, 0x0f172a, { pos: [0, 0.015, 0] });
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
  const m4 = new THREE.Matrix4();
  const BACK_Z = ORIG_L / 2 - 0.1 - 0.24; // tâm khoang kệ sau áp tường S

  // 1. Sàn gạch kem 600×600 + nẹp điện chữ L trắng trên sàn, trần phẳng đồng bộ + lưới đèn LED âm trần
  const tileRepeat = [W / 2.4, L / 2.4];
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(W, L),
    ctx.mat('floorTile', { map: kit.createCreamTileTexture(THREE, ctx, tileRepeat), repeat: tileRepeat }),
  );
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);
  group.add(kit.createCeiling(THREE, ctx, W, L, H));
  const flat = kit.parts(THREE);
  flat.box(0.045, 0.018, 2.35, 0xf8fafc, { pos: [-0.95, 0.01, -1.25] });
  flat.box(0.75, 0.018, 0.045, 0xf8fafc, { pos: [-0.6, 0.01, -0.1] });
  group.add(flat.mesh(ctx, { outlineColor: 0x94a3b8, outlineOpacity: 0.35 }));

  // 3. Tường: N, E là vách kính nhìn ra hàng cây; W, S tường vữa kem
  const isOpen = (w) => meta.walls?.[w]?.kind === 'open';
  group.add(kit.buildWalls(THREE, ctx, meta, { color: 0xefe9dd, glassWalls: ['N', 'E'] }).group);
  const hasFrame = (id) => (meta.frames || []).some((f) => f.id === id);
  group.add(kit.buildFrames(THREE, ctx, { ...meta, frames: meta.frames.filter((f) => !meta.displayZones?.[f.id]) }));
  // khung gỗ + biển xanh "EXIT LỐI THOÁT" trên cửa kính main
  if (!isOpen('N')) {
    add(kit.box(THREE, ctx, 2.2, 0.12, 0.22, 0xd6a86e), 2.05, 2.66, -L / 2);
    const exitSign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.8, 0.3),
      ctx.toon(ctx.palette.white, { map: kit.createDoorSignTexture(THREE, ctx, 'EXIT', 'LỐI THOÁT', '#16a34a') }),
    );
    add(exitSign, 2.05, 3.0, -L / 2 + 0.06);
  }

  // 4. Kệ sách gỗ sồi 6 tầng: 3 khoang trước (lưng kính), 4 khoang cong bên phải (lưng kính),
  //    4 khoang tường trái, 2 khoang sau + 1 khoang hẹp cạnh cửa kính sau (lưng vữa)
  const wood = kit.parts(THREE);
  const glassBacks = kit.parts(THREE);
  const bookSets = [];
  const shelfGroup = (seed) => {
    const books = kit.parts(THREE);
    bookSets.push({ books, seed });
    return books;
  };
  const bay = (books, x, z, rotY, opts, windowBack) => {
    wood.pushTRS([x, 0, z], [0, rotY, 0]);
    books.pushTRS([x, 0, z], [0, rotY, 0]);
    if (windowBack) glassBacks.pushTRS([x, 0, z], [0, rotY, 0]);
    kit.addBookshelfBay(
      { wood, books, backs: windowBack ? glassBacks : wood },
      { h: 3.55, d: 0.44, w: 1.78, ...opts, backColor: windowBack ? 0xe0f2fe : 0xe5e0d5 },
    );
    if (windowBack) glassBacks.pop();
    books.pop();
    wood.pop();
  };
  const frontBooks = shelfGroup(1);
  [-3.65, -1.85, -0.05].forEach((bx) => bay(frontBooks, bx, -5.35, 0, {}, true));
  colliders.push({ x: -1.85, z: -5.35, w: 5.38, d: 0.44 });
  const rightBooks = shelfGroup(10);
  [
    { x: 4.35, z: -3.45, rotY: -Math.PI * 0.38 },
    { x: 5.05, z: -1.75, rotY: -Math.PI * 0.46 },
    { x: 5.25, z: 0.05, rotY: -Math.PI * 0.5 },
    { x: 5.05, z: 1.85, rotY: -Math.PI * 0.55 },
  ].forEach((c) => {
    bay(rightBooks, c.x, c.z, c.rotY, { w: 1.75, d: 0.42 }, true);
    colliders.push(kit.rotCollider(c.x, c.z, 1.75, 0.44, c.rotY));
  });
  const leftBooks = shelfGroup(50);
  [-3.45, -1.65, 0.15, 1.95].forEach((bz) => bay(leftBooks, -5.35, bz, Math.PI / 2, {}, false));
  colliders.push({ x: -5.35, z: -0.75, w: 0.44, d: 7.18 });
  const backBooks = shelfGroup(80);
  // 2 khoang sau lùi sát tường S (gốc z = 4.65) để chừa lối ≥ 1.5 m tới góc tây nam
  [-1.75, -3.55].forEach((bx) => bay(backBooks, bx, BACK_Z, Math.PI, {}, false));
  colliders.push({ x: -2.65, z: BACK_Z, w: 3.58, d: 0.44 });
  bay(backBooks, 1.48, 4.45, -Math.PI / 2, { w: 0.88, h: 3.50, d: 0.38 }, false);
  colliders.push({ x: 1.48, z: 4.45, w: 0.4, d: 0.9 });

  // nhãn "MAKE" đỏ-trắng trên khoang trước phải, bảng hướng dẫn tra cứu treo giữa kệ trái
  wood.box(0.46, 0.15, 0.04, 0xffffff, { pos: [-0.35, 1.38, -5.12] });
  wood.box(0.02, 0.42, 0.3, 0xffffff, { pos: [-5.1, 2.15, -0.75] });
  group.add(wood.mesh(ctx, { material: ctx.mat('wood', { color: '#ffffff', vertexColors: true }) })); // kệ gỗ: vân gỗ thật
  group.add(new THREE.Mesh(glassBacks.geometry(), ctx.toon('#e0f2fe', { transparent: true, opacity: 0.42, depthWrite: false })));
  for (const { books, seed } of bookSets) {
    group.add(books.mesh(ctx, { map: kit.createBookshelfRowTexture(THREE, ctx, seed), outline: false }));
  }

  // 5. Bàn tròn tra cứu OPAC: mặt trắng, 4 chân gỗ, thùng PC, màn hình (giấy dán sau lưng), bàn phím,
  //    3 ghế Eames, bạn nam đeo kính áo UMT (pano_f_10)
  const S = { x: -1.35, z: -2.45 };
  const opac = kit.parts(THREE);
  opac.cyl(0.62, 0.62, 0.04, 28, 0xf8fafc, { pos: [S.x, 0.74, S.z] });
  [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.36], [0.36, 0.36]].forEach(([lx, lz]) =>
    opac.cyl(0.025, 0.018, 0.74, 8, 0xd97706, { pos: [S.x + lx, 0.37, S.z + lz] }),
  );
  opac.box(0.2, 0.44, 0.42, 0x0f172a, { pos: [S.x - 0.08, 0.22, S.z + 0.12] });
  opac.box(0.14, 0.14, 0.12, 0x94a3b8, { pos: [S.x, 0.8, S.z + 0.08] });
  opac.box(0.36, 0.02, 0.13, 0x0f172a, { pos: [S.x, 0.77, S.z - 0.16] });
  [
    { x: -0.68, z: 0.25, rotY: Math.PI * 0.65 },
    { x: 0.48, z: 0.45, rotY: -Math.PI * 0.25 },
    { x: 0, z: -0.66, rotY: Math.PI },
  ].forEach((c) => {
    opac.pushTRS([S.x + c.x, 0, S.z + c.z], [0, c.rotY, 0]);
    addEamesChair(opac);
    opac.pop();
  });
  group.add(opac.mesh(ctx, { outlineColor: 0x94a3b8, outlineOpacity: 0.35 }));
  if (hasFrame('sign-kiosk')) {
    add(kit.box(THREE, ctx, 0.58, 0.36, 0.03, 0x1e293b), S.x, 0.98, S.z + 0.08);
    const signPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.58, 0.36),
      new THREE.MeshBasicMaterial({ map: createMonitorSignTexture(THREE, ctx) }),
    );
    signPlate.name = 'frame:sign-kiosk';
    signPlate.userData.keepWhenEmpty = true;
    add(signPlate, S.x, 0.98, S.z + 0.1);
  } else {
    add(kit.box(THREE, ctx, 0.58, 0.36, 0.03, 0xffffff, { map: createMonitorSignTexture(THREE, ctx) }), S.x, 0.98, S.z + 0.08);
  }
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.32), new THREE.MeshBasicMaterial({ map: createOpacScreenTexture(THREE, ctx) }));
  if (hasFrame('screen-opac')) {
    screen.name = 'frame:screen-opac';
    screen.userData.keepWhenEmpty = true;
  }
  add(screen, S.x, 0.98, S.z + 0.06, Math.PI);
  const searchStudent = kit.createCartoonPersonNPC(THREE, ctx, {
    shirtColor: 0x0d47a1,
    collarColor: 0xdc2626,
    pantsColor: 0x0f172a,
    hairColor: 0x111827,
    glasses: true,
    rightArmRot: [-0.8, -0.15, 0],
    leftArmRot: [-0.8, 0.15, 0],
  });
  searchStudent.scale.set(0.98, 0.86, 0.98);
  add(searchStudent, S.x, 0, S.z - 0.56);
  colliders.push(...kit.circleColliders(S.x, S.z, 0.95));

  // 6. Góc đọc sách: sofa xanh ngọc, 2 bạn nữ đọc sách, bàn đá tròn chân đen, ghế bành nhung xám,
  //    bạn nam đứng đọc cạnh kệ cong (pano_r_10)
  const lounge = kit.parts(THREE);
  const SOFA_R = -Math.PI * 0.36;
  lounge.pushTRS([3.05, 0, -2.35], [0, SOFA_R, 0]);
  lounge.box(1.85, 0.32, 0.82, 0x0694a2, { pos: [0, 0.3, 0] });
  lounge.box(1.85, 0.52, 0.22, 0x0694a2, { pos: [0, 0.66, -0.3] });
  lounge.box(0.2, 0.42, 0.82, 0x0694a2, { pos: [-0.85, 0.48, 0] });
  lounge.box(0.2, 0.42, 0.82, 0x0694a2, { pos: [0.85, 0.48, 0] });
  lounge.pop();
  lounge.cyl(0.48, 0.48, 0.035, 24, 0xf8fafc, { pos: [2.05, 0.56, -1.75] });
  lounge.cyl(0.04, 0.04, 0.54, 8, 0x0f172a, { pos: [2.05, 0.27, -1.75] });
  lounge.cyl(0.28, 0.28, 0.025, 16, 0x0f172a, { pos: [2.05, 0.015, -1.75] });
  lounge.pushTRS([2.65, 0, -0.92], [0, -Math.PI * 0.65, 0]);
  lounge.cyl(0.42, 0.38, 0.42, 20, 0x8c8c84, { pos: [0, 0.21, 0] });
  lounge.add(new THREE.CylinderGeometry(0.44, 0.42, 0.42, 20, 1, false, -Math.PI * 0.65, Math.PI * 1.3), 0x9a9a90, { pos: [0, 0.56, 0] });
  lounge.pop();
  group.add(lounge.mesh(ctx, { outlineColor: 0x475569, outlineOpacity: 0.35 }));
  colliders.push(
    kit.rotCollider(3.05, -2.35, 1.95, 0.9, SOFA_R),
    ...kit.circleColliders(2.05, -1.75, 0.48),
    ...kit.circleColliders(2.65, -0.92, 0.45),
  );

  const bookMat = ctx.toon(0xffffff);
  const openBook = (npc, y, z, tilt) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.02, 0.18), bookMat);
    kit.addOutline(THREE, ctx, b, 0x0284c7, 0.38);
    b.position.set(0, y, z);
    b.rotation.x = tilt;
    npc.add(b);
  };
  const readers = [
    { x: 2.75, z: -2.55, glasses: true },
    { x: 3.32, z: -2.02, glasses: false },
  ].map((st) => {
    const npc = kit.createCartoonPersonNPC(THREE, ctx, {
      shirtColor: 0x0d47a1,
      collarColor: 0xdc2626,
      pantsColor: 0x0f172a,
      hairColor: 0x111827,
      longHair: true,
      glasses: st.glasses,
      rightArmRot: [-0.95, -0.25, 0],
      leftArmRot: [-0.95, 0.25, 0],
    });
    npc.scale.set(0.98, 0.86, 0.98);
    npc.userData.headGroup.rotation.x = 0.25; // cúi đọc sách
    openBook(npc, 0.78, 0.26, 0.35);
    return add(npc, st.x, 0, st.z, SOFA_R);
  });
  const standingReader = kit.createCartoonPersonNPC(THREE, ctx, {
    shirtColor: 0x0d47a1,
    collarColor: 0xdc2626,
    pantsColor: 0x93c5fd,
    hairColor: 0x111827,
    rightArmRot: [-0.85, -0.2, 0],
    leftArmRot: [-0.85, 0.2, 0],
  });
  openBook(standingReader, 1.05, 0.24, 0.4);
  add(standingReader, 4.15, 0, 1.15, Math.PI * 0.35);
  colliders.push({ x: 4.15, z: 1.15, w: 0.5, d: 0.5 });

  // 7. Khu phía sau: cột tròn bê tông, tủ gỗ 2 cánh, cửa kính đôi treo 6 quạt giấy đỏ + biển EXIT,
  //    chậu cây, bàn chữ L gỗ sáng (hộc tủ, balo, khay hồ sơ, sách, laptop, giấy), 2 ghế lưới (pano_b_10)
  const column = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, H, 36), ctx.toon(0xbec3c9));
  kit.addOutline(THREE, ctx, column, 0x475569, 0.35);
  kit.addColumnCap(THREE, column, 1.18, H / 2 - 0.255, 36);
  add(column, 0.25, H / 2, 4.55);
  colliders.push(...kit.circleColliders(0.25, 4.55, 1.18));

  const back = kit.parts(THREE);
  back.box(0.96, 1.38, 0.52, 0xd8b48a, { pos: [-1.75, 0.69, BACK_Z - 0.5] });
  [2.72, 2.98].forEach((hx) => back.box(0.045, 1.68, 0.045, 0xd4a373, { pos: [hx, 1.12, 4.6] }));
  back.box(4.55, 0.045, 0.82, 0xe5d3b8, { pos: [-1.12, 0.74, 1.75] });
  back.box(4.45, 0.68, 0.04, 0xdcc7a8, { pos: [-1.12, 0.36, 1.42] });
  back.box(0.46, 0.56, 0.52, 0xf8fafc, { pos: [-0.65, 0.28, 1.82] });
  back.box(0.32, 0.38, 0.22, 0x1d4ed8, { pos: [-0.15, 0.2, 1.82] });
  back.box(0.85, 0.045, 2.15, 0xe5d3b8, { pos: [0.95, 0.74, 2.75] });
  back.box(0.82, 0.72, 0.45, 0xdcc7a8, { pos: [1.12, 0.36, 1.62] });
  back.box(0.32, 0.22, 0.26, 0x1e3a8a, { pos: [0.95, 0.87, 1.78] });
  back.box(0.22, 0.04, 0.28, 0xf8fafc, { pos: [0.25, 0.78, 1.72] });
  back.box(0.26, 0.22, 0.34, 0x111827, { pos: [0.92, 0.86, 2.85] });
  back.box(0.28, 0.16, 0.32, 0xffffff, { pos: [0.98, 0.84, 3.32] });
  [
    { x: 0.18, z: 2.85, rotY: -Math.PI / 2 },
    { x: -1.45, z: 2.32, rotY: 0 },
  ].forEach((c) => {
    back.pushTRS([c.x, 0, c.z], [0, c.rotY, 0]);
    addMeshOfficeChair(back);
    back.pop();
  });
  group.add(back.mesh(ctx));
  add(kit.box(THREE, ctx, 2.35, 2.75, 0.06, 0xe0f2fe, { transparent: true, opacity: 0.28, outlineOpacity: 0.3 }), 2.85, 1.375, 4.65);
  const backExit = new THREE.Mesh(
    new THREE.PlaneGeometry(0.48, 0.18),
    ctx.toon(ctx.palette.white, { map: kit.createDoorSignTexture(THREE, ctx, 'EXIT', 'LỐI THOÁT', '#16a34a') }),
  );
  add(backExit, 2.85, 3.02, 4.6, Math.PI);
  add(kit.createLushPottedPlant(THREE, ctx, 0.95), 1.72, 0, 3.85);
  colliders.push(
    { x: -1.75, z: BACK_Z - 0.5, w: 0.96, d: 0.52 },
    { x: 2.85, z: 4.65, w: 2.35, d: 0.1 },
    { x: 1.72, z: 3.85, w: 0.7, d: 0.7 },
    { x: -1.12, z: 1.75, w: 4.55, d: 0.82 },
    { x: 0.95, z: 2.75, w: 0.85, d: 2.15 },
    { x: 1.12, z: 1.62, w: 0.82, d: 0.45 },
    { x: 0.25, z: 2.85, w: 0.6, d: 0.6 },
    { x: -1.45, z: 2.32, w: 0.55, d: 0.55 },
  );

  // 6 quạt giấy đỏ tròn treo trên cửa kính sau (InstancedMesh, đung đưa trong update)
  const FANS = [2.05, 2.35, 2.68, 3.02, 3.32, 3.58];
  const fans = new THREE.InstancedMesh(new THREE.CylinderGeometry(1, 1, 0.02, 20), ctx.toon(0xdc2626), FANS.length);
  const fanPos = new THREE.Vector3();
  const fanQ = new THREE.Quaternion();
  const fanE = new THREE.Euler();
  const fanS = new THREE.Vector3();
  const placeFans = (t) => {
    FANS.forEach((fx, idx) => {
      const rad = idx === 2 || idx === 3 ? 0.16 : 0.11;
      fanPos.set(fx, 2.62 - (idx % 2) * 0.06, 4.58);
      fanQ.setFromEuler(fanE.set(Math.PI / 2, 0, Math.sin(t * 2.2 + idx * 0.7) * 0.08));
      fanS.set(rad, 1, rad);
      fans.setMatrixAt(idx, m4.compose(fanPos, fanQ, fanS));
    });
    fans.instanceMatrix.needsUpdate = true;
  };
  placeFans(0);
  group.add(fans);

  const lDeskStudent = kit.createCartoonPersonNPC(THREE, ctx, {
    shirtColor: 0xf8fafc,
    collarColor: 0x0d47a1,
    pantsColor: 0x0f172a,
    hairColor: 0x111827,
    rightArmRot: [-0.85, 0, 0],
    leftArmRot: [-0.85, 0, 0],
    merge: true,
  });
  lDeskStudent.scale.set(0.98, 0.86, 0.98);
  add(lDeskStudent, 0.32, 0, 2.85, Math.PI / 2);

  // Chuyển động tự chạy: các bạn đọc sách / tra cứu quay đầu, quạt giấy đỏ đung đưa
  const update = (dt, t) => {
    searchStudent.userData.headGroup.rotation.y = Math.sin(t * 1.8) * 0.12;
    readers[0].userData.headGroup.rotation.y = Math.sin(t * 1.4) * 0.08;
    readers[1].userData.headGroup.rotation.y = Math.cos(t * 1.5) * 0.08;
    standingReader.userData.headGroup.rotation.y = Math.sin(t * 1.3) * 0.1;
    placeFans(t);
  };

  return { group, colliders, update };
}

// Ghi chú: giữ sàn gạch kem + nẹp điện chữ L, trần kem với 16 đèn LED, 4 miệng gió, nắp thăm trần, Wi-Fi
// AP; 14 khoang kệ sách gỗ sồi 6 tầng (3 trước, 4 cong phải, 4 trái, 2 sau, 1 hẹp cạnh cửa), nhãn MAKE,
// bảng hướng dẫn; bàn tra cứu OPAC (màn hình, giấy dán "Search", PC, bàn phím, 3 ghế Eames, bạn nam); sofa
// xanh ngọc + 2 bạn nữ đọc sách, bàn đá, ghế bành, bạn nam đứng đọc; cột bê tông, tủ gỗ 2 cánh, cửa kính
// đôi + 6 quạt đỏ + biển EXIT, chậu cây, bàn chữ L với đồ trên bàn, bạn nam làm việc, 2 ghế lưới.
// Đổi: tường dựng bằng kit.buildWalls (N, E là vách kính; cửa 'main' ở tường N tại chỗ cửa kính trước phải,
// khung gỗ + biển EXIT dời lên cửa, bỏ tấm kính đứng chắn lối ở z = -5.35); khoang kệ dựng bằng
// kit.addBookshelfBay, mỗi dãy kệ dùng chung 1 texture gáy sách (gốc mỗi tầng một texture); quạt giấy dùng
// InstancedMesh; 2 khoang kệ sau + tủ gỗ 2 cánh lùi sát tường S (gốc z = 4.65 / 4.12) để chừa lối ≥ 1.5 m
// tới góc tây nam; người không cử động gộp 1 mesh.
// Bỏ: nút bật/tắt đèn đọc sách & quạt, đổi giao diện OPAC (chế độ 1, 2, màn hình tắt) và biến trạng thái.
