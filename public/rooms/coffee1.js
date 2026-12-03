// Coffee Tầng 1 — UMT Campus Café & Student Lounge (pano_*_9). Tách từ buildCoffee1Scene() trong
// umt_3d_virtual_campus_tour_a_kh_ng_gian_3d.html, theo khuôn phòng (lib/rooms/contract.js).
import * as kit from './_lib/umt-kit.js';

// Tường phải gỗ trắng của bản gốc đứng ở x = 7.2 (phòng rộng tới 9.5): giữ làm vách trong, chừa lối qua cổng
// vòm gỗ; phía sau là tiền sảnh nhỏ dẫn tới cửa 'main' ở tường E.
const PX = 7.2; // tâm vách trong
const PT = 0.26; // bề dày vách trong
const PASS = [1.325, 3.525]; // lối qua cổng vòm (z), giữa hai trụ cong gỗ
const ORIG_W = 19.0;
const ORIG_L = 17.6;

export const meta = {
  id: 'coffee1',
  name: 'Coffee Tầng 1',
  floor: 1,
  size: { w: 19.0, d: 17.6, h: 5.0 },
  doors: [
    // qua cổng vòm gỗ "Lối thông sang Sảnh Tầng 1 & ONE UMT HUB" (pano_r_9)
    { id: 'main', wall: 'E', offset: 2.45, width: 2.0, height: 2.6 },
  ],
  frames: [
    { id: 'f1', wall: 'S', offset: 8.3, y: 1.8, w: 1.4, h: 1.0 },
    { id: 'f2', wall: 'S', offset: 6.4, y: 1.8, w: 1.4, h: 1.0 },
    { id: 'f3', wall: 'S', offset: 4.5, y: 1.8, w: 1.4, h: 1.0 },
    { id: 'f4', wall: 'S', offset: 1.55, y: 1.8, w: 1.0, h: 1.0 },
    { id: 'f5', wall: 'S', offset: -4.6, y: 1.8, w: 1.4, h: 1.0 },
    { id: 'f6', wall: 'S', offset: -6.3, y: 1.8, w: 0.9, h: 1.0 },
    { id: 'tv-menu', kind: 'standee', x: -5.625, y: 2.18, z: -0.45, rot: -90, w: 1.05, h: 0.58, standX: -1.0, standZ: 0.75 },
    { id: 'art-campus', kind: 'standee', x: 1.25, y: 2.35, z: 8.6, rot: 180, w: 3.85, h: 2.65, standX: -0.55, standZ: 2.15 },
  ],
  spawn: { x: -0.3, z: 0.2, facing: 'N' },
  points: [
    {
      id: 'cf-curved-bar',
      title: 'Quầy Bar Coffee Gỗ Sồi Cong, Viền Đồng & Vòm Gỗ Kịch Trần',
      tag: 'Quầy Pha Chế Trung Tâm',
      desc: 'Quầy pha chế thiết kế uốn cong mềm mại ốp gỗ sồi sọc đứng, mặt quầy viền đồng ánh kim ấm áp kết hợp đèn LED hắt chân quầy và thanh gác chân bằng đồng chạy dọc theo đường cong. Phía trên là khối vòm trụ gỗ khổng lồ cao kịch trần đồng bộ. Bên trong quầy có 2 Barista mặc áo polo UMT đang pha chế và trao ly nước cam cho bạn nam sinh viên mặc áo UMT xanh.',
      specs: [
        { label: 'Kiến trúc quầy', value: 'Gỗ sồi uốn cong + Viền đồng LED' },
        { label: 'Trang bị', value: 'Máy POS, Máy pha Cafe & TV Menu' },
      ],
      x: -3.65, y: 1.55, z: 0.85, standX: -1.0, standZ: 0.75,
    },
    {
      id: 'cf-student-tables',
      title: 'Khu Bàn Tròn Đá Trắng & Ghế Nhựa Đục Lỗ Đa Sắc (Vàng - Xanh - Cam)',
      tag: 'Khu Sinh Viên Ngồi Học & Trò Chuyện',
      desc: 'Không gian mở ngập tràn ánh sáng tự nhiên với hàng loạt bàn tròn mặt đá cẩm thạch trắng chân trụ đen, kết hợp những chiếc ghế nhựa đục lỗ rực rỡ sắc màu: Vàng tươi, Xanh cốm (Lime), Cam đỏ và Xanh biển. Ngay bàn đầu tiên là hai bạn nam sinh viên (một bạn mặc áo trắng số "87" và một bạn áo thun trắng) đang ngồi thưởng thức trà đào/cà phê đá.',
      specs: [
        { label: 'Bàn ghế', value: 'Bàn đá tròn + Ghế Vàng/Xanh/Cam' },
        { label: 'Không khí', value: 'Sinh viên học nhóm & Thư giãn' },
      ],
      x: -0.35, y: 1.25, z: -2.55, standX: -0.25, standZ: -0.55,
    },
    {
      id: 'cf-lounge-sofas',
      title: 'Khu Sofa Da Xám, Đèn Trụ Gỗ Tròn Khổng Lồ & Tranh Toàn Cảnh UMT',
      tag: 'Khu Lounge Thư Giãn Phía Sau',
      desc: 'Khu vực sofa thư giãn gồm các băng ghế sofa nệm da màu xám ghi kết hợp tựa lưng vải bố kem, đặt quanh bàn trà gỗ vuông có chậu cây xanh nhỏ. Ngay phía trên treo lơ lửng khối Đèn Trụ Gỗ Tròn khổng lồ với mặt đáy phát sáng trắng dịu mắt. Trên tường xám phía sau là bức tranh quy hoạch tổng thể khuôn viên Đại học UMT xanh mát và vách lam sọc đứng.',
      specs: [
        { label: 'Đèn điểm nhấn', value: 'Trụ đèn gỗ treo trần Ø2.2m' },
        { label: 'Nghệ thuật tường', value: 'Đại cảnh Kiến trúc Xanh UMT' },
      ],
      x: -0.95, y: 1.35, z: 4.45, standX: -0.55, standZ: 2.15,
    },
    {
      id: 'cf-ring-chandelier',
      title: 'Đèn Vòng Lụa Đồng Treo Trần, Cột Bê Tông & Cửa Sổ Lam Gỗ',
      tag: 'Kiến Trúc Trần & Tường Phải',
      desc: 'Trên hệ trần phẳng sáng cao 5.0m là dải đèn vòng tròn (Ring Chandelier) mạ đồng phát sáng uốn lượn mềm mại quanh hai cột trụ bê tông xám lớn, kết hợp hệ đèn LED âm trần đồng bộ. Phía tường bên phải ốp gỗ trắng ngang và hệ cửa sổ rèm sáo gỗ nhìn thẳng vào trung tâm ONE UMT HUB.',
      specs: [
        { label: 'Chiếu sáng trần', value: 'Vòng LED Đồng + Đèn LED Âm Trần' },
        { label: 'Kết nối nhìn xuyên', value: 'Cửa sổ rèm gỗ sang ONE UMT HUB' },
      ],
      x: 1.25, y: 3.85, z: -1.5, standX: 0.45, standZ: 0.2,
    },
    {
      id: 'cf-hub-portal',
      title: 'Cổng Vòm Ốp Gỗ Chữ Nổi 3D & Lối Thông Sang Sảnh ONE UMT HUB',
      tag: 'Lối Đi Liên Thông Nội Khu',
      desc: 'Cổng kết nối từ khu vực Coffee Tầng 1 sang Sảnh Tầng 1 và ONE UMT HUB được ốp gỗ nâu ấm áp với chữ nổi 3D trắng khổng lồ ở vách cong và hệ vách lam gỗ ngang hai bên cửa kính. Kế bên trên sàn đá Terrazzo xám bo cong là đôn ghế tròn nơi bạn nam sinh viên mặc áo hoodie đen đang ngồi lướt điện thoại.',
      specs: [
        { label: 'Thiết kế cổng', value: 'Vòm gỗ nâu + Chữ 3D nổi + Lam gỗ' },
        { label: 'Liên thông', value: 'Dẫn sang Sảnh Tầng 1 & ONE HUB' },
      ],
      x: 6.2, y: 1.65, z: 1.55, standX: 3.2, standZ: 1.25,
    },
  ],
  // Chữ vẽ trong phòng, admin sửa ở "Sửa phòng" > Nội dung (ctx.text)
  texts: {
    'menu.title': { label: 'TV menu quầy bar – tiêu đề', default: 'CAMPUS MENU', maxLength: 30 },
    'menu.1': { label: 'TV menu quầy bar – dòng 1', default: '1. Espresso / Americano Đá ........ 25.000đ', maxLength: 60 },
    'menu.2': { label: 'TV menu quầy bar – dòng 2', default: '2. Trà Đào Cam Sả UMT ............. 32.000đ', maxLength: 60 },
    'menu.3': { label: 'TV menu quầy bar – dòng 3', default: '3. Bạc Xỉu Hạt Dẻ Nướng ........... 29.000đ', maxLength: 60 },
    'menu.4': { label: 'TV menu quầy bar – dòng 4', default: '4. Matcha Latte Kem Phô Mai ....... 35.000đ', maxLength: 60 },
  },
  displayZones: {
    'tv-menu': {
      label: 'Màn hình TV Menu quầy bar',
      textKeys: [],
      pointId: 'cf-curved-bar',
    },
    'art-campus': {
      label: 'Tranh đại cảnh khuôn viên UMT',
      textKeys: [],
      pointId: 'cf-lounge-sofas',
      attachedWall: 'S',
    },
  },
};

