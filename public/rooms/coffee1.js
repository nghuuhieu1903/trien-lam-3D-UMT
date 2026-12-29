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
  size: { w: 19.0, d: 17.6, h: 10.0 },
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

// Gạch kem lát chéo đồng bộ tông ảnh gốc 360° (createDiagonalCreamTileTexture)
function createDiagonalCreamTileTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(512, 512);
  const g = canvas.getContext('2d');
  g.fillStyle = '#efeae0';
  g.fillRect(0, 0, 512, 512);
  g.strokeStyle = '#d4cdc0';
  g.lineWidth = 2.5;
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

// Đá mài Terrazzo xám sáng điểm hạt granite mịn (đồng bộ ảnh pano_f)
function createTerrazzoTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(256, 256);
  const g = canvas.getContext('2d');
  g.fillStyle = '#c8ccd0';
  g.fillRect(0, 0, 256, 256);
  const tones = ['#eef2f6', '#b0b6bd', '#8f969e', '#dce1e6', '#6b7280'];
  let seed = 4219;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 420; i++) {
    g.fillStyle = tones[i % tones.length];
    const x = rand() * 256;
    const y = rand() * 256;
    const r = 1.2 + rand() * 2.8;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  }
  return kit.canvasTexture(THREE, canvas, [5, 5]);
}

// Lam gỗ sồi sáng sọc đứng tự nhiên (đồng bộ ảnh pano_l & pano_b)
function createVerticalOakSlatsTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(512, 256);
  const g = canvas.getContext('2d');
  g.fillStyle = '#d7be97';
  g.fillRect(0, 0, 512, 256);
  for (let x = 0; x < 512; x += 16) {
    const even = (x / 16) % 2 === 0;
    g.fillStyle = even ? '#dcc39d' : '#d2b68d';
    g.fillRect(x, 0, 14, 256);
    g.fillStyle = even ? '#d5ba92' : '#cba97e';
    g.fillRect(x + 4, 0, 3, 256);
    g.fillStyle = '#a88961';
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

// Mặt đá cẩm thạch Carrara trắng vân mây xám nhẹ (đồng bộ ảnh pano_f)
function createCarraraMarbleTexture(THREE, ctx) {
  const c = ctx.createCanvas(512, 512);
  const g = c.getContext('2d');
  g.fillStyle = '#f6f6f4';
  g.fillRect(0, 0, 512, 512);
  g.save();
  g.filter = 'blur(9px)';
  g.strokeStyle = 'rgba(100, 116, 139, 0.44)';
  g.lineWidth = 34;
  g.beginPath(); g.moveTo(30, 480); g.bezierCurveTo(170, 325, 290, 215, 470, 50); g.stroke();
  g.strokeStyle = 'rgba(71, 85, 105, 0.34)';
  g.lineWidth = 18;
  g.beginPath(); g.moveTo(105, 495); g.bezierCurveTo(210, 360, 325, 275, 485, 130); g.stroke();
  g.lineWidth = 14;
  g.beginPath(); g.moveTo(15, 250); g.bezierCurveTo(135, 200, 220, 135, 345, 25); g.stroke();
  g.restore();
  g.save();
  g.filter = 'blur(2px)';
  g.strokeStyle = 'rgba(71, 85, 105, 0.52)';
  g.lineWidth = 5;
  g.beginPath(); g.moveTo(50, 460); g.bezierCurveTo(175, 330, 285, 225, 450, 70); g.stroke();
  g.strokeStyle = 'rgba(100, 116, 139, 0.42)';
  g.lineWidth = 3.5;
  g.beginPath(); g.moveTo(160, 360); g.bezierCurveTo(240, 310, 320, 290, 425, 220); g.stroke();
  g.restore();
  return kit.canvasTexture(THREE, c, [1, 1]);
}

// Vải nỉ dệt hạt muối tiêu (dùng cho tựa băng ghế booth xám & 2 ghế đơn chữ U bọc nỉ)
function createMelangeFabricTexture(THREE, ctx, baseRgb = [138, 138, 136]) {
  const c = ctx.createCanvas(256, 256);
  const g = c.getContext('2d');
  g.fillStyle = `rgb(${baseRgb[0]},${baseRgb[1]},${baseRgb[2]})`;
  g.fillRect(0, 0, 256, 256);
  let s = 7331 + baseRgb[0] * 17;
  const rand = () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 2) {
      const d = Math.floor((rand() - 0.5) * 34);
      const r = Math.min(255, Math.max(0, baseRgb[0] + d));
      const gr = Math.min(255, Math.max(0, baseRgb[1] + d));
      const b = Math.min(255, Math.max(0, baseRgb[2] + d));
      g.fillStyle = `rgb(${r},${gr},${b})`;
      g.fillRect(x, y, 2, 2);
    }
  }
  return kit.canvasTexture(THREE, c, [3, 3]);
}

// Texture đục lỗ tổ ong xuyên sáng (alphaTest: 0.5) + bumpMap cho ghế nhựa đúc cafe
function createPerforatedShellTextures(THREE, ctx, isBackrest = true) {
  const S = 512;
  const cMap = ctx.createCanvas(S, S);
  const g = cMap.getContext('2d');
  const cBump = ctx.createCanvas(S, S);
  const gb = cBump.getContext('2d');

  g.clearRect(0, 0, S, S);
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, S, S);
  gb.fillStyle = '#d0d0d0';
  gb.fillRect(0, 0, S, S);

  g.globalCompositeOperation = 'destination-out';
  const stepX = 24;
  const stepY = 21;
  const holeR = 6.2;
  for (let row = 0; row * stepY < S; row++) {
    const cy = row * stepY + 12;
    const offset = (row % 2) * (stepX * 0.5);
    for (let col = 0; col * stepX < S; col++) {
      const cx = col * stepX + offset + 12;
      const u = (cx / S) * 2 - 1;
      const v = (cy / S) * 2 - 1;
      let inside = false;
      if (isBackrest) {
        inside = (u * u) / (0.80 * 0.80) + (v * v) / (0.80 * 0.80) < 1.0 && cy < S * 0.88;
      } else {
        const ax = Math.abs(u);
        const ay = Math.abs(v);
        inside = ax < 0.78 && ay < 0.78 && (ax < 0.58 || ay < 0.58 || Math.hypot(ax - 0.58, ay - 0.58) < 0.20);
      }
      if (!inside) continue;
      g.beginPath(); g.arc(cx, cy, holeR, 0, Math.PI * 2); g.fill();
      gb.fillStyle = '#404040';
      gb.beginPath(); gb.arc(cx, cy, holeR + 1.5, 0, Math.PI * 2); gb.fill();
    }
  }
  g.globalCompositeOperation = 'source-over';

  const map = kit.canvasTexture(THREE, cMap, [1, 1]);
  const bumpMap = kit.canvasTexture(THREE, cBump, [1, 1]);
  bumpMap.colorSpace = THREE.NoColorSpace;
  return { map, bumpMap };
}

// Bàn tròn mặt đá Carrara + chân trụ thép đen đế côn tròn (thêm vào khối gộp tables để giữ 1 island/bàn)
function addCarraraRoundTableToParts(THREE, tablesParts, tx, tz, radius = 0.44) {
  const topPts = [
    new THREE.Vector2(0.001, 0.714),
    new THREE.Vector2(radius - 0.008, 0.714),
    new THREE.Vector2(radius, 0.720),
    new THREE.Vector2(radius, 0.736),
    new THREE.Vector2(radius - 0.006, 0.742),
    new THREE.Vector2(0.001, 0.742),
  ];
  const topGeo = new THREE.LatheGeometry(topPts, 14);
  const tp = topGeo.attributes.position;
  const tuv = topGeo.attributes.uv;
  const span = radius * 2;
  for (let i = 0; i < tp.count; i++) {
    tuv.setXY(i, tp.getX(i) / span + 0.5, tp.getZ(i) / span + 0.5);
  }
  const baseR = Math.min(0.275, radius * 0.65);
  const basePts = [
    new THREE.Vector2(baseR, 0.000),
    new THREE.Vector2(baseR, 0.010),
    new THREE.Vector2(baseR * 0.92, 0.024),
    new THREE.Vector2(baseR * 0.62, 0.042),
    new THREE.Vector2(0.068, 0.056),
    new THREE.Vector2(0.036, 0.072),
    new THREE.Vector2(0.036, 0.718), // ăn sâu 4mm vào đáy mặt bàn để gắn liền 1 island
    new THREE.Vector2(0.001, 0.718),
  ];
  const baseGeo = new THREE.LatheGeometry(basePts, 12);
  tablesParts.pushTRS([tx, 0, tz]);
  tablesParts.add(topGeo, 0xffffff);
  tablesParts.add(baseGeo, 0x161920);
  tablesParts.pop();
}

