// ONE UMT HUB — Trung Tâm Hỗ Trợ Sinh Viên Một Cửa (pano_*_7). Tách từ buildOneHubInteriorScene()
// trong umt_3d_virtual_campus_tour_a_kh_ng_gian_3d.html, theo khuôn phòng (lib/rooms/contract.js).
import * as kit from './_lib/umt-kit.js';

export const meta = {
  id: 'onehub',
  name: 'ONE UMT HUB',
  floor: 1,
  size: { w: 15.2, d: 9.2, h: 10.0 },
  doors: [
    // cửa kính "EXIT LỐI THOÁT" thông ra Sảnh Tầng 1 (phía phải, +X) – nối với lobby1.hub
    { id: 'main', wall: 'E', offset: -2.5, width: 2.0, height: 2.6 },
  ],
  frames: [
    { id: 'f1', wall: 'N', offset: 1.0, y: 1.7, w: 1.2, h: 0.9 },
    { id: 'f2', wall: 'N', offset: 5.9, y: 1.7, w: 1.6, h: 1.1 },
    { id: 'f3', wall: 'W', offset: 3.0, y: 1.7, w: 1.6, h: 1.1 },
    { id: 'f4', wall: 'W', offset: 0.6, y: 1.7, w: 1.6, h: 1.1 },
    { id: 'f5', wall: 'S', offset: -5.7, y: 1.8, w: 1.2, h: 1.0 },
    { id: 'standee-bank', kind: 'standee', x: -6.825, y: 0.86, z: 2.35, rot: -90, w: 0.72, h: 1.68, standX: -2.6, standZ: 1.25 },
    { id: 'standee-umt', kind: 'standee', x: -6.825, y: 0.86, z: 1.45, rot: -90, w: 0.72, h: 1.68, standX: -2.6, standZ: 1.25 },
    { id: 'wall-brand', kind: 'standee', x: -3.2, y: 1.8, z: -4.4, rot: 0, w: 6.8, h: 3.6, standX: -1.4, standZ: 1.1 },
  ],
  spawn: { x: 0.2, z: 1.35, facing: 'N' },
  points: [
    {
      id: 'hub-center-bay',
      title: 'Quầy Tư Vấn Sinh Viên & Vách Ngăn Nỉ Xanh Bo Tròn',
      tag: 'Khu Tư Vấn Một Cửa',
      desc: 'Khoang tư vấn trung tâm được ngăn cách bởi hệ vách nỉ tiêu âm màu xanh dương bo tròn viền đen có dán mã QR đánh giá dịch vụ. Phía trong là cô chuyên viên đeo kính đang giải đáp thủ tục trên laptop Dell cho hai bạn nữ sinh viên mặc áo đỏ đô và áo xanh da trời.',
      specs: [
        { label: 'Thiết kế', value: 'Vách nỉ xanh bo tròn + QR Code' },
        { label: 'Trang bị', value: 'Laptop Dell, Quả cầu tuyết & Kệ tài liệu' },
      ],
      x: 0.15, y: 1.35, z: -1.05, standX: 0.15, standZ: 1.35,
    },
    {
      id: 'hub-brand-wall',
      title: 'Tường Xanh "ONE UMT+" Chữ Nổi 3D & Dây Đèn Quả Cầu Thủy Tinh',
      tag: 'Điểm Nhấn Thương Hiệu',
      desc: 'Mảng tường thương hiệu màu xanh Teal nổi bật với bộ chữ nổi 3D phát sáng "ONE UMT+" (bên trong chữ O có tiểu cảnh mini và dấu cộng trang trí hoa). Phía trên thả trần 12 sợi dây đèn LED đom đóm gắn quả cầu thủy tinh trong suốt lung linh.',
      specs: [
        { label: 'Thương hiệu', value: 'Chữ nổi 3D ONE UMT+ phát sáng' },
        { label: 'Trang trí trần', value: '12 Dây đèn Fairy & Quả cầu thủy tinh' },
      ],
      x: -2.35, y: 2.05, z: -4.2, standX: -1.4, standZ: 1.1,
    },
    {
      id: 'hub-left-bays',
      title: 'Dãy 4 Khoang Tư Vấn & Standee Sacombank - UMT 0% Lãi Suất',
      tag: 'Hành Lang Phía Trái',
      desc: 'Dãy 4 khoang tư vấn liên tiếp với các bạn sinh viên mặc áo xanh UMT và áo trắng đang ngồi trên ghế nhựa đúc màu xanh rêu nhạt (sage green) chân sắt đen. Cuối lối đi là 2 tấm Standee chương trình "Trả góp lãi suất 0% Sacombank - UMT" cùng hệ tủ hồ sơ xám.',
      specs: [
        { label: 'Ghế ngồi', value: 'Ghế Sage Green chân đen' },
        { label: 'Cuối sảnh', value: '2 Standee Hỗ trợ Tài chính 0%' },
      ],
      x: -4.2, y: 1.35, z: -0.5, standX: -2.6, standZ: 1.25,
    },
    {
      id: 'hub-window-blinds',
      title: 'Bục Ghế Ngồi Chờ Xám, Hộp Cột Gỗ & Rèm Sáo Gỗ Ngang',
      tag: 'Dãy Cửa Sổ Nhìn Ra Lounge',
      desc: 'Hệ khung cửa sổ lớn ốp gỗ sồi sáng màu kết hợp bục ghế ngồi chờ màu xám tích hợp ổ cắm điện đồng ở mặt trước. Lớp kính dán chữ "ONE UMT" đi kèm hệ rèm sáo gỗ ngang nhìn xuyên ra khu vực bàn ghế sắc màu của Student Lounge bên ngoài.',
      specs: [
        { label: 'Tiện ích chờ', value: 'Bục ghế xám dài + Ổ cắm điện' },
        { label: 'Cửa sổ', value: 'Rèm sáo gỗ ngang & Decal ONE UMT' },
      ],
      x: 0.2, y: 1.45, z: 3.85, standX: 0.2, standZ: 1.15,
    },
    {
      id: 'hub-right-peach',
      title: 'Quầy Kệ Cong Hoa Đào, Mascot UMT, Cột Tròn Gỗ & Cửa Ra Sảnh',
      tag: 'Khu Tiếp Đón Phía Phải',
      desc: 'Phía bên phải phòng nổi bật với khối cột tròn lớn ốp gỗ sồi kèm chậu cây xanh mát và gấu bông trên kệ. Phía cuối là hệ tủ kệ cong màu xám trưng bày bình hoa đào hồng rực rỡ, cờ Tổ quốc, bộ Mascot UMT và cửa kính có biển "EXIT LỐI THOÁT" thông ra Sảnh Tầng 1.',
      specs: [
        { label: 'Trang trí', value: 'Bình Hoa Đào + Cờ Đỏ + Mascot UMT' },
        { label: 'Lối thông', value: 'Cửa kính ra Sảnh Tầng 1' },
      ],
      x: 5.2, y: 1.45, z: 0.2, standX: 2.4, standZ: 1.15,
    },
  ],
  // Chữ vẽ trong phòng, admin sửa ở "Sửa phòng" > Nội dung (ctx.text)
  texts: {
    'standee.bank.name': { label: 'Standee ngân hàng – tên', default: 'Sacombank', maxLength: 20 },
    'standee.bank.offer': { label: 'Standee ngân hàng – ưu đãi', default: 'TRẢ GÓP LÃI SUẤT 0%', maxLength: 30 },
    'standee.bank.line1': { label: 'Standee ngân hàng – dòng giữa 1', default: 'Đồng hành cùng', maxLength: 30 },
    'standee.bank.line2': { label: 'Standee ngân hàng – dòng giữa 2', default: 'SINH VIÊN UMT', maxLength: 30 },
    'standee.bank.button': { label: 'Standee ngân hàng – nút', default: 'TRẢ GÓP 100%', maxLength: 24 },
    'standee.umt.offer': { label: 'Standee UMT+ – ưu đãi', default: '0% LÃI SUẤT', maxLength: 24 },
    'standee.umt.line1': { label: 'Standee UMT+ – dòng 1', default: 'Hỗ trợ tài chính học phí', maxLength: 40 },
    'standee.umt.line2': { label: 'Standee UMT+ – dòng 2', default: 'Thủ tục nhanh tại ONE HUB', maxLength: 40 },
  },
  displayZones: {
    'standee-bank': {
      label: 'Standee Ngân hàng Sacombank 0%',
      textKeys: [],
      pointId: 'hub-left-bays',
    },
    'standee-umt': {
      label: 'Standee Hỗ trợ tài chính UMT+',
      textKeys: [],
      pointId: 'hub-left-bays',
    },
    'wall-brand': {
      label: 'Tường thương hiệu ONE UMT+',
      textKeys: [],
      pointId: 'hub-brand-wall',
      attachedWall: 'N',
    },
  },
};