// ------------------------------------------------------------------ texture riêng của phòng

// Gạch kem lát chéo (createDiagonalCreamTileTexture)
function createDiagonalCreamTileTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(512, 512);
  const g = canvas.getContext('2d');
  g.fillStyle = '#e7dfd3';
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#c7bdb0';
  g.lineWidth = 3;
  for (let i = -512; i <= 1024; i += 128) {
    g.beginPath();
    g.moveTo(i, 0);
    g.lineTo(i + 512, 512);
    g.stroke();
    g.beginPath();
    g.moveTo(i, 512);
    g.lineTo(i + 512, 0);
    g.stroke();
  }
  return kit.canvasTexture(THREE, canvas, [6, 6]);
}

// Lam gỗ sồi sọc đứng (createVerticalOakSlatsTexture)
function createVerticalOakSlatsTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(512, 256);
  const g = canvas.getContext('2d');
  g.fillStyle = '#c89d66';
  g.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 16) {
    g.fillStyle = (x / 16) % 2 === 0 ? '#d4a972' : '#bc8f58';
    g.fillRect(x, 0, 14, 256);
    g.fillStyle = '#78350f';
    g.fillRect(x + 14, 0, 2, 256);
  }
  return kit.canvasTexture(THREE, canvas, [4, 1]);
}