// Hình học ghế nhựa đúc lưng vòm cong chữ C đục lỗ + gân vành + 4 chân thon (352 tam giác/ghế)
function chairBackWidthAt(v) {
  if (v <= 0.55) return 0.86 + 0.14 * (v / 0.55);
  const t = (v - 0.55) / 0.45;
  return Math.sqrt(Math.max(0.0, 1 - t * t));
}
function chairBackPoint(s, v) {
  const halfW = 0.23;
  const wScale = chairBackWidthAt(v);
  const x = s * halfW * wScale;
  const y = 0.44 + v * 0.40;
  const leanZ = -0.17 - v * 0.082;
  const curveZ = (1 - s * s) * (-0.068 * (0.45 + 0.55 * wScale));
  return [x, y, leanZ + curveZ];
}
function buildCurvedBackShellGeo(THREE) {
  const segU = 7;
  const segV = 5;
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let iv = 0; iv <= segV; iv++) {
    const lin = iv / segV;
    const v = lin < 0.55 ? lin : 0.55 + 0.45 * Math.sin(((lin - 0.55) / 0.45) * (Math.PI / 2));
    for (let iu = 0; iu <= segU; iu++) {
      const u = iu / segU;
      const [x, y, z] = chairBackPoint(u * 2 - 1, v);
      positions.push(x, y, z);
      uvs.push(u, 1 - v);
    }
  }
  for (let iv = 0; iv < segV; iv++) {
    for (let iu = 0; iu < segU; iu++) {
      const a = iv * (segU + 1) + iu;
      const b = a + 1;
      const c = a + (segU + 1);
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}
function buildCurvedSeatShellGeo(THREE) {
  const geo = new THREE.PlaneGeometry(0.44, 0.43, 3, 3);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let z = pos.getZ(i);
    const nx = x / 0.22;
    const nz = z / 0.215;
    const r = Math.hypot(nx, nz);
    if (r > 1.0) {
      const pull = 1 - 0.14 * Math.min(1, (r - 1) / 0.42);
      x *= pull;
      z *= pull;
    }
    let y = 0.452 - 0.016 * Math.max(0, 1 - nx * nx * 0.9 - nz * nz * 0.9);
    if (nz > 0.72) {
      const lip = (nz - 0.72) / 0.28;
      y -= lip * lip * 0.022;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}
function buildChairFrameGeo(THREE) {
  const p = kit.parts(THREE);
  const pts = [];
  for (let i = 0; i <= 4; i++) pts.push(new THREE.Vector3(...chairBackPoint(-1, (i / 4) * 0.55)));
  for (let i = 1; i < 8; i++) {
    const ang = (i / 8) * Math.PI;
    const cosA = -Math.cos(ang);
    const sinA = Math.sin(ang);
    const v = 0.55 + 0.45 * sinA;
    const x = cosA * 0.23;
    const y = 0.44 + v * 0.40;
    const leanZ = -0.17 - v * 0.082;
    const curveZ = (1 - cosA * cosA) * (-0.068 * (0.45 + 0.55 * Math.abs(cosA)));
    pts.push(new THREE.Vector3(x, y, leanZ + curveZ));
  }
  for (let i = 0; i <= 4; i++) pts.push(new THREE.Vector3(...chairBackPoint(1, 0.55 * (1 - i / 4))));
  p.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 10, 0.013, 4, false), 0xffffff);

  const legDefs = [
    [-0.19, 0.44, 0.17, -0.22, 0.0, 0.21],
    [0.19, 0.44, 0.17, 0.22, 0.0, 0.21],
    [-0.18, 0.44, -0.17, -0.21, 0.0, -0.22],
    [0.18, 0.44, -0.17, 0.21, 0.0, -0.22],
  ];
  const up = new THREE.Vector3(0, -1, 0);
  const q = new THREE.Quaternion();
  const m = new THREE.Matrix4();
  const s = new THREE.Vector3(1, 1, 1);
  for (const [x0, y0, z0, x1, y1, z1] of legDefs) {
    const p0 = new THREE.Vector3(x0, y0, z0);
    const p1 = new THREE.Vector3(x1, y1, z1);
    const dir = new THREE.Vector3().subVectors(p1, p0);
    const mid = p0.clone().addScaledVector(dir, 0.5);
    q.setFromUnitVectors(up, dir.clone().normalize());
    m.compose(mid, q, s);
    const legGeo = new THREE.CylinderGeometry(0.017, 0.011, dir.length(), 4);
    legGeo.applyMatrix4(m);
    p.add(legGeo, 0xffffff);
  }
  return p.geometry();
}

// Ghế đơn lưng cong chữ U thấp bọc nỉ (đặt đối diện băng ghế booth dọc vách lam gỗ)
function createLowTubArmchair(THREE, fabricTex, name = 'tub-armchair') {
  const g = new THREE.Group();
  g.name = name;
  const mat = new THREE.MeshStandardMaterial({ map: fabricTex, roughness: 0.86, metalness: 0, envMapIntensity: 0.55 });
  const baseMat = new THREE.MeshStandardMaterial({ color: 0x22252a, roughness: 0.7 });

  const seatPts = [
    new THREE.Vector2(0.001, 0.03),
    new THREE.Vector2(0.34, 0.03),
    new THREE.Vector2(0.35, 0.34),
    new THREE.Vector2(0.33, 0.39),
    new THREE.Vector2(0.27, 0.415),
    new THREE.Vector2(0.001, 0.425),
  ];
  const seat = new THREE.Mesh(new THREE.LatheGeometry(seatPts, 16), mat);
  seat.userData.unityKeepTogether = true;
  g.add(seat);

  const shape = new THREE.Shape();
  const R = 0.37;
  const r = 0.255;
  const a0 = -Math.PI * 0.58;
  const a1 = Math.PI * 0.58;
  const steps = 16;
  for (let i = 0; i <= steps; i++) {
    const a = a0 + (a1 - a0) * (i / steps);
    const x = Math.cos(a) * R;
    const y = Math.sin(a) * R;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  for (let i = steps; i >= 0; i--) {
    const a = a0 + (a1 - a0) * (i / steps);
    shape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  shape.closePath();

  const backGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.59,
    bevelEnabled: true,
    bevelThickness: 0.055,
    bevelSize: 0.035,
    bevelSegments: 2,
    curveSegments: 12,
  });
  backGeo.rotateX(-Math.PI / 2);
  const backMesh = new THREE.Mesh(backGeo, mat);
  backMesh.position.y = 0.045;
  backMesh.rotation.y = Math.PI; // mở mặt ngồi về +X
  backMesh.userData.unityKeepTogether = true;
  g.add(backMesh);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.03, 14), baseMat);
  base.position.y = 0.015;
  base.userData.unityKeepTogether = true;
  g.add(base);
  return g;
}

// Đôn tròn lớn bọc da xám taupe bo mép mềm trên sàn Terrazzo
function createTerrazzoRoundOttoman(THREE) {
  const g = new THREE.Group();
  g.name = 'terrazzo-round-ottoman';
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.62, 0.025, 22),
    new THREE.MeshStandardMaterial({ color: 0x1e2126, roughness: 0.65 }),
  );
  base.position.y = 0.0125;
  base.userData.unityKeepTogether = true;
  g.add(base);

  const pts = [
    new THREE.Vector2(0.001, 0.025),
    new THREE.Vector2(0.645, 0.025),
    new THREE.Vector2(0.660, 0.055),
    new THREE.Vector2(0.662, 0.320),
    new THREE.Vector2(0.650, 0.365),
    new THREE.Vector2(0.618, 0.402),
    new THREE.Vector2(0.565, 0.422),
    new THREE.Vector2(0.420, 0.432),
    new THREE.Vector2(0.200, 0.436),
    new THREE.Vector2(0.001, 0.438),
  ];
  const body = new THREE.Mesh(
    new THREE.LatheGeometry(pts, 28),
    new THREE.MeshStandardMaterial({ color: 0x7c7770, roughness: 0.38, metalness: 0.03, envMapIntensity: 0.95 }),
  );
  body.userData.unityKeepTogether = true;
  g.add(body);
  return g;
}

// Nhân vật sinh viên ngồi tự nhiên (gập đùi–gối–cẳng chân trên ghế, ~320 tam giác/người)
function addLimbSegment(THREE, p, p0, p1, rTop, rBot, color) {
  const dir = new THREE.Vector3().subVectors(p1, p0);
  const len = Math.max(0.02, dir.length());
  const mid = p0.clone().addScaledVector(dir, 0.5);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  const m = new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1));
  const geo = new THREE.CylinderGeometry(rTop, rBot, len + rTop * 0.5, 5);
  geo.applyMatrix4(m);
  p.add(geo, color);
}

function addSeatedHeadToParts(THREE, p, opts) {
  const skin = 0xf0c7a5;
  const hair = opts.hair ?? 0x1a1715;
  p.add(new THREE.SphereGeometry(0.112, 8, 6), skin, { scale: [0.94, 1.06, 0.98] });
  p.add(new THREE.SphereGeometry(0.120, 8, 4, 0, Math.PI * 2, 0, Math.PI * 0.62), hair, {
    pos: [0, 0.012, -0.012],
    rot: [-0.18, 0, 0],
    scale: [0.96, 1.04, 1.02],
  });
  if (opts.longHair) {
    p.add(new THREE.CapsuleGeometry(0.088, 0.16, 1, 5), hair, { pos: [0, -0.095, -0.072], scale: [1.12, 1, 0.65] });
  }
  if (opts.glasses) {
    p.box(0.055, 0.036, 0.014, 0x0f172a, { pos: [-0.044, 0.006, 0.108] });
    p.box(0.055, 0.036, 0.014, 0x0f172a, { pos: [0.044, 0.006, 0.108] });
    p.box(0.032, 0.008, 0.012, 0x0f172a, { pos: [0, 0.008, 0.110] });
  }
}