// ------------------------------------------------------------------ texture riêng của phòng

// Tường xanh teal chữ nổi "ONE UMT+" (createOneHubTealWallTexture)
function createOneHubTealWallTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(1024, 512);
  const g = canvas.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 1024, 512);
  grad.addColorStop(0, '#166d8f');
  grad.addColorStop(0.5, '#1e84ab');
  grad.addColorStop(1, '#156585');
  g.fillStyle = grad;
  g.fillRect(0, 0, 1024, 512);
  [220, 520, 820].forEach((lx) => {
    const rg = g.createRadialGradient(lx, 80, 10, lx, 220, 260);
    rg.addColorStop(0, 'rgba(255, 255, 255, 0.26)');
    rg.addColorStop(1, 'rgba(255, 255, 255, 0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 1024, 512);
  });
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = '900 132px "Plus Jakarta Sans", sans-serif';
  g.fillStyle = 'rgba(8, 47, 73, 0.65)';
  g.fillText('ONE UMT', 518, 268);
  g.fillStyle = '#ffffff';
  g.fillText('ONE UMT', 510, 252);
  g.lineWidth = 4;
  g.strokeStyle = '#e0f2fe';
  g.strokeText('ONE UMT', 510, 252);
  // tiểu cảnh trong chữ O
  g.fillStyle = '#f59e0b';
  g.beginPath();
  g.arc(216, 264, 16, 0, Math.PI * 2);
  g.fill();
  // dấu "+" hoa đỏ
  const px = 838;
  const py = 188;
  g.fillStyle = '#ef4444';
  g.fillRect(px - 22, py - 7, 44, 14);
  g.fillRect(px - 7, py - 22, 14, 44);
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.arc(px, py, 8, 0, Math.PI * 2);
  g.fill();
  return kit.canvasTexture(THREE, canvas);
}