// Vách tiêu âm sọc xám trắng (createFlutedGreyWhiteWallTexture)
function createFlutedGreyWhiteWallTexture(THREE, ctx, repeatX = 3) {
  const canvas = ctx.createCanvas(512, 256);
  const g = canvas.getContext('2d');
  for (let x = 0; x < 512; x += 16) {
    g.fillStyle = (x / 16) % 2 === 0 ? '#f1f5f9' : '#64748b';
    g.fillRect(x, 0, 8, 256);
    g.fillStyle = '#94a3b8';
    g.fillRect(x + 8, 0, 8, 256);
  }
  return kit.canvasTexture(THREE, canvas, [repeatX, 1]);
}

// Tranh toàn cảnh khuôn viên UMT (drawCoffeeWallAndMenuArt, chế độ 0)
function createCampusArtTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(1024, 680);
  const g = canvas.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 360);
  sky.addColorStop(0, ctx.palette.cyan);
  sky.addColorStop(1, '#e0f2fe');
  g.fillStyle = sky;
  g.fillRect(0, 0, 1024, 360);
  g.fillStyle = '#15803d';
  g.fillRect(0, 340, 1024, 340);
  kit.drawRoundedRect(g, 420, 140, 310, 240, 12, '#f8fafc', ctx.palette.navy, 4);
  g.fillStyle = ctx.palette.navy;
  for (let wy = 175; wy < 350; wy += 32) g.fillRect(440, wy, 270, 16);
  kit.drawOfficialUMTLogo(g, ctx.palette, 515, 118, 125, false);
  return kit.canvasTexture(THREE, canvas);
}

// Màn hình TV menu quầy bar (drawCoffeeWallAndMenuArt)
function createMenuTvTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(512, 288);
  const g = canvas.getContext('2d');
  g.fillStyle = ctx.palette.navy;
  g.fillRect(0, 0, 512, 288);
  kit.drawOfficialUMTLogo(g, ctx.palette, 110, 42, 130, true);
  g.fillStyle = ctx.palette.cyan;
  g.font = '800 22px "Plus Jakarta Sans", sans-serif';
  g.textAlign = 'right';
  ctx.fitText(g, ctx.text('menu.title'), 485, 48, { maxWidth: 290 });
  const items = [1, 2, 3, 4].map((n) => ctx.text(`menu.${n}`));
  g.textAlign = 'center';
  g.fillStyle = '#ffffff';
  g.font = '700 18px "Plus Jakarta Sans", sans-serif';
  items.forEach((line, idx) => ctx.fitText(g, line, 256, 108 + idx * 42, { maxWidth: 490 }));
  return kit.canvasTexture(THREE, canvas);
}

// ------------------------------------------------------------------ đồ vật riêng (thêm vào khối gộp)

// Ghế nhựa đục lỗ nhiều màu (createColorfulCafeChair), lưng ở -Z
function addCafeChair(p, color) {
  p.box(0.44, 0.04, 0.43, color, { pos: [0, 0.44, 0] });
  p.box(0.44, 0.39, 0.038, color, { pos: [0, 0.66, -0.19], rot: [-0.1, 0, 0] });
  [[-0.19, -0.18], [0.19, -0.18], [-0.19, 0.18], [0.19, 0.18]].forEach(([lx, lz]) =>
    p.cyl(0.016, 0.012, 0.44, 6, color, { pos: [lx, 0.22, lz] }),
  );
}