function addSeatedBodyToParts(THREE, p, opts, includeHead = true) {
  const seatY = opts.seatY ?? 0.45;
  const skin = 0xf0c7a5;
  const shirt = opts.shirt ?? 0xf8fafc;
  const pants = opts.pants ?? 0x181c24;
  const shoe = opts.shoe ?? 0xf1f5f9;
  const hipY = seatY + 0.068;

  // 1. Hông đặt trực tiếp trên mặt ghế
  p.add(new THREE.SphereGeometry(0.115, 7, 5), pants, { pos: [0, hipY, -0.04], scale: [1.32, 0.84, 0.95] });

  // 2. Đùi + cẳng chân + giày chạm sàn
  const lHip = new THREE.Vector3(-0.092, hipY, -0.02);
  const rHip = new THREE.Vector3(0.092, hipY, -0.02);
  if (opts.legPose === 'crossed') {
    const lk = new THREE.Vector3(-0.145, hipY + 0.02, 0.29);
    const rk = new THREE.Vector3(0.135, hipY + 0.06, 0.27);
    const lf = new THREE.Vector3(-0.135, 0.06, 0.24);
    const rf = new THREE.Vector3(-0.04, 0.15, 0.36);
    addLimbSegment(THREE, p, lHip, lk, 0.062, 0.054, pants);
    addLimbSegment(THREE, p, lk, lf, 0.052, 0.042, pants);
    addLimbSegment(THREE, p, rHip, rk, 0.062, 0.054, pants);
    addLimbSegment(THREE, p, rk, rf, 0.052, 0.042, pants);
    [lf, rf].forEach((fp) => {
      p.add(new THREE.SphereGeometry(0.052, 6, 4), shoe, { pos: [fp.x, fp.y - 0.015, fp.z + 0.045], scale: [0.85, 0.65, 1.65] });
    });
  } else {
    const sp = opts.legSpread ?? 0.115;
    const lk = new THREE.Vector3(-sp, hipY - 0.01, 0.29);
    const rk = new THREE.Vector3(sp, hipY - 0.01, 0.29);
    const fz = opts.feetTucked ? 0.19 : 0.27;
    const lf = new THREE.Vector3(-sp * 0.95, 0.055, fz);
    const rf = new THREE.Vector3(sp * 0.95, 0.055, fz);
    addLimbSegment(THREE, p, lHip, lk, 0.062, 0.054, pants);
    addLimbSegment(THREE, p, lk, lf, 0.052, 0.042, pants);
    addLimbSegment(THREE, p, rHip, rk, 0.062, 0.054, pants);
    addLimbSegment(THREE, p, rk, rf, 0.052, 0.042, pants);
    [lf, rf].forEach((fp) => {
      if (opts.sandals) {
        p.add(new THREE.SphereGeometry(0.048, 6, 4), 0xf8fafc, { pos: [fp.x, 0.04, fp.z + 0.05], scale: [0.85, 0.62, 1.6] });
        p.box(0.084, 0.026, 0.042, 0x1e293b, { pos: [fp.x, 0.046, fp.z + 0.06] });
      } else {
        p.add(new THREE.SphereGeometry(0.052, 6, 4), shoe, { pos: [fp.x, 0.04, fp.z + 0.05], scale: [0.85, 0.65, 1.65] });
      }
    });
  }

  // 3. Thân trên nghiêng tự nhiên về trước
  const lean = opts.lean ?? 0.16;
  p.pushTRS([0, hipY + 0.04, -0.05], [lean, 0, 0]);
  p.add(new THREE.CapsuleGeometry(0.15, 0.24, 1, 6), shirt, { pos: [0, 0.235, 0], scale: [1.12, 1, 0.78] });
  if (opts.navyStripes) {
    [0.14, 0.20, 0.26].forEach((sy) => p.box(0.28, 0.014, 0.20, 0x172554, { pos: [0, sy, 0.015] }));
  }
  if (opts.collar !== undefined) {
    p.cyl(0.095, 0.105, 0.048, 8, opts.collar, { pos: [0, 0.435, 0.01] });
  }
  if (opts.hoodie) {
    p.add(new THREE.SphereGeometry(0.11, 7, 5), shirt, { pos: [0, 0.44, -0.085], scale: [1.12, 0.65, 0.88] });
  }
  if (opts.flagBadge) {
    p.box(0.045, 0.028, 0.01, 0xdc2626, { pos: [0.068, 0.30, 0.122] });
  }
  if (opts.whiteShoulderStripes) {
    [-0.145, 0.145].forEach((sx) => p.box(0.024, 0.038, 0.11, 0xf8fafc, { pos: [sx, 0.39, 0.02] }));
  }
  p.cyl(0.05, 0.055, 0.085, 6, skin, { pos: [0, 0.465, 0.01] });

  // 4. Tay gập khuỷu đặt lên bàn / cầm điện thoại / nâng ly
  const pose = opts.armPose || 'tableCup';
  const foreCol = opts.longSleeve ? shirt : skin;
  const lSh = new THREE.Vector3(-0.175, 0.37, 0);
  const rSh = new THREE.Vector3(0.175, 0.37, 0);
  let lElb, rElb, lHand, rHand;
  if (pose === 'raiseCup') {
    lElb = new THREE.Vector3(-0.21, 0.20, 0.15);
    rElb = new THREE.Vector3(0.21, 0.20, 0.15);
    lHand = new THREE.Vector3(-0.045, 0.27, 0.31);
    rHand = new THREE.Vector3(0.045, 0.27, 0.31);
  } else if (pose === 'phoneLap') {
    lElb = new THREE.Vector3(-0.19, 0.18, 0.10);
    rElb = new THREE.Vector3(0.19, 0.18, 0.10);
    lHand = new THREE.Vector3(-0.055, 0.14, 0.26);
    rHand = new THREE.Vector3(0.055, 0.14, 0.26);
  } else {
    lElb = new THREE.Vector3(-0.21, 0.19, 0.14);
    rElb = new THREE.Vector3(0.21, 0.19, 0.14);
    lHand = new THREE.Vector3(-0.095, 0.20, 0.34);
    rHand = new THREE.Vector3(0.09, 0.20, 0.34);
  }
  addLimbSegment(THREE, p, lSh, lElb, 0.046, 0.042, shirt);
  addLimbSegment(THREE, p, rSh, rElb, 0.046, 0.042, shirt);
  addLimbSegment(THREE, p, lElb, lHand, 0.036, 0.032, foreCol);
  addLimbSegment(THREE, p, rElb, rHand, 0.036, 0.032, foreCol);
  p.add(new THREE.SphereGeometry(0.032, 6, 4), skin, { pos: [lHand.x, lHand.y, lHand.z] });
  p.add(new THREE.SphereGeometry(0.032, 6, 4), skin, { pos: [rHand.x, rHand.y, rHand.z] });

  if (pose === 'phoneLap') {
    p.box(0.072, 0.008, 0.132, 0x38bdf8, { pos: [0, 0.155, 0.28], rot: [0.45, 0, 0] });
  } else if (pose === 'raiseCup') {
    p.pushTRS([0, 0.21, 0.32]);
    addIcedCup(THREE, p, 0x7c2d12, 0x22c55e);
    p.pop();
  }

  if (includeHead) {
    p.pushTRS([0, 0.58, 0.02], [opts.headPitch ?? 0.08, opts.headYaw ?? 0, 0]);
    addSeatedHeadToParts(THREE, p, opts);
    p.pop();
  }
  p.pop();
}

function createAnimatedSeatedStudent(THREE, mat, opts) {
  const npc = new THREE.Group();
  npc.name = opts.name || 'seated-student-animated';
  const bodyParts = kit.parts(THREE);
  addSeatedBodyToParts(THREE, bodyParts, opts, false);
  const bodyMesh = new THREE.Mesh(bodyParts.geometry(), mat);
  bodyMesh.userData.unityKeepTogether = true;
  npc.add(bodyMesh);

  const seatY = opts.seatY ?? 0.45;
  const lean = opts.lean ?? 0.16;
  const pivotY = seatY + 0.108;
  const pivotZ = -0.05;
  const headGroup = new THREE.Group();
  // Đặt khớp cổ khớp chính xác vị trí đầu sau khi thân nghiêng góc lean
  const hx = 0;
  const hy = pivotY + 0.58 * Math.cos(lean) - 0.02 * Math.sin(lean);
  const hz = pivotZ + 0.58 * Math.sin(lean) + 0.02 * Math.cos(lean);
  headGroup.position.set(hx, hy, hz);
  headGroup.rotation.x = (opts.headPitch ?? 0.08) + lean * 0.5;
  const headParts = kit.parts(THREE);
  addSeatedHeadToParts(THREE, headParts, opts);
  const headMesh = new THREE.Mesh(headParts.geometry(), mat);
  headMesh.userData.unityKeepTogether = true;
  headGroup.add(headMesh);
  npc.add(headGroup);
  npc.userData.headGroup = headGroup;
  return npc;
}

// Ly cà phê đá nắp vòm + ống hút (createIcedCoffeeCup); nắp vòm vẽ đục (bỏ trong suốt)
function addIcedCup(THREE, p, liquid = 0x7c2d12, straw = 0x22c55e) {
  p.cyl(0.038, 0.028, 0.12, 8, liquid, { pos: [0, 0.06, 0] });
  p.add(new THREE.SphereGeometry(0.038, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), 0xf8fafc, { pos: [0, 0.12, 0] });
  p.cyl(0.004, 0.004, 0.165, 4, straw, { pos: [0.009, 0.105, 0], rot: [0, 0, -0.16] });
}

