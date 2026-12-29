// Sảnh Tầng 1 — ONE UMT HUB & Phòng Tiếp Đón (pano_*_6). Tách từ buildLobby1Scene() trong
// umt_3d_virtual_campus_tour_a_kh_ng_gian_3d.html, theo khuôn phòng (lib/rooms/contract.js).
import * as kit from './_lib/umt-kit.js';

export const meta = {
  id: 'lobby1',
  name: 'Sảnh Tầng 1',
  floor: 1,
  size: { w: 18.0, d: 12.6, h: 10.0 },
  doors: [
    // cửa kính chính "LỐI VÀO" ở hành lang phía phải (+X)
    { id: 'main', wall: 'E', offset: 0, width: 2.0, height: 2.6 },
    // sang ONE UMT HUB (phía sau vách kính Hub, +Z) – nối với onehub.main
    { id: 'hub', wall: 'S', offset: -1.75, width: 2.0, height: 2.6 },
  ],
  frames: [
    { id: 'f1', wall: 'N', offset: -6, y: 1.7, w: 1.6, h: 1.1 },
    { id: 'f2', wall: 'N', offset: -2, y: 1.7, w: 1.6, h: 1.1 },
    { id: 'f3', wall: 'N', offset: 2, y: 1.7, w: 1.6, h: 1.1 },
    { id: 'f4', wall: 'N', offset: 6, y: 1.7, w: 1.6, h: 1.1 },
    { id: 'f5', wall: 'W', offset: -4, y: 1.7, w: 1.6, h: 1.1 },
    { id: 'f6', wall: 'W', offset: 0, y: 1.7, w: 1.6, h: 1.1 },
    { id: 'f7', wall: 'W', offset: 4, y: 1.7, w: 1.6, h: 1.1 },
    { id: 'f8', wall: 'S', offset: 5, y: 1.7, w: 1.6, h: 1.1 },
    { id: 'f9', wall: 'S', offset: -6.5, y: 1.7, w: 1.6, h: 1.1 },
    { id: 'easel-hub', kind: 'standee', x: -0.15, y: 1.25, z: 1.16, rot: 180, w: 1.15, h: 1.62, standX: -0.15, standZ: 0.2 },
  ],
  spawn: { x: 0, z: 0, facing: 'N' },
  points: [
    {
      id: 'lob-welcome-lounge',
      title: 'Phòng Tiếp Đón Phụ Huynh - Học Sinh & Kệ Brochure Zíc-Zắc',
      tag: 'Khu Tư Vấn Tuyển Sinh',
      desc: 'Phòng kính sang trọng với biển hiệu xanh "PHÒNG TIẾP ĐÓN PHỤ HUYNH - HỌC SINH", tay nắm cửa gỗ sồi dài và kệ trưng bày brochure zíc-zắc màu đen đặt ngay vách kính. Bên trong bố trí 2 cụm bàn tròn tư vấn: bên phải là cô tư vấn viên áo vest kem đang hướng dẫn 2 bạn nam sinh viên trước vách lam gỗ đứng; bên trái là bàn tư vấn ghế nệm vàng nghệ cùng tranh khung cảnh tòa nhà UMT.',
      specs: [
        { label: 'Không gian', value: 'Vách kính & Lam gỗ sọc đứng' },
        { label: 'Hoạt động', value: '2 Bàn tròn Tư vấn Tuyển sinh' },
      ],
      x: -0.3, y: 1.55, z: -2.0, standX: -0.3, standZ: -0.3,
    },
    {
      id: 'lob-one-umt-poster',
      title: 'Bảng Giá Vẽ Gỗ "ONE UMT HUB — Điểm Đến Hỗ Trợ Sinh Viên"',
      tag: 'Trung tâm Hỗ trợ Sinh viên',
      desc: 'Bảng thông tin "ONE UMT HUB - Điểm đến hỗ trợ sinh viên từ nhập học đến tốt nghiệp" đặt trên giá vẽ gỗ 3 chân (Easel) ngay trước vách kính vát góc. Poster chia làm 3 cột: Thủ tục Học vụ, Thủ tục Tài chính và Thủ tục Hành chính kèm mã QR tra cứu nhanh.',
      specs: [
        { label: 'Vị trí', value: 'Tầng 1 - Tòa nhà Sáng Tạo UMT' },
        { label: 'Dịch vụ', value: 'Học vụ • Tài chính • Hành chính' },
      ],
      x: -0.15, y: 1.35, z: 1.85, standX: -0.15, standZ: 0.2,
    },
    {
      id: 'lob-hub-counter',
      title: 'Cửa Kính Nơ Đỏ, Quầy Tiếp Nhận & Cột Gỗ Tròn ONE UMT HUB',
      tag: 'Bên trong ONE UMT HUB',
      desc: 'Lối vào ONE UMT HUB nổi bật với đôi nơ nhung đỏ trang trí trên tay nắm cửa gỗ. Bên trong là quầy tiếp nhận xám hiện đại trưng bày bộ Mascot UMT, cờ Tổ quốc, sa bàn quy hoạch UMT và dòng chữ thân thiện "ONE UMT HUB - TỤI TUI Ở ĐÂY NÈ", kế bên khối trụ tròn ốp gỗ lớn và chậu cây xanh tươi mát.',
      specs: [
        { label: 'Điểm nhấn', value: 'Nơ đỏ cửa kính & Cột tròn gỗ' },
        { label: 'Quầy Hub', value: 'Mascot UMT & Bản đồ quy hoạch' },
      ],
      x: 1.65, y: 1.55, z: 2.8, standX: 1.4, standZ: 0.7,
    },
    {
      id: 'lob-left-corridor',
      title: 'Văn Phòng Mở ONE UMT HUB & Hành Lang Kính Cây Xanh',
      tag: 'Hành lang Phía Đông',
      desc: 'Dọc hành lang bên trái là vách kính nhìn suốt vào không gian làm việc mở của chuyên viên ONE UMT HUB với dãy bàn chữ L và vách ngăn nỉ xanh dương. Phía đối diện là bức tường cong ốp gỗ nâu đỏ dẫn ra khung cửa kính lớn ngập tràn ánh sáng với hàng chậu cây cảnh xanh mát.',
      specs: [
        { label: 'Bên trái', value: 'Khu bàn làm việc chuyên viên Hub' },
        { label: 'Cuối sảnh', value: 'Cửa kính lớn & Hàng cây xanh' },
      ],
      x: -4.8, y: 1.5, z: 1.5, standX: -2.6, standZ: 0.2,
    },
    {
      id: 'lob-right-corridor',
      title: 'Vách Lam Gỗ Ngang & Cửa Chính "LỐI VÀO" Tòa Nhà',
      tag: 'Hành lang Phía Tây',
      desc: 'Hành lang bên phải gây ấn tượng với hệ lam gỗ sồi chạy ngang bao quanh Phòng Tiếp Đón, đối diện là mảng tường gỗ nâu đỏ gắn các khối gỗ nổi nghệ thuật, dẫn thẳng ra tiền sảnh cửa kính chính có cổng chào xanh "LỐI VÀO" và standee thông tin học phí.',
      specs: [
        { label: 'Kiến trúc', value: 'Hệ lam gỗ ngang & Tường gỗ nổi' },
        { label: 'Tiền sảnh', value: 'Cửa kính LỐI VÀO & Standee' },
      ],
      x: 4.8, y: 1.5, z: -1.2, standX: 2.6, standZ: -0.2,
    },
    {
      id: 'lob-ceiling',
      title: 'Trần Phẳng Sáng Đồng Bộ & Hệ Đèn LED Âm Trần',
      tag: 'Kiến trúc Nội thất Sảnh',
      desc: 'Không gian Sảnh Tầng 1 được hoàn thiện với hệ trần phẳng sáng đồng bộ (#F1F5F9) cao 5.0m tích hợp lưới đèn LED âm trần phân bổ đều ánh sáng dịu mắt, kết hợp hài hòa cùng mặt sàn gạch đá Terrazzo xám sáng hiện đại.',
      specs: [
        { label: 'Trần sảnh', value: 'Trần phẳng sáng & Đèn LED âm trần' },
        { label: 'Mặt sàn', value: 'Đá Terrazzo xám sáng hiện đại' },
      ],
      x: 0, y: 4.35, z: 0, standX: 0, standZ: 0.4,
    },
  ],
  // Chữ vẽ trong phòng, admin sửa ở "Sửa phòng" > Nội dung (ctx.text)
  texts: {
    'easel.title': { label: 'Poster giá vẽ – tiêu đề', default: 'ONE UMT HUB', maxLength: 30 },
    'easel.subtitle': { label: 'Poster giá vẽ – dòng giới thiệu', default: 'ĐIỂM ĐẾN HỖ TRỢ SINH VIÊN – TỪ NHẬP HỌC ĐẾN TỐT NGHIỆP', maxLength: 100 },
    'easel.col1': { label: 'Poster giá vẽ – cột 1', default: 'THỦ TỤC HỌC VỤ', maxLength: 30 },
    'easel.col2': { label: 'Poster giá vẽ – cột 2', default: 'THỦ TỤC TÀI CHÍNH', maxLength: 30 },
    'easel.col3': { label: 'Poster giá vẽ – cột 3', default: 'HÀNH CHÍNH', maxLength: 30 },
    'easel.address': { label: 'Poster giá vẽ – địa chỉ', default: 'Tầng 1 - Tòa nhà Sáng tạo UMT', maxLength: 50 },
    'easel.hotline': { label: 'Poster giá vẽ – hotline', default: 'Hotline: (+84) 28 3636 9119', maxLength: 50 },
    'sign.entrance.title': { label: 'Biển cửa chính – dòng 1', default: 'LỐI VÀO', maxLength: 30 },
    'sign.entrance.sub': { label: 'Biển cửa chính – dòng 2', default: 'ENTRANCE', maxLength: 40 },
    'sign.hub.title': { label: 'Biển cửa sang Hub – dòng 1', default: 'ONE UMT HUB', maxLength: 30 },
    'sign.hub.sub': { label: 'Biển cửa sang Hub – dòng 2', default: 'Hỗ trợ sinh viên một cửa', maxLength: 40 },
    'sign.lounge.title': { label: 'Biển phòng tiếp đón – dòng 1', default: 'PHÒNG TIẾP ĐÓN', maxLength: 30 },
    'sign.lounge.sub': { label: 'Biển phòng tiếp đón – dòng 2', default: 'PHỤ HUYNH - HỌC SINH', maxLength: 40 },
    'sign.counter.title': { label: 'Biển quầy – dòng 1', default: 'ONE UMT HUB', maxLength: 30 },
    'sign.counter.sub': { label: 'Biển quầy – dòng 2', default: 'TỤI TUI Ở ĐÂY NÈ', maxLength: 40 },
  },
  displayZones: {
    'easel-hub': {
      label: 'Bảng giá vẽ ONE UMT HUB',
      textKeys: ['easel.title', 'easel.subtitle', 'easel.col1', 'easel.col2', 'easel.col3', 'easel.address', 'easel.hotline'],
      pointId: 'lob-one-umt-poster',
    },
  },
};