// Standee Sacombank / UMT 0% lãi suất (createOneHubStandeeTexture)
function createOneHubStandeeTexture(THREE, ctx, type = 'sacombank') {
  const canvas = ctx.createCanvas(256, 512);
  const g = canvas.getContext('2d');
  g.fillStyle = '#ffffff';
  g.fillRect(0, 0, 256, 512);
  g.textAlign = 'center';
  if (type === 'sacombank') {
    kit.drawRoundedRect(g, 8, 8, 240, 96, 12, '#0284c7');
    g.fillStyle = '#ffffff';
    g.font = '900 26px "Plus Jakarta Sans", sans-serif';
    ctx.fitText(g, ctx.text('standee.bank.name'), 128, 62, { maxWidth: 224 });
    g.fillStyle = '#dc2626';
    g.font = '800 18px "Plus Jakarta Sans", sans-serif';
    ctx.fitText(g, ctx.text('standee.bank.offer'), 128, 150, { maxWidth: 240, maxLines: 2 });
    kit.drawRoundedRect(g, 20, 180, 216, 150, 14, '#e0f2fe', '#0284c7', 3);
    g.fillStyle = '#0f172a';
    g.font = '700 16px "Plus Jakarta Sans", sans-serif';
    ctx.fitText(g, ctx.text('standee.bank.line1'), 128, 235, { maxWidth: 204 });
    g.fillStyle = '#0284c7';
    g.font = '900 28px "Plus Jakarta Sans", sans-serif';
    ctx.fitText(g, ctx.text('standee.bank.line2'), 128, 275, { maxWidth: 244 });
    kit.drawRoundedRect(g, 36, 365, 184, 48, 24, '#e11d48');
    g.fillStyle = '#ffffff';
    g.font = '800 16px "Plus Jakarta Sans", sans-serif';
    ctx.fitText(g, ctx.text('standee.bank.button'), 128, 395, { maxWidth: 170 });
    g.fillStyle = '#1e3a8a';
    g.fillRect(0, 468, 256, 44);
  } else {
    kit.drawRoundedRect(g, 8, 8, 240, 80, 12, '#f0f9ff');
    g.fillStyle = '#0284c7';
    g.font = '900 28px "Plus Jakarta Sans", sans-serif';
    g.fillText('UMT+', 128, 58);
    g.fillStyle = '#1e3a8a';
    g.font = '900 24px "Plus Jakarta Sans", sans-serif';
    ctx.fitText(g, ctx.text('standee.umt.offer'), 128, 138, { maxWidth: 240 });
    g.fillStyle = '#475569';
    g.font = '700 14px "Plus Jakarta Sans", sans-serif';
    ctx.fitText(g, ctx.text('standee.umt.line1'), 128, 172, { maxWidth: 240 });
    ctx.fitText(g, ctx.text('standee.umt.line2'), 128, 198, { maxWidth: 240 });
    kit.drawRoundedRect(g, 24, 240, 208, 210, 16, '#dbeafe', '#38bdf8', 3);
    g.fillStyle = '#0284c7';
    g.font = '900 22px "Plus Jakarta Sans", sans-serif';
    g.fillText('YOU MAKE', 128, 330);
    g.fillText('TOMORROW', 128, 362);
  }
  return kit.canvasTexture(THREE, canvas);
}