// Vải bố dệt sợi ngang-dọc kem sáng (đồng bộ tựa lưng sofa trong ảnh pano_b & 0bdfb423)
function createWovenCreamFabricTextures(THREE, ctx) {
  const cColor = ctx.createCanvas(256, 256);
  const g = cColor.getContext('2d');
  g.fillStyle = '#dad3c6';
  g.fillRect(0, 0, 256, 256);

  const cBump = ctx.createCanvas(256, 256);
  const gb = cBump.getContext('2d');
  gb.fillStyle = '#808080';
  gb.fillRect(0, 0, 256, 256);

  let seed = 9173;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let y = 0; y < 256; y += 3) {
    const shade = 205 + Math.floor(rand() * 24);
    g.fillStyle = `rgb(${shade}, ${shade - 6}, ${shade - 16})`;
    g.fillRect(0, y, 256, 2);
    const bVal = 110 + Math.floor(rand() * 45);
    gb.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
    gb.fillRect(0, y, 256, 2);
  }
  for (let x = 0; x < 256; x += 3) {
    const shade = 198 + Math.floor(rand() * 28);
    g.fillStyle = `rgba(${shade}, ${shade - 7}, ${shade - 17}, 0.52)`;
    g.fillRect(x, 0, 2, 256);
    const bVal = 95 + Math.floor(rand() * 65);
    gb.fillStyle = `rgba(${bVal},${bVal},${bVal},0.55)`;
    gb.fillRect(x, 0, 2, 256);
  }
  const map = kit.canvasTexture(THREE, cColor, [2, 2]);
  const bumpMap = kit.canvasTexture(THREE, cBump, [2, 2]);
  bumpMap.colorSpace = THREE.NoColorSpace;
  return { map, bumpMap };
}

// Vân gỗ sồi tự nhiên ấm cho mặt bàn trà khu lounge (đồng bộ ảnh 31e6be30)
function createOakTableTopTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(256, 256);
  const g = canvas.getContext('2d');
  g.fillStyle = '#cfa574';
  g.fillRect(0, 0, 256, 256);
  let seed = 3187;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let y = 0; y < 256; y += 2) {
    const v = Math.floor((rand() - 0.5) * 18);
    g.fillStyle = `rgb(${206 + v}, ${163 + v}, ${114 + Math.floor(v * 0.8)})`;
    g.fillRect(0, y, 256, 2);
  }
  return kit.canvasTexture(THREE, canvas, [1, 1]);
}

// Khối đệm ngồi bọc da xám taupe bo tròn mép trên + gợn nếp nhăn da tự nhiên (đồng bộ ảnh 0bdfb423)
function buildRoundedSeatBlockGeo(THREE, { width, depth, height = 0.425, radius = 0.065, crease = true, segX = 8, segY = 4, segZ = 10 }) {
  const hw = width / 2;
  const hd = depth / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw * 0.35, hd * 0.35, hh * 0.45);
  const geo = new THREE.BoxGeometry(depth, height, width, segX, segY, segZ);
  const pos = geo.attributes.position;

  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    let y = pos.getY(i) + hh; // y trong [0, height]
    let z = pos.getZ(i);

    // Đáy phẳng tại y=0, chỉ bo tròn mép trên (y > height - r) và 4 cạnh đứng
    const ix = Math.max(-hd + r, Math.min(hd - r, x));
    const iz = Math.max(-hw + r, Math.min(hw - r, z));
    const iy = y > height - r ? height - r : y;

    const dx = x - ix;
    const dy = y - iy;
    const dz = z - iz;
    const d = Math.hypot(dx, dy, dz);
    if (d > 1e-6) {
      const k = r / d;
      x = ix + dx * k;
      y = iy + dy * k;
      z = iz + dz * k;
    }

    // Phồng đệm êm rất nhẹ ở mặt trên + 3 gợn nếp nhăn da chéo tự nhiên ở vùng giữa mặt ngồi
    if (y > height - r * 0.65) {
      const nx = x / hd;
      const nz = z / hw;
      const dome = Math.max(0, 1 - nx * nx * 0.85) * Math.max(0, 1 - nz * nz * 0.85);
      y += 0.011 * dome;
      if (crease) {
        const mask = Math.exp(-((nx + 0.05) * (nx + 0.05) * 4.5 + (nz - 0.08) * (nz - 0.08) * 3.8));
        const wave = Math.sin((nx * 5.2 + nz * 6.8) * Math.PI) * 0.5 + Math.sin((nx * 9.5 + nz * 11.0) * Math.PI) * 0.25;
        y -= 0.0052 * mask * (0.45 + 0.55 * wave);
      }
    }

    pos.setXYZ(i, x, y, z);
  }

  geo.computeVertexNormals();
  return geo;
}

// Khối tựa lưng đứng thẳng từ đế gỗ lên đỉnh vòm bán trụ tròn 180° bo mềm hai đầu (đồng bộ ảnh 0bdfb423)
function buildArchBackrestGeo(THREE, { width, depth = 0.33, height = 0.715, endRadius = 0.045 }) {
  const halfD = depth / 2;
  const straightH = Math.max(0.05, height - halfD);
  const stepsZ = 14;
  const ringPts = [];

  // Tạo biên dạng chữ U ngược trong mặt phẳng XY (ngược chiều kim đồng hồ để pháp tuyến hướng ra ngoài)
  const addSeg = (x0, y0, x1, y1, n) => {
    for (let i = 0; i < n; i++) {
      const t = i / n;
      ringPts.push([x0 + (x1 - x0) * t, y0 + (y1 - y0) * t]);
    }
  };
  addSeg(-halfD, 0, halfD, 0, 2); // đáy phẳng
  addSeg(halfD, 0, halfD, straightH, 3); // mặt trước áp sát đệm da
  const arcSteps = 10;
  for (let i = 0; i <= arcSteps; i++) {
    const a = (i / arcSteps) * Math.PI; // 0 -> PI: (+halfD, straightH) qua đỉnh (0, height) tới (-halfD, straightH)
    ringPts.push([Math.cos(a) * halfD, straightH + Math.sin(a) * halfD]);
  }
  addSeg(-halfD, straightH, -halfD, 0, 3); // mặt lưng phía sau
  ringPts.push([-halfD, 0]); // khép vòng

  const ringCount = ringPts.length;
  const positions = [];
  const uvs = [];
  const indices = [];

  const profileScale = (u) => {
    const dist = Math.min(u, 1 - u) * width;
    if (dist <= 0) return { s: 0.002, yOff: height * 0.5 };
    if (dist >= endRadius) return { s: 1, yOff: 0 };
    const q = 1 - dist / endRadius;
    const s = Math.sqrt(Math.max(0.0001, 1 - q * q));
    return { s, yOff: 0 };
  };

  // Phân bố các lát cắt dày hơn ở 2 đầu bo vát
  const uList = [];
  for (let i = 0; i <= stepsZ; i++) {
    const t = i / stepsZ;
    uList.push(0.5 - 0.5 * Math.cos(t * Math.PI));
  }

  const cyMid = height * 0.5;
  for (let iz = 0; iz <= stepsZ; iz++) {
    const u = uList[iz];
    const z = (u - 0.5) * width;
    const { s } = profileScale(u);
    for (let iv = 0; iv < ringCount; iv++) {
      const [px, py] = ringPts[iv];
      const x = px * s;
      // Giữ đáy phẳng gần mặt đế gỗ, bo mềm các mép trên và bên ở hai đầu
      const y = py <= 0.001 ? 0 : cyMid + (py - cyMid) * (0.25 + 0.75 * s);
      positions.push(x, Math.max(0, y), z);
      uvs.push((z + width / 2) * 1.4, (iv / (ringCount - 1)) * 2.2);
    }
  }

  for (let iz = 0; iz < stepsZ; iz++) {
    const rowA = iz * ringCount;
    const rowB = (iz + 1) * ringCount;
    for (let iv = 0; iv < ringCount - 1; iv++) {
      const a = rowA + iv;
      const b = rowA + iv + 1;
      const c = rowB + iv;
      const d = rowB + iv + 1;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

// 1 module Sofa Modular UMT chuẩn thực tế: đế gỗ sồi + chân trụ ngắn + đệm da xám taupe + tựa vòm vải bố kem
function createUmtModularSofaUnit(THREE, ctx, { width = 1.45, depth = 1.18, hasBack = true, leatherHex = '#8f897e', fabricTex, woodMat, name = 'sofa-unit' }) {
  const g = new THREE.Group();
  g.name = name;

  const plinthH = 0.048;
  const legH = 0.032;
  const baseTopY = legH + plinthH; // 0.080m

  // Đế gỗ sồi lùi nhẹ 1.8 cm dưới thân ghế + 4 chân gỗ ngắn (gộp chung 1 mesh để tối ưu draw call)
  const baseParts = kit.parts(THREE);
  baseParts.box(depth - 0.036, plinthH, width - 0.036, 0xffffff, { pos: [0, legH + plinthH / 2, 0] });
  for (const lx of [-(depth / 2 - 0.095), depth / 2 - 0.095]) {
    for (const lz of [-(width / 2 - 0.095), width / 2 - 0.095]) {
      baseParts.cyl(0.032, 0.030, legH, 10, 0xffffff, { pos: [lx, legH / 2, lz] });
    }
  }
  const plinth = new THREE.Mesh(baseParts.geometry(), woodMat);
  plinth.name = `${name}-plinth`;
  g.add(plinth);

  const leatherMat = new THREE.MeshStandardMaterial({
    color: leatherHex,
    roughness: 0.4,
    metalness: 0.03,
    envMapIntensity: 0.95,
  });

  if (hasBack) {
    const backDepth = 0.33;
    const overlap = 0.018;
    const seatDepth = depth - backDepth + overlap; // chồng khít 1.8 cm không hở khe sáng

    const fabricMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: fabricTex.map,
      bumpMap: fabricTex.bumpMap,
      bumpScale: 0.008,
      roughness: 0.92,
      metalness: 0,
      envMapIntensity: 0.45,
    });
    const backMesh = new THREE.Mesh(
      buildArchBackrestGeo(THREE, { width, depth: backDepth, height: 0.715, endRadius: 0.045 }),
      fabricMat,
    );
    backMesh.name = `${name}-backrest`;
    backMesh.position.set(-depth / 2 + backDepth / 2, baseTopY, 0);
    g.add(backMesh);

    const seatMesh = new THREE.Mesh(
      buildRoundedSeatBlockGeo(THREE, { width, depth: seatDepth, height: 0.425, radius: 0.065, crease: true }),
      leatherMat,
    );
    seatMesh.name = `${name}-seat`;
    seatMesh.position.set(-depth / 2 + backDepth - overlap + seatDepth / 2, baseTopY, 0);
    g.add(seatMesh);
  } else {
    const ottomanMesh = new THREE.Mesh(
      buildRoundedSeatBlockGeo(THREE, { width, depth: depth - 0.024, height: 0.425, radius: 0.065, crease: true }),
      leatherMat,
    );
    ottomanMesh.name = `${name}-ottoman`;
    ottomanMesh.position.set(0, baseTopY, 0);
    g.add(ottomanMesh);
  }

  return g;
}

// Bàn trà gỗ sồi chân xám dẹt vát chéo 4 góc (đồng bộ ảnh 31e6be30)
function createLoungeCoffeeTable(THREE, ctx) {
  const g = new THREE.Group();
  g.name = 'lounge-coffee-table';

  const topMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: createOakTableTopTexture(THREE, ctx),
    roughness: 0.42,
    metalness: 0,
  });
  const legMat = ctx.mat('metal', { color: '#767c82', roughness: 0.42 });

  const topGeo = buildRoundedSeatBlockGeo(THREE, { width: 1.06, depth: 0.76, height: 0.04, radius: 0.015, crease: false, segX: 6, segY: 2, segZ: 8 });
  const topMesh = new THREE.Mesh(topGeo, topMat);
  topMesh.position.set(0, 0.455, 0);
  g.add(topMesh);

  // Khung giằng xám dưới mặt bàn + 4 chân bản dẹt trên rộng dưới thon vát choãi nhẹ ra 4 góc (gộp 1 mesh)
  const legParts = kit.parts(THREE);
  legParts.box(0.53, 0.05, 0.78, 0xffffff, { pos: [0, 0.43, 0] });
  const legGeo = new THREE.CylinderGeometry(0.048, 0.020, 0.465, 4);
  legGeo.scale(0.55, 1, 1.35);
  [
    [-0.28, -0.39, 0.14, -0.1],
    [0.28, -0.39, -0.14, -0.1],
    [-0.28, 0.39, 0.14, 0.1],
    [0.28, 0.39, -0.14, 0.1],
  ].forEach(([lx, lz, rz, rx]) => {
    legParts.add(legGeo.clone(), 0xffffff, { pos: [lx, 0.228, lz], rot: [rx, Math.PI / 4, rz] });
  });
  g.add(new THREE.Mesh(legParts.geometry(), legMat));

  return g;
}