// Poster giá vẽ "ONE UMT HUB" (drawLobbyEaselPoster, chỉ giữ nội dung mặc định).
function createLobbyEaselPosterTexture(THREE, ctx) {
  const canvas = ctx.createCanvas(512, 720);
  const g = canvas.getContext('2d');
  const grad = g.createLinearGradient(0, 0, 0, 720);
  grad.addColorStop(0, '#7dd3fc');
  grad.addColorStop(0.5, '#bae6fd');
  grad.addColorStop(1, '#38bdf8');
  g.fillStyle = grad;
  g.fillRect(0, 0, 512, 720);

  g.fillStyle = '#0f172a';
  g.textAlign = 'center';
  g.font = '900 44px "Plus Jakarta Sans", sans-serif';
  ctx.fitText(g, ctx.text('easel.title'), 256, 105, { maxWidth: 490 });
  g.font = '700 15px "Plus Jakarta Sans", sans-serif';
  g.fillStyle = '#1e3a8a';
  ctx.fitText(g, ctx.text('easel.subtitle'), 256, 145, { maxWidth: 500, maxLines: 2 });

  const colHeaders = ['easel.col1', 'easel.col2', 'easel.col3'].map((k) => ctx.text(k));
  [24, 184, 344].forEach((cx, i) => {
    kit.drawRoundedRect(g, cx, 260, 144, 270, 14, '#e0f2fe', '#0284c7', 3);
    kit.drawRoundedRect(g, cx, 260, 144, 54, 12, '#0f172a');
    g.fillStyle = '#ffffff';
    g.font = '800 14px "Plus Jakarta Sans", sans-serif';
    ctx.fitText(g, colHeaders[i], cx + 72, 292, { maxWidth: 156, maxLines: 2 });
  });

  kit.drawRoundedRect(g, 24, 560, 320, 120, 14, '#0f172a');
  g.fillStyle = '#ffffff';
  g.font = '700 16px "Plus Jakarta Sans", sans-serif';
  ctx.fitText(g, ctx.text('easel.address'), 184, 605, { maxWidth: 300 });
  g.fillStyle = '#38bdf8';
  ctx.fitText(g, ctx.text('easel.hotline'), 184, 645, { maxWidth: 300 });

  kit.drawRoundedRect(g, 364, 560, 120, 120, 12, '#ffffff', '#0f172a', 3);
  g.fillStyle = '#0f172a';
  g.fillRect(380, 576, 88, 88);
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
  const glass = (w, h, d) => kit.box(THREE, ctx, w, h, d, 0xe0f2fe, { transparent: true, opacity: 0.28, outlineOpacity: 0.3 });

  // Sàn đá terrazzo xám sáng & trần phẳng đồng bộ
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), ctx.mat('floorTile', { color: 0xd6d3d1 }));
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);
  group.add(kit.createCeiling(THREE, ctx, W, L, H));

  // 4 tường; tường E là mặt kính tiền sảnh "LỐI VÀO"
  group.add(kit.buildWalls(THREE, ctx, meta, { color: ctx.palette.wall, glassWalls: ['E'] }).group);
  group.add(kit.buildFrames(THREE, ctx, { ...meta, frames: meta.frames.filter((f) => !meta.displayZones?.[f.id]) }));

  // Biển "LỐI VÀO" trên cửa chính và "ONE UMT HUB" trên cửa sang Hub
  const isOpen = (w) => meta.walls?.[w]?.kind === 'open';
  const signMat = (tex) => ctx.toon(ctx.palette.white, { map: tex });
  if (!isOpen('E')) {
    const entrySign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, 0.62),
      signMat(kit.createDoorSignTexture(THREE, ctx, ctx.text('sign.entrance.title'), ctx.text('sign.entrance.sub'), '#0284c7')),
    );
    add(entrySign, W / 2 - 0.13, 3.15, 0, kit.FACING_ROT.E);
  }
  if (!isOpen('S')) {
    const hubSign = new THREE.Mesh(
      new THREE.PlaneGeometry(1.8, 0.62),
      signMat(kit.createDoorSignTexture(THREE, ctx, ctx.text('sign.hub.title'), ctx.text('sign.hub.sub'), ctx.palette.navy)),
    );
    add(hubSign, 1.75, 3.15, L / 2 - 0.13, kit.FACING_ROT.S);
  }

  // Vách kính Phòng Tiếp Đón (-Z), biển xanh, kệ brochure (pano_f_6)
  add(glass(10.5, H, 0.08), 0, H / 2, -1.8);
  colliders.push({ x: 0, z: -1.8, w: 10.5, d: 0.12 });
  const loungeSign = kit.box(THREE, ctx, 1.3, 0.48, 0.06, 0xffffff, {
    map: kit.createDoorSignTexture(THREE, ctx, ctx.text('sign.lounge.title'), ctx.text('sign.lounge.sub'), '#0284c7'),
  });
  add(loungeSign, -2.5, 2.35, -1.75);
  add(kit.box(THREE, ctx, 0.45, 1.45, 0.45, 0x0f172a), -0.3, 0.72, -1.65);
  colliders.push({ x: -0.3, z: -1.65, w: 0.5, d: 0.5 });

  // 2 bàn tròn tư vấn + cô tư vấn viên
  [-2.2, 1.8].forEach((tx) => {
    const tbl = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.65, 0.74, 28), ctx.toon(0xd4a373));
    kit.addOutline(THREE, ctx, tbl, 0x78350f, 0.35);
    add(tbl, tx, 0.37, -3.6);
    colliders.push({ x: tx, z: -3.6, w: 1.3, d: 1.3 });
  });
  const counselor = kit.createCartoonPersonNPC(THREE, ctx, {
    shirtColor: 0xd6d3d1,
    pantsColor: 0x0f172a,
    longHair: true,
    glasses: true,
  });
  add(counselor, 0.9, 0, -3.5, Math.PI / 2);
  colliders.push({ x: 0.9, z: -3.5, w: 0.5, d: 0.5 });

  // Vách kính ONE UMT HUB (+Z) có cửa kính mở ở x = 0.75…2.75 thẳng hàng cửa 'hub' (pano_b_6)
  add(glass(6.5, H, 0.08), -2.5, H / 2, 1.8);
  add(glass(3.0, H, 0.08), 4.25, H / 2, 1.8);
  add(glass(2.0, H - 2.6, 0.08), 1.75, 2.6 + (H - 2.6) / 2, 1.8);
  colliders.push({ x: -2.5, z: 1.8, w: 6.5, d: 0.12 }, { x: 4.25, z: 1.8, w: 3.0, d: 0.12 });
  const doorTrim = kit.parts(THREE);
  [0.79, 2.71].forEach((px) => doorTrim.box(0.08, 2.6, 0.12, 0xd4a373, { pos: [px, 1.3, 1.8] }));
  // tay nắm gỗ dài gắn trên mặt trụ cửa (phía hành lang), không chìa vào lòng cửa x 0.83…2.67
  [0.79, 2.71].forEach((hx) => doorTrim.box(0.04, 1.55, 0.04, 0xc8965a, { pos: [hx, 1.12, 1.72] }));
  group.add(doorTrim.mesh(ctx, { outlineColor: 0x78350f, outlineOpacity: 0.35 }));

  // Nơ nhung đỏ buộc cạnh tay nắm, nằm ngoài lòng cửa (trên mặt kính cạnh trụ)
  const bows = [0.62, 2.88].map((bx) => add(kit.box(THREE, ctx, 0.28, 0.28, 0.12, 0xb91c1c), bx, 1.45, 1.68));

  // Giá vẽ gỗ 3 chân + poster ONE UMT HUB (quay về hành lang)
  // (chân sau chạm sàn ở z ≈ 1.65, cách mặt kính z = 1.76 → không xuyên vách)
  const hasFrame = (id) => (meta.frames || []).some((f) => f.id === id);
  if (hasFrame('easel-hub')) {
    add(kit.box(THREE, ctx, 1.15, 1.62, 0.06, 0x1e293b), -0.15, 1.25, 1.2);
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(1.15, 1.62),
      new THREE.MeshBasicMaterial({ map: createLobbyEaselPosterTexture(THREE, ctx) }),
    );
    plate.name = 'frame:easel-hub';
    plate.userData.keepWhenEmpty = true;
    add(plate, -0.15, 1.25, 1.16, Math.PI);
  } else {
    add(kit.box(THREE, ctx, 1.15, 1.62, 0.06, 0xffffff, { map: createLobbyEaselPosterTexture(THREE, ctx) }), -0.15, 1.25, 1.2);
  }
  const easel = kit.parts(THREE);
  easel.box(0.06, 1.9, 0.06, 0xd4a373, { pos: [-0.6, 0.92, 1.15], rot: [0, 0, -0.12] });
  easel.box(0.06, 1.9, 0.06, 0xd4a373, { pos: [0.3, 0.92, 1.15], rot: [0, 0, 0.12] });
  easel.box(0.06, 1.9, 0.06, 0xd4a373, { pos: [-0.15, 0.9, 1.4], rot: [-0.25, 0, 0] });
  easel.box(1.2, 0.06, 0.12, 0xc8965a, { pos: [-0.15, 0.42, 1.18] });
  group.add(easel.mesh(ctx, { outlineColor: 0x78350f, outlineOpacity: 0.35 }));
  colliders.push({ x: -0.15, z: 1.3, w: 1.2, d: 0.7 });

  // Khối trụ tròn ốp gỗ, quầy tiếp nhận xám, chậu cây (pano_b_6)
  const core = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.45, H, 36), ctx.toon(0xc89a62));
  kit.addOutline(THREE, ctx, core, 0x78350f, 0.35);
  kit.addColumnCap(THREE, core, 1.45, H / 2 - 0.255, 36);
  add(core, -0.8, H / 2, 3.8);
  colliders.push(...kit.circleColliders(-0.8, 3.8, 1.45));

  add(kit.box(THREE, ctx, 3.4, 0.96, 0.85, 0x6b7280), 4.5, 0.48, 4.2);
  colliders.push({ x: 4.5, z: 4.2, w: 3.4, d: 0.85 });
  const counterSign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.6, 0.6),
    signMat(kit.createDoorSignTexture(THREE, ctx, ctx.text('sign.counter.title'), ctx.text('sign.counter.sub'), ctx.palette.navy)),
  );
  add(counterSign, 4.5, 0.55, 4.2 - 0.43, Math.PI);
  // mascot, cờ đỏ trên quầy
  const deco = kit.parts(THREE);
  deco.box(0.18, 0.24, 0.16, 0xffffff, { pos: [3.6, 1.08, 4.2] });
  deco.box(0.22, 0.32, 0.04, 0xdc2626, { pos: [4.0, 1.12, 4.25] });
  deco.box(0.6, 0.04, 0.4, 0x86efac, { pos: [5.2, 0.98, 4.2] }); // sa bàn quy hoạch
  group.add(deco.mesh(ctx));

  add(kit.createLushPottedPlant(THREE, ctx, 1.2), -2.4, 0, 1.4);
  colliders.push({ x: -2.4, z: 1.4, w: 0.75, d: 0.75 });

  // Chuyển động tự chạy: cô tư vấn viên vẫy tay, nơ đỏ đung đưa
  const update = (dt, t) => {
    counselor.userData.rightArm.rotation.x = -0.75 + Math.sin(t * 2.4) * 0.14;
    bows.forEach((b, i) => {
      b.rotation.z = Math.sin(t * 1.8 + i) * 0.08;
    });
  };

  return { group, colliders, update };
}

// Ghi chú: giữ vách kính Phòng Tiếp Đón (2 bàn tròn, cô tư vấn, kệ brochure, biển xanh), vách kính
// ONE UMT HUB với giá vẽ poster, nơ đỏ, trụ tròn gỗ, quầy xám, chậu cây; trần cam đất, sàn terrazzo.
// Thêm: 4 tường (E là kính "LỐI VÀO"), lối cửa kính trong vách Hub thẳng hàng cửa 'hub' ở tường S,
// biển tên trên cửa, mascot/cờ/sa bàn trên quầy. Giá vẽ dựng lại bằng 3 chân thay khối hộp;
// giá vẽ lùi về z = 1.2 cho chân sau không xuyên kính;
// trụ gỗ dời sang x = -0.8, quầy sang x = 4.5 để chừa lối 2 m từ cửa kính Hub tới cửa 'hub'.
// Bỏ: nút đổi poster / bật tắt trang trí và biến trạng thái.