// ------------------------------------------------------------------ đồ vật riêng (thêm vào khối gộp)

// Vách nỉ xanh bo viền đen + nhãn QR (createRoundedBluePartitionScreen)
function addBluePartition(p, x, z) {
  p.pushTRS([x, 0, z]);
  p.box(0.055, 1.12, 1.38, 0x4389b0, { pos: [0, 0.56, 0] });
  p.box(0.065, 0.045, 1.38, 0x0f172a, { pos: [0, 1.13, 0] });
  p.box(0.065, 1.12, 0.045, 0x0f172a, { pos: [0, 0.56, 0.68] });
  p.box(0.065, 1.12, 0.045, 0x0f172a, { pos: [0, 0.56, -0.68] });
  p.box(0.068, 0.16, 0.11, 0xffffff, { pos: [0, 0.94, 0.46] });
  p.pop();
}

// Ghế nhựa xanh rêu chân sắt đen (createSageGreenHubChair)
function addSageGreenChair(p, x, z) {
  p.pushTRS([x, 0, z]);
  p.box(0.46, 0.045, 0.44, 0x9aa387, { pos: [0, 0.44, 0] });
  p.box(0.45, 0.38, 0.04, 0x9aa387, { pos: [0, 0.65, 0.2], rot: [0.1, 0, 0] });
  [[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]].forEach(([lx, lz]) =>
    p.cyl(0.014, 0.011, 0.44, 6, 0x1e293b, { pos: [lx, 0.22, lz] }),
  );
  p.pop();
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
  const glow = (color) => new THREE.MeshBasicMaterial({ color }); // bóng đèn tự phát sáng

  // 1. Sàn thảm xám be, trần phẳng đồng bộ + lưới đèn LED âm trần
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), ctx.mat('floorCarpet', { map: kit.createOneHubCarpetTexture(THREE, ctx), repeat: [W / 1.2, L / 1.2] }));
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);
  group.add(kit.createCeiling(THREE, ctx, W, L, H));

  // 3. Tường (kem), mảng teal "ONE UMT+" và nẹp gỗ đứng ở tường trước (N)
  const isOpen = (w) => meta.walls?.[w]?.kind === 'open';
  group.add(kit.buildWalls(THREE, ctx, meta, { color: 0xf3efe6 }).group);
  const hasFrame = (id) => (meta.frames || []).some((f) => f.id === id);
  group.add(kit.buildFrames(THREE, ctx, { ...meta, frames: meta.frames.filter((f) => !meta.displayZones?.[f.id]) }));

  if (!isOpen('N')) {
    const brandH = Math.min(H, 5.0);
    const tealWall = new THREE.Mesh(new THREE.PlaneGeometry(6.8, brandH), ctx.toon('#ffffff', { map: createOneHubTealWallTexture(THREE, ctx) }));
    if (hasFrame('wall-brand')) {
      tealWall.name = 'frame:wall-brand';
      tealWall.userData.keepWhenEmpty = true;
    }
    add(tealWall, -3.2, brandH / 2, -L / 2 + 0.11);
    const strips = kit.parts(THREE);
    if (H > brandH) {
      strips.box(6.8, H - brandH, 0.01, 0x156384, { pos: [-3.2, brandH + (H - brandH) / 2, -L / 2 + 0.108] });
    }
    for (let tx = 1.9; tx <= 3.6; tx += 0.68) strips.box(0.05, H - 0.1, 0.04, 0xc8965a, { pos: [tx, H / 2, -L / 2 + 0.12] });
    group.add(strips.mesh(ctx, { outline: false }));
  }

  // Dây đèn đom đóm: 12 sợi, quả cầu thủy tinh, lõi vàng nhấp nháy (update)
  const wires = kit.parts(THREE);
  const orbPos = [];
  for (let i = 0; i < 12; i++) {
    const fx = -3.6 + i * 0.58;
    const dropLen = (H - 4.15) + (i % 3) * 0.22;
    wires.cyl(0.005, 0.005, dropLen, 4, 0xfef08a, { pos: [fx, H - dropLen / 2, -3.35] });
    orbPos.push([fx, H - dropLen - 0.07, -3.35]);
  }
  group.add(wires.mesh(ctx, { outline: false }));
  const globes = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.065, 12, 8),
    ctx.toon('#ffffff', { transparent: true, opacity: 0.45, depthWrite: false }),
    12,
  );
  const cores = new THREE.InstancedMesh(new THREE.SphereGeometry(0.032, 8, 6), glow(0xfde047), 12);
  const m4 = new THREE.Matrix4();
  orbPos.forEach(([x, y, z], i) => {
    globes.setMatrixAt(i, m4.makeTranslation(x, y, z));
    cores.setMatrixAt(i, m4.makeTranslation(x, y, z));
  });
  group.add(globes, cores);

  // 4. Trụ tròn ốp gỗ sồi + chậu cây (pano_f_7, pano_r_7)
  const core = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, H, 36), ctx.toon(0xc89a62));
  kit.addOutline(THREE, ctx, core, 0x78350f, 0.35);
  kit.addColumnCap(THREE, core, 1.35, H / 2 - 0.255, 36);
  add(core, 3.45, H / 2, -1.75);
  colliders.push(...kit.circleColliders(3.45, -1.75, 1.35));
  add(kit.createLushPottedPlant(THREE, ctx, 1.12), 2.68, 0, -0.48);
  colliders.push({ x: 2.68, z: -0.48, w: 0.7, d: 0.7 });

  // 5. Quầy tư vấn dài, 5 vách nỉ xanh, đồ trên bàn
  const desk = kit.parts(THREE);
  desk.box(6.8, 0.045, 1.25, 0xf8fafc, { pos: [-1.52, 0.74, -1.35] });
  desk.box(6.7, 0.7, 0.06, 0x94a3b8, { pos: [-1.52, 0.35, -1.55] });
  [-4.85, -3.25, -1.65, -0.55, 0.85].forEach((px) => addBluePartition(desk, px, -1.15));
  desk.box(0.48, 0.05, 0.46, 0x0f172a, { pos: [0.15, 0.44, -2.25] }); // đệm ghế cô chuyên viên
  desk.box(0.46, 0.52, 0.05, 0x111827, { pos: [0.15, 0.72, -2.46] }); // lưng ghế
  desk.cyl(0.03, 0.03, 0.42, 14, 0x334155, { pos: [0.15, 0.21, -2.25] });
  desk.cyl(0.24, 0.24, 0.03, 18, 0x0f172a, { pos: [0.15, 0.015, -2.25] });
  desk.box(0.36, 0.24, 0.02, 0x111827, { pos: [0.15, 0.92, -1.48] }); // laptop Dell
  desk.box(0.24, 0.18, 0.14, 0x1e3a8a, { pos: [-0.38, 0.85, -1.42] });
  desk.sphere(0.055, 10, 8, 0xe0f2fe, { pos: [0.28, 0.82, -1.12] }); // quả cầu tuyết
  desk.box(0.18, 0.24, 0.16, 0x1d4ed8, { pos: [1.12, 0.88, -1.25] });
  group.add(desk.mesh(ctx, { outlineColor: 0x0f172a, outlineOpacity: 0.45 }));
  const dellLogo = new THREE.Mesh(new THREE.CircleGeometry(0.022, 12), ctx.toon(0xe2e8f0));
  add(dellLogo, 0.15, 0.92, -1.468);
  colliders.push({ x: -1.52, z: -1.35, w: 6.8, d: 1.25 });
  [-4.85, -3.25, -1.65, -0.55, 0.85].forEach((px) => colliders.push({ x: px, z: -1.15, w: 0.1, d: 1.38 }));
  colliders.push({ x: 0.15, z: -2.2, w: 0.6, d: 0.6 });

  // Cô chuyên viên đeo kính (quay mặt +Z về phía sinh viên)
  const advisor = kit.createCartoonPersonNPC(THREE, ctx, {
    shirtColor: 0x0f4c81,
    collarColor: 0x1e293b,
    pantsColor: 0x0f172a,
    longHair: true,
    glasses: true,
    seated: true,
    seatY: 0.45,
    rightArmRot: [-0.75, -0.15, 0],
    leftArmRot: [-0.75, 0.15, 0],
  });
  add(advisor, 0.15, 0, -2.05);

  // Sinh viên ngồi ghế xanh rêu quay vào khoang (-Z)
  const chairs = kit.parts(THREE);
  const students = [
    { x: -0.18, shirt: 0x991b1b, collar: 0x7f1d1d, pants: 0x111827, hair: 0x9a3412, glasses: true, s: 1.02, anim: true },
    { x: 0.42, shirt: 0x2584c7, collar: 0x0284c7, pants: 0x1e293b, hair: 0x090d16, longHair: true, s: 1.0 },
    { x: -1.05, shirt: 0x0d47a1, collar: 0x0d47a1, hair: 0x111827, longHair: true, s: 0.98 },
    { x: -2.15, shirt: 0x0d47a1, collar: 0x0d47a1, hair: 0x111827, longHair: true, s: 0.98 },
    { x: -2.85, shirt: 0xf8fafc, collar: 0xe2e8f0, hair: 0x111827, longHair: false, s: 0.98 },
    { x: -4.05, shirt: 0x1d4ed8, collar: 0x1d4ed8, hair: 0x111827, longHair: false, s: 0.98 },
    { x: 1.48, shirt: 0x0d47a1, collar: 0xdc2626, pants: 0x93c5fd, hair: 0x111827, s: 1.0, rot: 0.15, arm: -0.85 },
  ];
  let redShirtStudent = null;
  for (const st of students) {
    addSageGreenChair(chairs, st.x, -0.68);
    const arm = st.arm || -0.78;
    const npc = kit.createCartoonPersonNPC(THREE, ctx, {
      shirtColor: st.shirt,
      collarColor: st.collar,
      pantsColor: st.pants !== undefined ? st.pants : 0x0f172a,
      hairColor: st.hair,
      longHair: st.longHair,
      glasses: st.glasses,
      seated: true,
      seatY: 0.45,
      rightArmRot: [arm, 0, 0],
      leftArmRot: [arm, 0, 0],
      merge: !st.anim,
    });
    add(npc, st.x, 0, -0.68, Math.PI + (st.rot || 0));
    if (st.anim) redShirtStudent = npc;
  }
  group.add(chairs.mesh(ctx, { outlineColor: 0x334155, outlineOpacity: 0.38 }));
  colliders.push({ x: -1.3, z: -0.65, w: 6.3, d: 0.6 });

  // 6. Tường cửa sổ phía sau (S): bục ghế xám, ổ cắm đồng, cột hộp gỗ, rèm sáo gỗ, decal "ONE UMT"
  const back = kit.parts(THREE);
  back.box(7.8, 0.05, 0.82, 0x8d959e, { pos: [0.4, 0.46, 3.72] });
  back.box(7.7, 0.44, 0.76, 0x646b73, { pos: [0.4, 0.22, 3.74] });
  [-1.8, 0.15, 2.2].forEach((ox) => back.box(0.12, 0.07, 0.02, 0xb45309, { pos: [ox, 0.24, 3.35] }));
  [-3.55, -0.85, 2.35, 4.35].forEach((px) => back.box(0.68, H, 0.92, 0xc89a62, { pos: [px, H / 2, 3.75] }));
  back.box(0.09, H, 0.88, 0xd4a373, { pos: [0.55, H / 2, 3.7] });
  group.add(back.mesh(ctx));
  colliders.push({ x: 0.4, z: 3.72, w: 7.8, d: 0.82 });
  [-3.55, -0.85, 2.35, 4.35].forEach((px) => colliders.push({ x: px, z: 3.75, w: 0.68, d: 0.92 }));
  colliders.push({ x: 0.55, z: 3.7, w: 0.1, d: 0.88 });

  // khung kính nhìn ra Student Lounge (mảng sáng sau rèm)
  if (!isOpen('S') && meta.walls?.S?.kind !== 'glass') {
    const lounge = new THREE.Mesh(new THREE.PlaneGeometry(8.4, H - 0.5), ctx.toon(0xe0f2fe));
    add(lounge, 0.4, H / 2 + 0.2, L / 2 - 0.11, Math.PI);
  }
  const blinds = kit.parts(THREE);
  for (let by = 0.58; by <= H - 0.18; by += 0.13) blinds.box(7.6, 0.045, 0.06, 0xb99c6b, { pos: [0.4, by, 4.05] });
  group.add(blinds.mesh(ctx, { outlineColor: 0x78350f, outlineOpacity: 0.22 }));
  const decal = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.28),
    ctx.toon('#ffffff', { map: kit.createDoorSignTexture(THREE, ctx, 'TMU ENO', '', '#ffffff'), transparent: true, opacity: 0.85 }),
  );
  add(decal, -0.15, 1.68, 4.01, Math.PI);

  // 7. Đầu trái (W): tủ hồ sơ xám + 2 standee tài chính (pano_l_7)
  const cabinets = kit.parts(THREE);
  cabinets.box(3.2, 0.92, 0.78, 0x787f87, { pos: [-5.45, 0.46, 3.72] });
  cabinets.box(3.26, 0.05, 0.82, 0x9ca3af, { pos: [-5.45, 0.94, 3.72] });
  colliders.push({ x: -5.45, z: 3.72, w: 3.26, d: 0.82 });
  [
    { id: 'standee-bank', z: 2.35, type: 'sacombank' },
    { id: 'standee-umt', z: 1.45, type: 'umt' },
  ].forEach(({ id, z, type }) => {
    if (hasFrame(id)) {
      add(kit.box(THREE, ctx, 0.04, 1.68, 0.72, 0x1e293b), -6.85, 0.86, z);
      const plate = new THREE.Mesh(
        new THREE.PlaneGeometry(0.72, 1.68),
        new THREE.MeshBasicMaterial({ map: createOneHubStandeeTexture(THREE, ctx, type) }),
      );
      plate.name = `frame:${id}`;
      plate.userData.keepWhenEmpty = true;
      add(plate, -6.825, 0.86, z, Math.PI / 2);
    } else {
      add(kit.box(THREE, ctx, 0.04, 1.68, 0.72, 0xffffff, { map: createOneHubStandeeTexture(THREE, ctx, type) }), -6.85, 0.86, z);
    }
  });
  colliders.push({ x: -6.85, z: 2.35, w: 0.3, d: 0.8 }, { x: -6.85, z: 1.45, w: 0.3, d: 0.8 });

  // 8. Đầu phải (E): tủ xám áp tường với cờ, mascot, thiệp "Welcome"; quầy cong hoa đào
  cabinets.box(0.75, 0.95, 2.2, 0x6b7280, { pos: [7.1, 0.475, 3.35] });
  cabinets.box(0.8, 0.05, 2.26, 0x9ca3af, { pos: [7.1, 0.97, 3.35] });
  cabinets.box(0.04, 0.32, 0.22, 0xdc2626, { pos: [7.2, 1.18, 2.65] }); // cờ đỏ
  cabinets.box(0.16, 0.24, 0.18, 0xffffff, { pos: [7.1, 1.12, 2.45] }); // mascot
  cabinets.box(0.04, 0.22, 0.32, 0x0284c7, { pos: [7.2, 1.1, 2.95] }); // thiệp Welcome to One UMT
  colliders.push({ x: 7.1, z: 3.35, w: 0.8, d: 2.26 });
  cabinets.box(0.85, 0.96, 2.65, 0x6b7280, { pos: [7.05, 0.48, 0.55] });
  cabinets.box(0.9, 0.05, 2.7, 0x9ca3af, { pos: [7.05, 0.98, 0.55] });
  colliders.push({ x: 7.05, z: 0.55, w: 0.9, d: 2.7 });
  group.add(cabinets.mesh(ctx));

  // Bình hoa đào hồng trên quầy
  const peach = kit.parts(THREE);
  peach.pushTRS([6.95, 1.02, 0.35]);
  peach.cyl(0.08, 0.1, 0.26, 12, 0x15803d, { pos: [0, 0.13, 0] });
  for (let b = 0; b < 5; b++) {
    peach.cyl(0.012, 0.018, 0.65, 5, 0x451a03, {
      pos: [((b % 2) - 0.5) * 0.08, 0.42, (b - 2) * 0.12],
      rot: [(b - 2) * 0.28, 0, ((b % 2) - 0.5) * 0.25],
    });
  }
  const blossom = [0xf472b6, 0xfb7185, 0xf9a8d4, 0xe11d48];
  for (let q = 0; q < 18; q++) {
    peach.box(0.09, 0.09, 0.09, blossom[q % 4], { pos: [((q % 3) - 1) * 0.12, 0.35 + (q % 5) * 0.11, (q - 9) * 0.055] });
  }
  peach.pop();
  group.add(peach.mesh(ctx, { outline: false }));

  // Biển xanh "EXIT LỐI THOÁT" trên cửa chính
  if (!isOpen('E')) {
    const exitSign = new THREE.Mesh(
      new THREE.PlaneGeometry(0.9, 0.34),
      ctx.toon(ctx.palette.white, { map: kit.createDoorSignTexture(THREE, ctx, 'EXIT', 'LỐI THOÁT', '#16a34a') }),
    );
    add(exitSign, W / 2 - 0.13, 2.85, -2.5, kit.FACING_ROT.E);
  }

  // Chuyển động tự chạy: lõi đèn đom đóm nhấp nháy, cô chuyên viên & bạn áo đỏ quay đầu
  const s4 = new THREE.Matrix4();
  const update = (dt, t) => {
    orbPos.forEach(([x, y, z], i) => {
      const pulse = 0.75 + Math.sin(t * 3.2 + i * 0.9) * 0.25;
      s4.makeScale(pulse, pulse, pulse).setPosition(x, y, z);
      cores.setMatrixAt(i, s4);
    });
    cores.instanceMatrix.needsUpdate = true;
    advisor.userData.headGroup.rotation.y = Math.sin(t * 1.8) * 0.14;
    redShirtStudent.userData.headGroup.rotation.y = Math.cos(t * 1.5) * 0.1;
  };

  return { group, colliders, update };
}

// Ghi chú: giữ thảm xám be, tường teal "ONE UMT+", 12 dây đèn quả cầu, trụ gỗ tròn + chậu cây, quầy tư vấn
// dài với 5 vách nỉ xanh, cô chuyên viên + 7 sinh viên trên ghế xanh rêu, bục ghế xám + cột gỗ + rèm sáo,
// decal "TMU ENO", tủ xám + 2 standee tài chính, quầy hoa đào, cờ, mascot.
// Đổi: tường dựng lại bằng kit.buildWalls (cửa 'main' ở tường E thay cho cửa kính đứng giữa phòng, có biển
// EXIT); quầy hoa đào và tủ xám bên phải áp sát tường E để chừa lối ≥ 1.5 m từ cửa vào; nẹp gỗ đứng chỉ
// còn sau trụ gỗ để chừa chỗ khung f1. Sinh viên không cử động được gộp thành 1 mesh/người.
// Bỏ: nút bật/tắt dây đèn, đổi góc rèm, biến trạng thái; dải chữ trắng ẩn (visible = false) của bản gốc.