// Chậu cây Kim Ngân chậu sứ vuông xanh cổ vịt bóng + thân bện + tán lá bầu dục xanh tươi (đồng bộ ảnh 31e6be30)
function createMoneyTreePottedPlant(THREE, ctx) {
  const g = new THREE.Group();
  g.name = 'potted-plant';

  const potMat = new THREE.MeshStandardMaterial({
    color: 0x0b4c60,
    roughness: 0.16,
    metalness: 0.06,
    envMapIntensity: 1.35,
  });
  const soilMat = ctx.mat('paint', { color: '#3b2a1e', roughness: 0.95 });
  const stemMat = ctx.mat('wood', { color: '#6b5336' });
  const leafMat1 = new THREE.MeshStandardMaterial({ color: 0x267827, roughness: 0.34, metalness: 0, side: THREE.DoubleSide });
  const leafMat2 = new THREE.MeshStandardMaterial({ color: 0x388e2e, roughness: 0.32, metalness: 0, side: THREE.DoubleSide });

  // Chậu sứ vuông bo góc vát đáy (CylinderGeometry 4 cạnh xoay 45° + gờ miệng)
  const potBody = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.075, 0.145, 4), potMat);
  potBody.rotation.y = Math.PI / 4;
  potBody.position.y = 0.073;
  g.add(potBody);

  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.012, 4), soilMat);
  soil.rotation.y = Math.PI / 4;
  soil.position.y = 0.138;
  g.add(soil);

  // 3 thân gốc bện + 14 cuống lá (gộp 1 mesh) & 70 phiến lá Kim Ngân (gộp 2 mesh theo 2 sắc xanh)
  const stemParts = kit.parts(THREE);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(Math.cos(a) * 0.018, 0.13, Math.sin(a) * 0.018),
      new THREE.Vector3(Math.cos(a + 1.1) * 0.022, 0.21, Math.sin(a + 1.1) * 0.022),
      new THREE.Vector3(Math.cos(a + 2.1) * 0.012, 0.285, Math.sin(a + 2.1) * 0.012),
    ]);
    stemParts.add(new THREE.TubeGeometry(curve, 8, 0.011, 6, false), 0xffffff);
  }

  // Tạo hình phiến lá bầu dục nhọn hơi uốn rủ mềm mại
  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.032, 0.038, 0.022, 0.086);
  leafShape.quadraticCurveTo(0.010, 0.116, 0, 0.132);
  leafShape.quadraticCurveTo(-0.010, 0.116, -0.022, 0.086);
  leafShape.quadraticCurveTo(-0.032, 0.038, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape, 3);
  // Uốn cong nhẹ phiến lá xuống ở đầu lá
  const lp = leafGeo.attributes.position;
  for (let i = 0; i < lp.count; i++) {
    const ly = lp.getY(i);
    lp.setZ(i, -ly * ly * 2.2);
  }
  leafGeo.computeVertexNormals();

  // 14 chùm lá Kim Ngân xòe 5 lá quanh ngọn thân
  const clusters = [
    [0, 0.34, 0, 0.2, 0.95],
    [0.06, 0.32, 0.04, 0.55, 0.92],
    [-0.06, 0.33, 0.05, 0.5, 0.92],
    [0.05, 0.31, -0.06, 0.55, 0.9],
    [-0.06, 0.30, -0.05, 0.52, 0.88],
    [0.10, 0.27, 0.01, 0.78, 0.88],
    [-0.10, 0.28, -0.01, 0.75, 0.88],
    [0.01, 0.27, 0.10, 0.78, 0.88],
    [-0.01, 0.26, -0.10, 0.78, 0.85],
    [0.08, 0.24, 0.08, 0.88, 0.82],
    [-0.08, 0.25, 0.08, 0.85, 0.82],
    [0.08, 0.24, -0.08, 0.85, 0.8],
    [-0.08, 0.24, -0.08, 0.88, 0.8],
    [0.02, 0.37, -0.01, 0.15, 0.78],
  ];

  const leafParts1 = kit.parts(THREE);
  const leafParts2 = kit.parts(THREE);
  const dummy = new THREE.Object3D();

  clusters.forEach(([cx, cy, cz, tilt, sc], idx) => {
    const stemGeo = new THREE.CylinderGeometry(0.0025, 0.0035, Math.hypot(cx, cy - 0.26, cz) + 0.02, 5);
    dummy.position.set(cx * 0.5, (cy + 0.26) * 0.5, cz * 0.5);
    dummy.scale.set(1, 1, 1);
    dummy.lookAt(cx, cy, cz);
    dummy.rotateX(Math.PI / 2);
    dummy.updateMatrix();
    stemGeo.applyMatrix4(dummy.matrix);
    stemParts.add(stemGeo, 0xffffff);

    const dirY = Math.atan2(cx, cz);
    const parentObj = new THREE.Object3D();
    parentObj.position.set(cx, cy, cz);
    parentObj.rotation.set(tilt, dirY, 0);
    parentObj.updateMatrix();

    const leavesPerCluster = 5;
    for (let k = 0; k < leavesPerCluster; k++) {
      const a = (k / leavesPerCluster) * Math.PI * 2 + idx * 0.4;
      dummy.position.set(0, 0, 0);
      dummy.rotation.set(0.75, a, 0);
      dummy.scale.setScalar(sc);
      dummy.updateMatrix();
      const mat4 = new THREE.Matrix4().multiplyMatrices(parentObj.matrix, dummy.matrix);
      const gLeaf = leafGeo.clone();
      gLeaf.applyMatrix4(mat4);
      ((idx + k) % 2 === 0 ? leafParts1 : leafParts2).add(gLeaf, 0xffffff);
    }
  });

  g.add(new THREE.Mesh(stemParts.geometry(), stemMat));
  g.add(new THREE.Mesh(leafParts1.geometry(), leafMat1));
  g.add(new THREE.Mesh(leafParts2.geometry(), leafMat2));

  return g;
}