// Ly cà phê đá nắp vòm + ống hút (createIcedCoffeeCup); nắp vòm vẽ đục (bỏ trong suốt)
function addIcedCup(THREE, p, liquid = 0x7c2d12, straw = 0x22c55e) {
  p.cyl(0.042, 0.032, 0.13, 10, liquid, { pos: [0, 0.065, 0] });
  p.add(new THREE.SphereGeometry(0.042, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0xf8fafc, { pos: [0, 0.13, 0] });
  p.cyl(0.005, 0.005, 0.18, 4, straw, { pos: [0.01, 0.11, 0], rot: [0, 0, -0.18] });
}

// Băng sofa da xám + tựa vải kem (createModularLoungeSofa), tựa lưng ở -X
function addLoungeSofa(p, len) {
  p.box(0.92, 0.07, len, 0x9a6b3b, { pos: [0, 0.035, 0] });
  p.box(0.9, 0.34, len - 0.02, 0x8c887f, { pos: [0, 0.24, 0] });
  p.box(0.28, 0.32, len - 0.04, 0xd6cfc2, { pos: [-0.3, 0.52, 0] });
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
  const glow = (color) => new THREE.MeshBasicMaterial({ color }); // đèn tự phát sáng
  const parts = () => kit.parts(THREE);
  const glowWhite = parts();

  // 1. Sàn gạch kem lát chéo + mảng terrazzo xám bo cong phía phải
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), ctx.mat('floorPolished', { map: createDiagonalCreamTileTexture(THREE, ctx) }));
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);
  const terrazzo = new THREE.Mesh(new THREE.CircleGeometry(4.6, 36), ctx.toon(0xbec3c9));
  terrazzo.rotation.x = -Math.PI / 2;
  add(terrazzo, 4.8, 0.008, -1.2);

  // 2. Trần phẳng đồng bộ + lưới đèn LED âm trần
  group.add(kit.createCeiling(THREE, ctx, W, L, H));

  // 3. Tường: N, W là vách kính thông tầng (đố nhôm đen), S là tường lam sọc + tường xám, E gỗ trắng
  const isOpen = (w) => meta.walls?.[w]?.kind === 'open';
  const isGlass = (w) => {
    const kind = meta.walls?.[w]?.kind;
    return kind ? kind === 'glass' : w === 'N' || w === 'W';
  };
  const isSolid = (w) => !isOpen(w) && !isGlass(w);
  group.add(
    kit.buildWalls(THREE, ctx, meta, { color: 0xe7e2d8, glassWalls: ['N', 'W'], mullionColor: '#1e293b', mullionStep: 2.5 }).group,
  );
  const hasFrame = (id) => (meta.frames || []).some((f) => f.id === id);
  group.add(kit.buildFrames(THREE, ctx, { ...meta, frames: meta.frames.filter((f) => !meta.displayZones?.[f.id]) }));
  const rails = parts();
  [1.8, 3.6].forEach((gy) => {
    if (isGlass('N')) rails.box(W, 0.07, 0.14, 0x1e293b, { pos: [0, gy, -L / 2] });
    if (isGlass('S')) rails.box(W, 0.07, 0.14, 0x1e293b, { pos: [0, gy, L / 2] });
    if (isGlass('W')) rails.box(0.14, 0.07, L, 0x1e293b, { pos: [-W / 2, gy, 0] });
    if (isGlass('E')) rails.box(0.14, 0.07, L, 0x1e293b, { pos: [W / 2, gy, 0] });
  });
  if (!rails.empty) group.add(rails.mesh(ctx, { outline: false }));

  const inS = L / 2 - 0.104;
  if (isSolid('S')) {
    const fluted = new THREE.Mesh(new THREE.PlaneGeometry(7.9, H), ctx.toon('#ffffff', { map: createFlutedGreyWhiteWallTexture(THREE, ctx, 4) }));
    add(fluted, -5.45, H / 2, inS, Math.PI);
    const backWall = parts();
    backWall.box(6.1, H, 0.008, 0x787c82, { pos: [1.55, H / 2, inS] }); // tường xám treo tranh
    backWall.box(0.95, 2.15, 0.06, 0x0f172a, { pos: [-2.95, 1.08, inS - 0.03] }); // cửa phục vụ khung tối
    group.add(backWall.mesh(ctx, { outline: false }));
  }
  if (!isOpen('S')) {
    if (hasFrame('art-campus')) {
      add(kit.box(THREE, ctx, 3.85, 2.65, 0.06, 0x1e293b), 1.25, 2.35, inS - 0.036);
      const artPlate = new THREE.Mesh(
        new THREE.PlaneGeometry(3.85, 2.65),
        new THREE.MeshBasicMaterial({ map: createCampusArtTexture(THREE, ctx) }),
      );
      artPlate.name = 'frame:art-campus';
      artPlate.userData.keepWhenEmpty = true;
      add(artPlate, 1.25, 2.35, L / 2 - 0.175, Math.PI);
    } else if (isSolid('S')) {
      add(kit.box(THREE, ctx, 3.85, 2.65, 0.06, 0xffffff, { map: createCampusArtTexture(THREE, ctx) }), 1.25, 2.35, inS - 0.04);
    }
  }

  // Vách trong gỗ trắng ở x = 7.2 (tường phải bản gốc) có lối qua cổng vòm; tiền sảnh tới cửa 'main'
  const [pa, pb] = PASS;
  const vx0 = PX + PT / 2;
  const vx1 = ORIG_W / 2 - 0.1;
  if (isSolid('E')) {
    const inner = parts();
    const zN = -ORIG_L / 2 + 0.1;
    const zS = ORIG_L / 2 - 0.1;
    inner.box(PT, H, pa - zN, 0xe7e2d8, { pos: [PX, H / 2, (zN + pa) / 2] });
    inner.box(PT, H, zS - pb, 0xe7e2d8, { pos: [PX, H / 2, (pb + zS) / 2] });
    inner.box(PT, H - 2.6, pb - pa, 0xe7e2d8, { pos: [PX, 2.6 + (H - 2.6) / 2, (pa + pb) / 2] });
    [pa, pb].forEach((vz) => inner.box(vx1 - vx0, H, 0.12, 0xd6cfc2, { pos: [(vx0 + vx1) / 2, H / 2, vz] }));
    group.add(inner.mesh(ctx, { outlineOpacity: 0.25 }));
    colliders.push(
      { x: PX, z: (zN + pa) / 2, w: PT, d: pa - zN },
      { x: PX, z: (pb + zS) / 2, w: PT, d: zS - pb },
      { x: (vx0 + vx1) / 2, z: pa, w: vx1 - vx0, d: 0.12 },
      { x: (vx0 + vx1) / 2, z: pb, w: vx1 - vx0, d: 0.12 },
    );
  }

  // 4. Hai cột bê tông tròn lớn
  const concrete = parts();
  [
    [-1.65, -4.65],
    [2.35, -1.15],
  ].forEach(([cx, cz]) => {
    concrete.cyl(0.68, 0.68, H, 32, 0xc2c6cc, { pos: [cx, H / 2, cz] });
    concrete.cyl(0.675, 0.675, 0.006, 32, 0xc2c6cc, { pos: [cx, H - 0.255, cz] });
    colliders.push(...kit.circleColliders(cx, cz, 0.68));
  });
  group.add(concrete.mesh(ctx, { outlineColor: 0x475569, outlineOpacity: 0.35 }));

  // 5. Đèn vòng đồng treo trần (elip) + lõi sáng
  const copper = 0xb45309;
  const ring = parts();
  ring.add(new THREE.TorusGeometry(3.4, 0.09, 10, 48), copper, { pos: [1.25, H - 1.35, -2.4], rot: [Math.PI / 2, 0, 0], scale: [1, 1.45, 1] });
  group.add(ring.mesh(ctx, { outline: false }));
  glowWhite.add(new THREE.TorusGeometry(3.32, 0.055, 8, 48), 0xffffff, { pos: [1.25, H - 1.35, -2.4], rot: [Math.PI / 2, 0, 0], scale: [1, 1.45, 1] });

  // 6. Quầy bar gỗ sồi cong chữ C (mở về phía tường trong quầy), mặt quầy viền đồng, LED chân quầy,
  //    thanh gác chân đồng, vòm trụ gỗ kịch trần phía trên
  const oakTex = createVerticalOakSlatsTexture(THREE, ctx);
  const BC = { x: -5.2, z: 0.85 };
  const BR = 3.25;
  const T0 = -Math.PI * 0.15; // thetaStart (CylinderGeometry)
  const TL = Math.PI * 1.25; // thetaLength
  const oakMat = ctx.toon('#ffffff', { map: oakTex, side: THREE.DoubleSide });
  const barBase = new THREE.Mesh(new THREE.CylinderGeometry(BR, BR, 1.02, 36, 1, true, T0, TL), oakMat);
  kit.addOutline(THREE, ctx, barBase, 0x78350f, 0.35);
  add(barBase, BC.x, 0.51, BC.z);
  // góc φ (x = cos φ, z = sin φ) của cung quầy: φ = π/2 − θ  →  φ từ -0.6π tới 0.65π
  const PH0 = Math.PI / 2 - (T0 + TL);
  const bar = parts();
  bar.add(new THREE.RingGeometry(BR - 0.55, BR + 0.14, 36, 1, -(PH0 + TL), TL), copper, {
    pos: [BC.x, 1.09, BC.z],
    rot: [-Math.PI / 2, 0, 0],
  });
  bar.add(new THREE.CylinderGeometry(BR + 0.14, BR + 0.14, 0.08, 36, 1, true, T0, TL), copper, { pos: [BC.x, 1.05, BC.z] });
  bar.pushTRS([BC.x, 0.12, BC.z], [0, -PH0, 0]);
  bar.add(new THREE.TorusGeometry(BR + 0.18, 0.028, 6, 36, TL), copper, { rot: [Math.PI / 2, 0, 0] });
  bar.pop();
  bar.cyl(BR + 0.16, BR + 0.16, 0.12, 36, copper, { pos: [BC.x, H - 2.74, BC.z] }); // viền đồng vòm gỗ
  group.add(bar.mesh(ctx, { outline: false }));
  const barGlow = new THREE.Mesh(new THREE.CylinderGeometry(BR + 0.03, BR + 0.03, 0.05, 36, 1, true, T0, TL), glow(0xfde047));
  add(barGlow, BC.x, 0.98, BC.z);
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(BR + 0.12, BR + 0.12, 2.75, 40), oakMat);
  kit.addOutline(THREE, ctx, canopy, 0x78350f, 0.35);
  kit.addColumnCap(THREE, canopy, BR + 0.12, 1.375 - 0.255, 40);
  add(canopy, BC.x, H - 1.375, BC.z);
  glowWhite.cyl(BR + 0.08, BR + 0.08, 0.04, 36, 0xffffff, { pos: [BC.x, H - 2.79, BC.z] });
  // vật cản: 8 đoạn thẳng nối dọc cung quầy
  const SEG = 8;
  for (let i = 0; i < SEG; i++) {
    const ph = PH0 + ((i + 0.5) / SEG) * TL;
    const chord = 2 * 3.17 * Math.sin(TL / SEG / 2);
    colliders.push(kit.rotCollider(BC.x + 3.17 * Math.cos(ph), BC.z + 3.17 * Math.sin(ph), chord + 0.12, 0.6, -(ph + Math.PI / 2)));
  }

  // Trong quầy: vách xám, tủ lạnh inox, TV menu; trên quầy: máy POS, QR hồng, hộp khăn giấy đỏ, máy espresso
  const barStuff = parts();
  barStuff.box(0.35, 2.65, 3.8, 0x94a3b8, { pos: [-5.85, 1.325, 1.15] });
  barStuff.box(0.75, 2.1, 0.85, 0xcbd5e1, { pos: [-5.35, 1.05, 0.15] });
  barStuff.box(0.28, 0.26, 0.36, 0x0f172a, { pos: [-2.35, 1.22, 0.55] });
  barStuff.box(0.04, 0.18, 0.12, 0xec4899, { pos: [-2.32, 1.18, 0.15] });
  barStuff.box(0.18, 0.14, 0.26, 0xdc2626, { pos: [-2.45, 1.16, -0.15] });
  barStuff.box(0.42, 0.38, 0.52, 0x1e293b, { pos: [-3.45, 1.28, -1.65] });
  barStuff.pushTRS([-2.05, 1.12, 0.85]);
  addIcedCup(THREE, barStuff, 0xf97316, 0xf8fafc); // ly nước cam trao cho bạn sinh viên
  barStuff.pop();
  group.add(barStuff.mesh(ctx));
  if (hasFrame('tv-menu')) {
    add(kit.box(THREE, ctx, 0.06, 0.58, 1.05, 0x0f172a), -5.66, 2.18, -0.45);
    const tvPlate = new THREE.Mesh(
      new THREE.PlaneGeometry(1.05, 0.58),
      new THREE.MeshBasicMaterial({ map: createMenuTvTexture(THREE, ctx) }),
    );
    tvPlate.name = 'frame:tv-menu';
    tvPlate.userData.keepWhenEmpty = true;
    add(tvPlate, -5.625, 2.18, -0.45, Math.PI / 2);
  } else {
    add(kit.box(THREE, ctx, 0.06, 0.58, 1.05, 0x0f172a, { map: createMenuTvTexture(THREE, ctx) }), -5.66, 2.18, -0.45);
  }
  colliders.push({ x: -5.85, z: 1.15, w: 0.35, d: 3.8 }, { x: -5.35, z: 0.15, w: 0.75, d: 0.85 });

  const barista1 = kit.createCartoonPersonNPC(THREE, ctx, {
    shirtColor: 0x0f172a,
    collarColor: 0xdc2626,
    pantsColor: 0x1e293b,
    longHair: true,
    glasses: true,
    leftArmRot: [-0.85, -0.2, 0],
  });
  add(barista1, -2.95, 0, 0.82, Math.PI / 2);
  const people = [
    [{ shirtColor: 0x0d47a1, collarColor: 0xdc2626, pantsColor: 0x0f172a, longHair: true }, -4.35, -1.35, Math.PI * 0.75],
    [
      { shirtColor: 0x0d47a1, collarColor: 0xdc2626, pantsColor: 0xf5f5f4, hairColor: 0x78350f, glasses: true, rightArmRot: [-0.95, 0.15, 0] },
      -1.68, 0.92, -Math.PI / 2,
    ],
    [{ shirtColor: 0xf8fafc, collarColor: 0xe2e8f0, pantsColor: 0x1e293b, hairColor: 0x451a03, longHair: true }, -1.95, 2.25, -Math.PI * 0.65],
  ];
  for (const [opts, x, z, ry] of people) add(kit.createCartoonPersonNPC(THREE, ctx, { ...opts, merge: true }), x, 0, z, ry);
  [
    [-2.95, 0.82],
    [-4.35, -1.35],
    [-1.68, 0.92],
    [-1.95, 2.25],
  ].forEach(([x, z]) => colliders.push({ x, z, w: 0.5, d: 0.5 }));

  // 7. Khu lounge phía sau: đèn trụ gỗ treo trần, 3 băng sofa, bàn trà vuông + chậu cây nhỏ (pano_b_9)
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.18, 1.18, 2.35, 36), oakMat);
  kit.addOutline(THREE, ctx, drum, 0x78350f, 0.35);
  kit.addColumnCap(THREE, drum, 1.18, 1.175 - 0.255, 36);
  add(drum, -1.25, H - 1.175, 3.55);
  glowWhite.cyl(1.14, 1.14, 0.05, 32, 0xffffff, { pos: [-1.25, H - 2.36, 3.55] });

  const lounge = parts();
  [
    [-1.35, 3.35, Math.PI, 2.45],
    [1.15, 3.35, 0, 2.35],
    [-0.35, 5.45, -Math.PI / 2, 1.18],
  ].forEach(([x, z, ry, len]) => {
    lounge.pushTRS([x, 0, z], [0, ry, 0]);
    addLoungeSofa(lounge, len);
    lounge.pop();
  });
  lounge.box(0.76, 0.04, 0.76, 0xd4a373, { pos: [-0.1, 0.38, 3.65] });
  [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]].forEach(([lx, lz]) =>
    lounge.box(0.045, 0.38, 0.045, 0x64748b, { pos: [-0.1 + lx, 0.19, 3.65 + lz] }),
  );
  group.add(lounge.mesh(ctx));
  add(kit.createLushPottedPlant(THREE, ctx, 0.42), -0.1, 0.4, 3.65);
  colliders.push(
    { x: -1.35, z: 3.35, w: 0.92, d: 2.45 },
    { x: 1.15, z: 3.35, w: 0.92, d: 2.35 },
    { x: -0.35, z: 5.45, w: 1.18, d: 0.92 },
    { x: -0.1, z: 3.65, w: 0.76, d: 0.76 },
  );

  // Standee "YOU MAKE TOMORROW" cạnh hành lang kính phía sau (pano_b_9)
  add(kit.box(THREE, ctx, 0.62, 1.58, 0.05, 0x1d4ed8, { outlineColor: 0xef4444 }), 4.85, 0.79, 6.85);
  colliders.push({ x: 4.85, z: 6.85, w: 0.7, d: 0.3 });

  // 8. Khu bàn tròn đá trắng phía trước: 4 ghế màu mỗi bàn, ly cà phê đá, sinh viên (pano_f_9)
  const tables = parts();
  const cafeChairs = parts();
  const cups = parts();
  const animated = {};
  const addCluster = (tx, tz, chairColors, students = []) => {
    tables.cyl(0.48, 0.48, 0.035, 24, 0xf8fafc, { pos: [tx, 0.73, tz] });
    tables.cyl(0.04, 0.04, 0.71, 8, 0x0f172a, { pos: [tx, 0.355, tz] });
    tables.cyl(0.28, 0.28, 0.025, 16, 0x0f172a, { pos: [tx, 0.015, tz] });
    const angles = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
    chairColors.forEach((col, idx) => {
      const ang = angles[idx % 4] + 0.35;
      cafeChairs.pushTRS([tx + Math.sin(ang) * 0.68, 0, tz + Math.cos(ang) * 0.68], [0, ang + Math.PI, 0]);
      addCafeChair(cafeChairs, col);
      cafeChairs.pop();
    });
    for (const st of students) {
      cups.pushTRS([tx + (st.cupX || 0.12), 0.75, tz + (st.cupZ || 0)]);
      addIcedCup(THREE, cups, st.drinkColor || 0x7c2d12, 0x22c55e);
      cups.pop();
      const npc = kit.createCartoonPersonNPC(THREE, ctx, {
        shirtColor: st.shirt,
        collarColor: st.collar,
        pantsColor: st.pants || 0x0f172a,
        hairColor: st.hair || 0x111827,
        longHair: st.longHair || false,
        glasses: st.glasses || false,
        rightArmRot: [-0.85, -0.15, 0],
        leftArmRot: [-0.85, 0.15, 0],
        merge: !st.animKey,
      });
      npc.scale.set(0.98, 0.86, 0.98);
      add(npc, tx + st.x, 0, tz + st.z, st.rotY);
      if (st.animKey) animated[st.animKey] = npc;
    }
    colliders.push(...kit.circleColliders(tx, tz, 0.92));
  };
  addCluster(-0.35, -2.35, [0xfacc15, 0x84cc16, 0xef4444, 0xfacc15], [
    { x: -0.52, z: -0.18, rotY: Math.PI / 2, shirt: 0xf8fafc, collar: 0x1e3a8a, pants: 0x0f172a, glasses: true, cupX: -0.16, cupZ: -0.06, animKey: 'student87' },
    { x: 0.52, z: 0.18, rotY: -Math.PI / 2, shirt: 0xffffff, collar: 0xe2e8f0, pants: 0x0f172a, glasses: true, cupX: 0.16, cupZ: 0.06, animKey: 'studentOpposite' },
  ]);
  addCluster(-3.45, -3.85, [0xfacc15, 0x0284c7, 0x22c55e, 0xf97316], [
    { x: -0.52, z: 0, rotY: Math.PI / 2, shirt: 0x991b1b, collar: 0x7f1d1d, pants: 0x0f172a, hair: 0xb45309 },
    { x: 0.52, z: 0, rotY: -Math.PI / 2, shirt: 0x2563eb, collar: 0x1d4ed8, pants: 0x334155, longHair: true },
  ]);
  // bàn 3 lùi sang phải (bản gốc đặt xuyên vào cột bê tông thứ nhất)
  addCluster(-0.15, -4.35, [0xf97316, 0x84cc16, 0xfacc15, 0x0284c7], [
    { x: 0, z: -0.52, rotY: 0, shirt: 0xf1f5f9, collar: 0xcbd5e1, pants: 0x475569 },
  ]);
  addCluster(-2.65, -6.35, [0x0284c7, 0xfacc15, 0xf97316, 0x84cc16], [
    { x: -0.48, z: 0, rotY: Math.PI / 2, shirt: 0xf8fafc, collar: 0x94a3b8, longHair: true },
    { x: 0.48, z: 0, rotY: -Math.PI / 2, shirt: 0x0f172a, collar: 0x334155, longHair: true },
  ]);
  addCluster(0.85, -5.85, [0x84cc16, 0xfacc15, 0x0284c7, 0xf97316], [
    { x: -0.48, z: 0, rotY: Math.PI / 2, shirt: 0x0d47a1, collar: 0xdc2626 },
  ]);
  group.add(tables.mesh(ctx, { outlineColor: 0x94a3b8, outlineOpacity: 0.35 }));
  group.add(cafeChairs.mesh(ctx, { outlineOpacity: 0.32 }));
  group.add(cups.mesh(ctx, { outline: false }));

  // 9. Vách trong phải: cửa sổ rèm sáo gỗ nhìn sang ONE UMT HUB, băng ghế booth + sinh viên,
  //    đôn tròn + bạn hoodie đen, cổng vòm gỗ chữ nổi "O", "U" (pano_f_9, pano_r_9)
  const right = parts();
  if (isSolid('E')) {
    right.box(0.08, 2.35, 6.8, 0x1b7a9e, { pos: [PX - PT / 2 - 0.04, 1.85, -3.6] });
    for (let sy = 0.78; sy <= 2.95; sy += 0.16) right.box(0.12, 0.05, 6.8, 0xc89a62, { pos: [PX - PT / 2 - 0.08, sy, -3.6] });
  }
  right.box(0.85, 0.44, 5.8, 0x78716c, { pos: [6.45, 0.22, -3.5] });
  right.box(0.22, 0.42, 5.8, 0xa8a29e, { pos: [6.82, 0.62, -3.5] });
  right.cyl(0.68, 0.68, 0.42, 24, 0x8c8881, { pos: [5.95, 0.21, -0.35] });
  if (isSolid('E')) {
    right.box(0.95, 2.85, 0.95, 0x9a4a1a, { pos: [6.65, 1.425, 0.85] });
    right.box(0.95, 2.85, 1.25, 0x9a4a1a, { pos: [6.65, 1.425, 4.15] });
    right.box(0.95, 0.35, 3.8, 0x7c2d12, { pos: [6.65, 2.68, 2.45] });
    right.add(new THREE.TorusGeometry(0.32, 0.08, 8, 24), 0xffffff, { pos: [6.14, 2.12, 0.85], rot: [0, -Math.PI / 2, 0] });
    right.box(0.08, 0.68, 0.48, 0xffffff, { pos: [6.14, 0.88, 0.85] });
    // lam gỗ ngang hai bên lối cổng (trong tiền sảnh)
    [pa + 0.07, pb - 0.07].forEach((vz) => {
      for (let sy = 0.3; sy <= 2.5; sy += 0.22) right.box(vx1 - vx0 - 0.1, 0.06, 0.03, 0xc89a62, { pos: [(vx0 + vx1) / 2, sy, vz + (vz < 2 ? 0.02 : -0.02)] });
    });
  }
  group.add(right.mesh(ctx));
  colliders.push(
    { x: 6.51, z: -3.5, w: 1.12, d: 5.8 },
    ...kit.circleColliders(5.95, -0.35, 0.68),
  );
  if (isSolid('E')) {
    colliders.push(
      { x: 6.65, z: 0.85, w: 0.95, d: 0.95 },
      { x: 6.65, z: 4.15, w: 0.95, d: 1.25 },
    );
  }
  [-2.2, -3.4, -4.8].forEach((sz, idx) => {
    const npc = kit.createCartoonPersonNPC(THREE, ctx, {
      shirtColor: idx === 1 ? 0x0d47a1 : 0x111827,
      collarColor: idx === 1 ? 0xdc2626 : 0x1e293b,
      pantsColor: 0x0f172a,
      merge: true,
    });
    npc.scale.set(0.98, 0.86, 0.98);
    add(npc, 6.25, 0, sz, -Math.PI / 2);
  });
  const hoodie = kit.createCartoonPersonNPC(THREE, ctx, {
    shirtColor: 0x0f172a,
    collarColor: 0xf8fafc,
    pantsColor: 0x090d16,
    rightArmRot: [-0.85, -0.25, 0],
    leftArmRot: [-0.85, 0.25, 0],
  });
  hoodie.scale.set(1.0, 0.86, 1.0);
  hoodie.userData.headGroup.rotation.x = 0.28; // cúi nhìn điện thoại
  add(hoodie, 5.65, 0, -0.35, -Math.PI / 2);

  // Các mảng tự phát sáng: lõi đèn vòng, đáy vòm gỗ quầy bar, đáy đèn trụ gỗ
  group.add(new THREE.Mesh(glowWhite.geometry(), glow(0xffffff)));

  // Chuyển động tự chạy: barista trao ly nước, hai bạn bàn số 87 quay đầu trò chuyện
  const update = (dt, t) => {
    barista1.userData.leftArm.rotation.x = -0.85 + Math.sin(t * 2.2) * 0.12;
    animated.student87.userData.headGroup.rotation.y = Math.sin(t * 1.6) * 0.15;
    animated.studentOpposite.userData.headGroup.rotation.y = Math.cos(t * 1.5) * 0.15;
  };

  return { group, colliders, update };
}