// Máy pha Espresso 2-group PBR đặt trên mặt quầy bar đồng champagne (~1.500 tam giác)
function createPbrEspressoMachine(THREE, ctx) {
  const g = new THREE.Group();
  g.name = 'espresso-machine';

  const steel = ctx.mat('metal', { color: '#dce2e8', roughness: 0.22 });
  const chrome = ctx.mat('metal', { color: '#f1f5f9', roughness: 0.12 });
  const darkBody = ctx.mat('paint', { color: '#1f242c', roughness: 0.45, metalness: 0.28 });
  const bronze = ctx.mat('metal', { color: '#b08556', roughness: 0.28 });
  const walnut = ctx.mat('wood', { color: '#6b3e1f' });
  const ceramic = ctx.mat('plastic', { color: '#f8fafc', roughness: 0.16 });

  const put = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    g.add(m);
    return m;
  };

  put(new THREE.BoxGeometry(0.62, 0.055, 0.46), darkBody, 0, 0.028, 0);
  put(new THREE.BoxGeometry(0.60, 0.34, 0.26), steel, 0, 0.225, -0.09);
  for (const sx of [-0.305, 0.305]) {
    put(new THREE.BoxGeometry(0.028, 0.36, 0.43), darkBody, sx, 0.23, -0.02);
    put(new THREE.BoxGeometry(0.032, 0.035, 0.41), bronze, sx, 0.365, -0.02);
  }
  put(new THREE.BoxGeometry(0.58, 0.10, 0.16), steel, 0, 0.34, 0.105);
  put(new THREE.BoxGeometry(0.57, 0.032, 0.02), bronze, 0, 0.368, 0.188);
  put(new THREE.BoxGeometry(0.56, 0.04, 0.20), chrome, 0, 0.05, 0.125);

  for (const gx of [-0.145, 0.145]) {
    put(new THREE.CylinderGeometry(0.048, 0.042, 0.07, 14), chrome, gx, 0.265, 0.115);
    put(new THREE.CylinderGeometry(0.038, 0.033, 0.038, 12), chrome, gx, 0.218, 0.115);
    put(new THREE.CylinderGeometry(0.011, 0.008, 0.028, 8), chrome, gx, 0.19, 0.115);
    put(new THREE.CylinderGeometry(0.013, 0.017, 0.145, 10), walnut, gx, 0.208, 0.205, Math.PI / 2 - 0.16);
    put(new THREE.SphereGeometry(0.016, 8, 6), bronze, gx, 0.196, 0.278);
    put(new THREE.CylinderGeometry(0.032, 0.022, 0.055, 12), ceramic, gx, 0.10, 0.115);
  }

  for (const wx of [-0.24, 0.24]) {
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(wx, 0.29, 0.13),
      new THREE.Vector3(wx * 1.04, 0.22, 0.17),
      new THREE.Vector3(wx * 0.96, 0.135, 0.15),
    ]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.0055, 6, false), chrome));
    put(new THREE.CylinderGeometry(0.02, 0.02, 0.024, 12), darkBody, wx, 0.33, 0.195, Math.PI / 2);
  }

  put(new THREE.TorusGeometry(0.026, 0.0045, 8, 16), bronze, 0, 0.315, 0.192);
  put(new THREE.CircleGeometry(0.024, 14), ceramic, 0, 0.315, 0.193);

  for (const rz of [-0.19, 0.01]) {
    put(new THREE.CylinderGeometry(0.0045, 0.0045, 0.54, 8), chrome, 0, 0.435, rz, 0, 0, Math.PI / 2);
  }
  for (const cx of [-0.17, -0.055, 0.055, 0.17]) {
    put(new THREE.CylinderGeometry(0.026, 0.034, 0.058, 12), ceramic, cx, 0.432, -0.09);
  }
  return g;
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

  // 1. Sàn gạch kem lát chéo + mảng terrazzo xám sáng bo cong phía phải
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), ctx.mat('floorPolished', { map: createDiagonalCreamTileTexture(THREE, ctx) }));
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);
  const terrazzo = new THREE.Mesh(new THREE.CircleGeometry(4.6, 36), ctx.mat('floorPolished', { map: createTerrazzoTexture(THREE, ctx) }));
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
  [1.8, 3.6, 5.4, 7.2, 9.0].forEach((gy) => {
    if (isGlass('N')) rails.box(W, 0.07, 0.14, 0x1e293b, { pos: [0, gy, -L / 2] });
    if (isGlass('S')) rails.box(W, 0.07, 0.14, 0x1e293b, { pos: [0, gy, L / 2] });
    if (isGlass('W')) rails.box(0.14, 0.07, L, 0x1e293b, { pos: [-W / 2, gy, 0] });
    if (isGlass('E')) rails.box(0.14, 0.07, L, 0x1e293b, { pos: [W / 2, gy, 0] });
  });
  if (!rails.empty) {
    const railsMesh = new THREE.Mesh(rails.geometry(), ctx.mat('metal', { color: '#1e293b' }));
    railsMesh.name = 'glass-rails';
    group.add(railsMesh);
  }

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

  // 5. Đèn vòng đồng champagne treo trần (elip) + 4 cáp treo thông tầng + lõi sáng
  const copper = 0xb08556;
  const bronzeMat = ctx.mat('metal', { color: '#b08556', roughness: 0.28 });
  const ringY = 4.65;
  const ring = parts();
  ring.add(new THREE.TorusGeometry(3.4, 0.09, 10, 48), copper, { pos: [1.25, ringY, -2.4], rot: [Math.PI / 2, 0, 0], scale: [1, 1.45, 1] });
  [[-3.4, 0], [3.4, 0], [0, -4.93], [0, 4.93]].forEach(([dx, dz]) => {
    ring.cyl(0.012, 0.012, H - ringY, 6, copper, { pos: [1.25 + dx, (H + ringY) / 2, -2.4 + dz] });
  });
  group.add(new THREE.Mesh(ring.geometry(), bronzeMat));
  glowWhite.add(new THREE.TorusGeometry(3.32, 0.055, 8, 48), 0xffffff, { pos: [1.25, ringY, -2.4], rot: [Math.PI / 2, 0, 0], scale: [1, 1.45, 1] });

  // 6. Quầy bar gỗ sồi sáng cong chữ C (mở về phía tường trong quầy), mặt quầy đồng champagne PBR, LED chân quầy,
  //    thanh gác chân đồng, vòm trụ gỗ kịch trần phía trên
  const oakTex = createVerticalOakSlatsTexture(THREE, ctx);
  const BC = { x: -5.2, z: 0.85 };
  const BR = 3.25;
  const T0 = -Math.PI * 0.15; // thetaStart (CylinderGeometry)
  const TL = Math.PI * 1.25; // thetaLength
  const oakMat = ctx.toon('#ffffff', { map: oakTex, side: THREE.DoubleSide });
  const barBase = new THREE.Mesh(new THREE.CylinderGeometry(BR, BR, 1.02, 36, 1, true, T0, TL), oakMat);
  kit.addOutline(THREE, ctx, barBase, 0xa88961, 0.28);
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
  const canopyH = H - 2.85;
  bar.cyl(BR + 0.16, BR + 0.16, 0.12, 36, copper, { pos: [BC.x, H - canopyH + 0.01, BC.z] }); // viền đồng vòm gỗ
  group.add(new THREE.Mesh(bar.geometry(), bronzeMat));
  const barGlow = new THREE.Mesh(new THREE.CylinderGeometry(BR + 0.03, BR + 0.03, 0.05, 36, 1, true, T0, TL), glow(0xfde047));
  add(barGlow, BC.x, 0.98, BC.z);
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(BR + 0.12, BR + 0.12, canopyH, 40), oakMat);
  kit.addOutline(THREE, ctx, canopy, 0xa88961, 0.28);
  kit.addColumnCap(THREE, canopy, BR + 0.12, canopyH / 2 - 0.255, 40);
  add(canopy, BC.x, H - canopyH / 2, BC.z);
  glowWhite.cyl(BR + 0.08, BR + 0.08, 0.04, 36, 0xffffff, { pos: [BC.x, H - canopyH - 0.04, BC.z] });
  // vật cản: 8 đoạn thẳng nối dọc cung quầy
  const SEG = 8;
  for (let i = 0; i < SEG; i++) {
    const ph = PH0 + ((i + 0.5) / SEG) * TL;
    const chord = 2 * 3.17 * Math.sin(TL / SEG / 2);
    colliders.push(kit.rotCollider(BC.x + 3.17 * Math.cos(ph), BC.z + 3.17 * Math.sin(ph), chord + 0.12, 0.6, -(ph + Math.PI / 2)));
  }

  // Trong quầy: vách bê tông xám, tủ lạnh inox, TV menu; trên quầy: máy POS, QR hồng, hộp khăn giấy đỏ, máy espresso 2-group PBR
  const barStuff = parts();
  barStuff.box(0.35, 2.65, 3.8, 0xadb3ba, { pos: [-5.85, 1.325, 1.15] });
  barStuff.box(0.75, 2.1, 0.85, 0xd4dbe2, { pos: [-5.35, 1.05, 0.15] });
  barStuff.box(0.28, 0.26, 0.36, 0x181c22, { pos: [-2.35, 1.22, 0.55] });
  barStuff.box(0.04, 0.18, 0.12, 0xec4899, { pos: [-2.32, 1.18, 0.15] });
  barStuff.box(0.18, 0.14, 0.26, 0xdc2626, { pos: [-2.45, 1.16, -0.15] });
  barStuff.pushTRS([-2.05, 1.12, 0.85]);
  addIcedCup(THREE, barStuff, 0xf97316, 0xf8fafc); // ly nước cam trao cho bạn sinh viên
  barStuff.pop();
  group.add(barStuff.mesh(ctx));
  add(createPbrEspressoMachine(THREE, ctx), -3.45, 1.09, -1.65, Math.PI * 0.72);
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

  // 7. Khu lounge phía sau: đèn trụ gỗ treo trần, bộ sofa modular 2 chất liệu (da xám taupe + tựa vòm vải bố kem + đế gỗ), bàn trà gỗ sồi chân vát + chậu cây Kim Ngân xanh cổ vịt
  const drumH = H - 3.35;
  const drum = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.28, drumH, 36), oakMat);
  kit.addOutline(THREE, ctx, drum, 0xa88961, 0.28);
  kit.addColumnCap(THREE, drum, 1.28, drumH / 2 - 0.255, 36);
  add(drum, -1.05, H - drumH / 2, 3.85);
  glowWhite.cyl(1.24, 1.24, 0.05, 32, 0xffffff, { pos: [-1.05, H - drumH - 0.01, 3.85] });

  const fabricTex = createWovenCreamFabricTextures(THREE, ctx);
  const sofaWoodMat = ctx.mat('wood', { color: '#966336' });

  const loungeSofasGroup = new THREE.Group();
  loungeSofasGroup.name = 'modular-lounge-sofas';

  // Băng phải (gần quầy bar): 2 module có tựa ghép sát nhau cách khe 2.5 cm, mặt ngồi hướng -X về bàn trà
  const rightBank = new THREE.Group();
  rightBank.name = 'lounge-sofa-right';
  rightBank.position.set(1.62, 0, 3.75);
  rightBank.rotation.y = Math.PI;
  const rUnit1 = createUmtModularSofaUnit(THREE, ctx, { width: 1.45, depth: 1.18, hasBack: true, leatherHex: '#7a746a', fabricTex, woodMat: sofaWoodMat, name: 'sofa-right-1' });
  rUnit1.position.z = -0.7375;
  const rUnit2 = createUmtModularSofaUnit(THREE, ctx, { width: 1.45, depth: 1.18, hasBack: true, leatherHex: '#7a746a', fabricTex, woodMat: sofaWoodMat, name: 'sofa-right-2' });
  rUnit2.position.z = 0.7375;
  rightBank.add(rUnit1, rUnit2);
  loungeSofasGroup.add(rightBank);

  // Băng trái: 1 module có tựa (1.84m) phía trong + 1 module đôn da không tựa (1.08m) nối tiếp phía ngoài, mặt ngồi hướng +X
  const leftBank = new THREE.Group();
  leftBank.name = 'lounge-sofa-left';
  leftBank.position.set(-1.52, 0, 3.75);
  const lUnit1 = createUmtModularSofaUnit(THREE, ctx, { width: 1.84, depth: 1.18, hasBack: true, leatherHex: '#83878a', fabricTex, woodMat: sofaWoodMat, name: 'sofa-left-1' });
  lUnit1.position.z = 0.5525;
  const lUnit2 = createUmtModularSofaUnit(THREE, ctx, { width: 1.08, depth: 1.18, hasBack: false, leatherHex: '#83878a', fabricTex, woodMat: sofaWoodMat, name: 'sofa-left-ottoman' });
  lUnit2.position.z = -0.9325;
  leftBank.add(lUnit1, lUnit2);
  loungeSofasGroup.add(leftBank);

  // Ghế đơn rộng phía xa (trước bức tranh toàn cảnh UMT), mặt ngồi hướng -Z về bàn trà
  const backUnit = createUmtModularSofaUnit(THREE, ctx, { width: 1.54, depth: 1.18, hasBack: true, leatherHex: '#808284', fabricTex, woodMat: sofaWoodMat, name: 'sofa-back-single' });
  backUnit.position.set(-0.10, 0, 6.18);
  backUnit.rotation.y = Math.PI / 2;
  loungeSofasGroup.add(backUnit);

  group.add(loungeSofasGroup);

  add(createLoungeCoffeeTable(THREE, ctx), 0.05, 0, 4.05);
  const plant = createMoneyTreePottedPlant(THREE, ctx);
  plant.scale.setScalar(1.26);
  add(plant, 0.0, 0.495, 3.96);
  colliders.push(
    { x: -1.52, z: 3.75, w: 1.16, d: 2.94 },
    { x: 1.62, z: 3.75, w: 1.16, d: 2.92 },
    { x: -0.10, z: 6.18, w: 1.52, d: 1.16 },
    { x: 0.05, z: 4.05, w: 0.78, d: 1.06 },
  );

  // Standee "YOU MAKE TOMORROW" cạnh hành lang kính phía sau (pano_b_9)
  add(kit.box(THREE, ctx, 0.62, 1.58, 0.05, 0x1d4ed8, { outlineColor: 0xef4444 }), 4.85, 0.79, 6.85);
  colliders.push({ x: 4.85, z: 6.85, w: 0.7, d: 0.3 });

  // 8. Khu bàn tròn đá Carrara phía trước: 4 ghế nhựa đúc đục lỗ mỗi bàn, ly cà phê đá, sinh viên ngồi tự nhiên (pano_f_9)
  const tablesParts = parts();
  const chairBackParts = parts();
  const chairSeatParts = parts();
  const chairFrameParts = parts();
  const backShellGeo = buildCurvedBackShellGeo(THREE);
  const seatShellGeo = buildCurvedSeatShellGeo(THREE);
  const chairFrameGeo = buildChairFrameGeo(THREE);
  const addPerforatedChair = (cx, cz, ry, col) => {
    chairBackParts.pushTRS([cx, 0, cz], [0, ry, 0]);
    chairBackParts.add(backShellGeo.clone(), col);
    chairBackParts.pop();
    chairSeatParts.pushTRS([cx, 0, cz], [0, ry, 0]);
    chairSeatParts.add(seatShellGeo.clone(), col);
    chairSeatParts.pop();
    chairFrameParts.pushTRS([cx, 0, cz], [0, ry, 0]);
    chairFrameParts.add(chairFrameGeo.clone(), col);
    chairFrameParts.pop();
  };

  const cups = parts();
  const staticStudentsParts = parts();
  const studentMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0.02 });
  const seatedStudentsGroup = new THREE.Group();
  seatedStudentsGroup.name = 'seated-students';
  const animated = {};

  const addCluster = (tx, tz, chairColors, students = []) => {
    addCarraraRoundTableToParts(THREE, tablesParts, tx, tz, 0.44);
    const angles = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
    const chairPos = [];
    chairColors.forEach((col, idx) => {
      const ang = angles[idx % 4] + 0.35;
      const cx = tx + Math.sin(ang) * 0.64;
      const cz = tz + Math.cos(ang) * 0.64;
      const ry = ang + Math.PI;
      chairPos.push({ cx, cz, ry });
      addPerforatedChair(cx, cz, ry, col);
    });
    for (const st of students) {
      if (st.cupX !== undefined || st.cupZ !== undefined) {
        cups.pushTRS([tx + (st.cupX || 0.12), 0.742, tz + (st.cupZ || 0)]);
        addIcedCup(THREE, cups, st.drinkColor || 0x7c2d12, 0x22c55e);
        cups.pop();
      }
      const seat = st.chairIdx !== undefined ? chairPos[st.chairIdx % 4] : null;
      const sx = seat ? seat.cx : tx + st.x;
      const sz = seat ? seat.cz : tz + st.z;
      const sry = seat ? seat.ry : st.rotY;
      if (st.animKey) {
        const npc = createAnimatedSeatedStudent(THREE, studentMat, { ...st, name: st.animKey });
        npc.position.set(sx, 0, sz);
        npc.rotation.y = sry;
        seatedStudentsGroup.add(npc);
        animated[st.animKey] = npc;
      } else {
        staticStudentsParts.pushTRS([sx, 0, sz], [0, sry, 0]);
        addSeatedBodyToParts(THREE, staticStudentsParts, st, true);
        staticStudentsParts.pop();
      }
    }
    colliders.push(...kit.circleColliders(tx, tz, 0.92));
  };

  addCluster(-0.35, -2.35, [0xf4c414, 0x7ac11c, 0xf4c414, 0xf05a24], [
    {
      chairIdx: 3, shirt: 0xf8fafc, navyStripes: true, collar: 0x172554,
      pants: 0x111827, glasses: true, lean: 0.22, headPitch: 0.14, armPose: 'tableCup', cupX: -0.17, cupZ: -0.06, animKey: 'student87',
    },
    {
      chairIdx: 1, shirt: 0xf8fafc, pants: 0x0f172a,
      glasses: true, lean: 0.15, armPose: 'raiseCup', feetTucked: true, animKey: 'studentOpposite',
    },
  ]);
  addCluster(-3.45, -3.85, [0x7ac11c, 0x1578a8, 0xf05a24, 0xf4c414], [
    { chairIdx: 3, shirt: 0x7f1d1d, pants: 0x111827, hair: 0x92400e, longSleeve: true, legPose: 'crossed', cupX: -0.14, cupZ: -0.04 },
    { chairIdx: 1, shirt: 0x2563eb, pants: 0x475569, longHair: true, longSleeve: true, armPose: 'raiseCup' },
  ]);
  // bàn 3 lùi sang phải (bản gốc đặt xuyên vào cột bê tông thứ nhất)
  addCluster(-0.15, -4.35, [0xf05a24, 0xf4c414, 0x7ac11c, 0x1578a8], [
    { chairIdx: 2, shirt: 0xf1f5f9, collar: 0x94a3b8, pants: 0x60a5fa, armPose: 'phoneLap', lean: 0.2, headPitch: 0.2 },
  ]);
  addCluster(-2.65, -6.35, [0xf05a24, 0xf4c414, 0x7ac11c, 0x1578a8], [
    { chairIdx: 3, shirt: 0xf8fafc, collar: 0x94a3b8, longHair: true, cupX: -0.14, cupZ: 0 },
    { chairIdx: 1, shirt: 0x0f172a, pants: 0x334155, longHair: true, cupX: 0.14, cupZ: 0 },
  ]);
  addCluster(0.85, -5.85, [0xf4c414, 0x1578a8, 0xf05a24, 0x7ac11c], [
    { chairIdx: 3, shirt: 0x0d47a1, collar: 0xdc2626, pants: 0x0f172a, cupX: -0.14, cupZ: 0 },
  ]);

  // 9. Vách trong phải: cửa sổ rèm sáo gỗ nhìn sang ONE UMT HUB, băng ghế booth lưng bo tròn + ghế chữ U bọc nỉ +
  //    bàn tròn nhỏ + đôn tròn da xám + sinh viên ngồi, cổng vòm gỗ chữ nổi "O", "U" (pano_f_9, pano_r_9)
  const right = parts();
  if (isSolid('E')) {
    right.box(0.08, 2.35, 6.8, 0x1b7a9e, { pos: [PX - PT / 2 - 0.04, 1.85, -3.6] });
    for (let sy = 0.78; sy <= 2.95; sy += 0.16) right.box(0.12, 0.05, 6.8, 0xc89a62, { pos: [PX - PT / 2 - 0.08, sy, -3.6] });
  }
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
  if (!right.empty) group.add(right.mesh(ctx));

  // Băng ghế sofa dài lưng bo tròn vải nỉ muối tiêu xám + 2 ghế chữ U bọc nỉ (nâu kem & xanh bạc hà) + đôn tròn da xám
  const boothAndOttoman = new THREE.Group();
  boothAndOttoman.name = 'booth-and-ottoman';
  const melangeGrey = createMelangeFabricTexture(THREE, ctx, [138, 138, 136]);
  const melangeTaupe = createMelangeFabricTexture(THREE, ctx, [168, 145, 122]);
  const melangeSage = createMelangeFabricTexture(THREE, ctx, [154, 181, 170]);

  const boothSeat = new THREE.Mesh(
    buildRoundedSeatBlockGeo(THREE, { width: 5.6, depth: 0.76, height: 0.42, radius: 0.06, crease: false, segX: 6, segY: 4, segZ: 10 }),
    new THREE.MeshStandardMaterial({ color: 0x8b8a87, roughness: 0.45, metalness: 0.02 }),
  );
  boothSeat.position.set(6.48, 0, -3.5);
  boothSeat.userData.unityKeepTogether = true;
  boothAndOttoman.add(boothSeat);

  const boothBack = new THREE.Mesh(
    buildRoundedSeatBlockGeo(THREE, { width: 5.6, depth: 0.24, height: 0.46, radius: 0.105, crease: false, segX: 6, segY: 5, segZ: 10 }),
    new THREE.MeshStandardMaterial({ map: melangeGrey, roughness: 0.88, metalness: 0, envMapIntensity: 0.5 }),
  );
  boothBack.position.set(6.75, 0.36, -3.5);
  boothBack.userData.unityKeepTogether = true;
  boothAndOttoman.add(boothBack);

  // 2 bàn tròn đá Carrara nhỏ + 2 ghế đơn chữ U bọc nỉ + 1 ghế nhựa xanh cốm khu booth
  addCarraraRoundTableToParts(THREE, tablesParts, 5.42, -2.55, 0.36);
  addCarraraRoundTableToParts(THREE, tablesParts, 5.42, -4.45, 0.36);
  cups.pushTRS([5.42, 0.742, -4.45]);
  addIcedCup(THREE, cups, 0x16a34a, 0x22c55e);
  cups.pop();
  addPerforatedChair(5.15, -3.5, Math.PI * 0.4, 0x7ac11c);

  const tubTaupe = createLowTubArmchair(THREE, melangeTaupe, 'booth-tub-taupe');
  tubTaupe.position.set(4.68, 0, -2.55);
  const tubSage = createLowTubArmchair(THREE, melangeSage, 'booth-tub-sage');
  tubSage.position.set(4.68, 0, -4.45);
  const ottoman = createTerrazzoRoundOttoman(THREE);
  ottoman.position.set(5.95, 0, -0.35);
  boothAndOttoman.add(tubTaupe, tubSage, ottoman);
  group.add(boothAndOttoman);

  // Đóng gói & thêm toàn bộ bàn đá Carrara, ghế nhựa đục lỗ 4 màu và ly nước
  const tablesMesh = new THREE.Mesh(
    tablesParts.geometry(),
    new THREE.MeshStandardMaterial({ map: createCarraraMarbleTexture(THREE, ctx), vertexColors: true, roughness: 0.24, metalness: 0.08 }),
  );
  tablesMesh.name = 'carrara-round-tables';
  group.add(tablesMesh);

  const backPerf = createPerforatedShellTextures(THREE, ctx, true);
  const seatPerf = createPerforatedShellTextures(THREE, ctx, false);
  const cafeChairsGroup = new THREE.Group();
  cafeChairsGroup.name = 'perforated-cafe-chairs';
  const chairBacksMesh = new THREE.Mesh(
    chairBackParts.geometry(),
    new THREE.MeshStandardMaterial({ vertexColors: true, map: backPerf.map, bumpMap: backPerf.bumpMap, bumpScale: 0.005, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.36 }),
  );
  chairBacksMesh.name = 'chair-backs';
  chairBacksMesh.userData.unityKeepTogether = true;
  const chairSeatsMesh = new THREE.Mesh(
    chairSeatParts.geometry(),
    new THREE.MeshStandardMaterial({ vertexColors: true, map: seatPerf.map, bumpMap: seatPerf.bumpMap, bumpScale: 0.005, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.36 }),
  );
  chairSeatsMesh.name = 'chair-seats';
  chairSeatsMesh.userData.unityKeepTogether = true;
  const chairFramesMesh = new THREE.Mesh(
    chairFrameParts.geometry(),
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.36, metalness: 0.02 }),
  );
  chairFramesMesh.name = 'chair-frames';
  chairFramesMesh.userData.unityKeepTogether = true;
  cafeChairsGroup.add(chairBacksMesh, chairSeatsMesh, chairFramesMesh);
  group.add(cafeChairsGroup);

  const cupsMesh = cups.mesh(ctx, { outline: false });
  cupsMesh.userData.unityKeepTogether = true;
  group.add(cupsMesh);

  colliders.push(
    { x: 6.51, z: -3.5, w: 1.12, d: 5.8 },
    { x: 5.05, z: -2.55, w: 1.45, d: 0.76 },
    { x: 5.05, z: -4.45, w: 1.45, d: 0.76 },
    ...kit.circleColliders(5.95, -0.35, 0.68),
  );
  if (isSolid('E')) {
    colliders.push(
      { x: 6.65, z: 0.85, w: 0.95, d: 0.95 },
      { x: 6.65, z: 4.15, w: 0.95, d: 1.25 },
    );
  }

  // 5 bạn sinh viên ngồi khu booth & đôn tròn Terrazzo (gộp chung vào 1 mesh tĩnh)
  [
    // Bạn nữ hoodie xám trên băng ghế sofa
    { x: 6.36, z: -4.55, ry: -Math.PI / 2, shirt: 0xd1d5db, pants: 0x3b82f6, hoodie: true, longSleeve: true, longHair: true, legPose: 'crossed', armPose: 'phoneLap', lean: 0.16, headPitch: 0.22, seatY: 0.42 },
    // Bạn nam áo đen huy hiệu cờ đỏ trên băng ghế sofa
    { x: 6.36, z: -2.45, ry: -Math.PI / 2 + 0.12, shirt: 0x111827, pants: 0x0f172a, flagBadge: true, legPose: 'crossed', armPose: 'phoneLap', lean: 0.12, headPitch: 0.18, seatY: 0.42 },
    // Bạn nam áo polo UMT xanh cổ đỏ ngồi ghế chữ U nâu kem
    { x: 4.72, z: -2.55, ry: Math.PI / 2, shirt: 0x0d47a1, collar: 0xdc2626, pants: 0x0f172a, armPose: 'tableCup', lean: 0.18, seatY: 0.42 },
    // Bạn nam áo đen dài tay ngồi ghế chữ U xanh bạc hà
    { x: 4.72, z: -4.45, ry: Math.PI / 2, shirt: 0x0f172a, pants: 0x1e293b, longSleeve: true, armPose: 'tableCup', lean: 0.16, seatY: 0.42 },
    // Bạn nam hoodie đen sọc trắng vai, tất trắng sandal đen cúi xem điện thoại trên mép đôn tròn
    { x: 5.44, z: -0.35, ry: -Math.PI / 2, shirt: 0x111827, pants: 0x090d16, hoodie: true, longSleeve: true, whiteShoulderStripes: true, sandals: true, armPose: 'phoneLap', lean: 0.26, headPitch: 0.40, seatY: 0.43, legSpread: 0.12 },
  ].forEach((st) => {
    staticStudentsParts.pushTRS([st.x, 0, st.z], [0, st.ry, 0]);
    addSeatedBodyToParts(THREE, staticStudentsParts, st, true);
    staticStudentsParts.pop();
  });

  const staticStudentsMesh = new THREE.Mesh(staticStudentsParts.geometry(), studentMat);
  staticStudentsMesh.name = 'seated-students-static';
  staticStudentsMesh.userData.unityKeepTogether = true;
  seatedStudentsGroup.add(staticStudentsMesh);
  group.add(seatedStudentsGroup);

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