// Ghi chú: giữ sàn gạch kem lát chéo + mảng terrazzo, trần thông tầng 5.4 m với 4 ray đèn + 36 bóng, trần lam
// gỗ, 2 cột bê tông, đèn vòng đồng elip, quầy bar gỗ cong (mặt đồng, LED chân quầy, thanh gác chân, vòm gỗ
// kịch trần), vách trong quầy + tủ lạnh + TV menu + đồ trên quầy, 2 barista + 2 khách, khu lounge (đèn trụ
// gỗ, 3 sofa, bàn trà + cây), tường lam sọc + tường xám với tranh toàn cảnh UMT, cửa phục vụ, standee, 5 cụm
// bàn tròn (20 ghế màu, 8 sinh viên, ly cà phê), vách kính thông tầng N + W, cửa sổ rèm gỗ, booth + 3 sinh
// viên, đôn tròn + bạn hoodie, cổng vòm gỗ chữ "O", "U".
// Đổi: tường dựng bằng kit.buildWalls (N, W kính); tường phải gốc ở x = 7.2 thành vách trong có lối qua cổng
// vòm (bỏ tấm kính chắn cổng) và tiền sảnh 2.2 m dẫn tới cửa 'main' ở tường E (x = 9.5); mặt quầy bar đổi
// từ đĩa tròn kín thành vành cung theo thân quầy (để barista đứng trong quầy); LED chân quầy, viền mặt quầy và
// thanh gác chân chỉ chạy theo cung quầy; trần lam gỗ cắt tới vách trong; mảng terrazzo bán kính 4.6 m
// (gốc 5.6 m tràn ra ngoài tường); bàn 3 dời từ (-0.85, -4.55) sang (-0.15, -4.35) vì bản gốc xuyên cột;
// người không cử động gộp 1 mesh; nắp vòm ly cà phê vẽ đục.
// Bỏ: nút bật/tắt đèn vòm, đổi tranh / TV menu và biến trạng thái; tranh chế độ 1, 2.
