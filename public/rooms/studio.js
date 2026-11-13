// Phòng Studio UMT — Media & Production Studio (pano_*_3). Tách từ buildStudioScene() trong
// umt_3d_virtual_campus_tour_a_kh_ng_gian_3d.html, theo khuôn phòng (lib/rooms/contract.js).
import * as kit from './_lib/umt-kit.js';

export const meta = {
  id: 'studio',
  name: 'Phòng Studio UMT',
  floor: 3,
  size: { w: 13.6, d: 15.2, h: 4.2 },
  doors: [
    // cửa kính "STUDIO" ở góc sau của tường +Z (x = -4.4), tại chỗ cửa trong bản gốc
    { id: 'main', wall: 'S', offset: 4.4, width: 2.0, height: 2.6 },
  ],
  frames: [
    { id: 'f1', wall: 'W', offset: 3, y: 1.8, w: 1.2, h: 0.9 },
    { id: 'f2', wall: 'W', offset: -1, y: 1.8, w: 1.2, h: 0.9 },
    { id: 'f3', wall: 'W', offset: -4.5, y: 1.8, w: 1.2, h: 0.9 },
    { id: 'f4', wall: 'E', offset: -3, y: 1.8, w: 1.2, h: 0.9 },
    { id: 'f5', wall: 'E', offset: 1, y: 1.8, w: 1.2, h: 0.9 },
    { id: 'f6', wall: 'E', offset: 4.5, y: 1.8, w: 1.2, h: 0.9 },
  ],
  spawn: { x: 0.2, z: 1.8, facing: 'N' },
  points: [
    {
      id: 'stu-cyc',
      title: 'Phông Trắng Vô Cực (Cyclorama) & Mẫu Cầm Mascot UMT',
      tag: 'Khu vực Chụp Chính',
      desc: 'Phông trắng vô cực (Infinity Cove / Cyclorama) được xử lý bo cong liền mạch giữa sàn và tường giúp triệt tiêu góc khuất bóng đổ. Ở chính giữa là bạn nữ sinh viên ngồi trên ghế đẩu gỗ cao, ôm thú bông Mascot Robot UMT xanh trắng, dưới chân ghế là chiếc balo UMT đen-xanh phối viền đỏ.',
      specs: [
        { label: 'Phông nền', value: 'Cyclorama Trắng + Phông cuốn' },
        { label: 'Đạo cụ', value: 'Mascot Robot UMT & Balo UMT' },
      ],
      x: 0, y: 1.55, z: -5.0, standX: 0, standZ: -1.6,
    },
    {
      id: 'stu-director',
      title: 'Bàn Đạo Diễn, Laptop & Gấu Bông Teddy UMT',
      tag: 'Khu vực Đạo diễn',
      desc: 'Bàn điều khiển hiện trường mang logo UMT đặt bên trái phòng Studio. Trên mặt bàn có chiếc MacBook Pro để kiểm tra hình ảnh (tethering/monitoring), điện thoại, bình giữ nhiệt xanh pastel và chú Gấu bông Teddy nâu mặc áo thun xanh UMT. Phía sau là bạn đạo diễn đang chỉ tay hướng dẫn và bạn thư ký trường quay cầm kịch bản.',
      specs: [
        { label: 'Thiết bị bàn', value: 'MacBook + Bình nước + Gấu UMT' },
        { label: 'Nhân sự', value: 'Đạo diễn & Thư ký trường quay' },
      ],
      x: -3.3, y: 1.35, z: -0.4, standX: -1.2, standZ: -0.3,
    },
    {
      id: 'stu-cinema',
      title: 'Máy Quay Cinema Trên Tripod & Đèn Cầu Lantern Softbox',
      tag: 'Tổ Quay Phim',
      desc: 'Hệ thống máy quay Cinema chuyên nghiệp gắn ống kính Cine, màn hình rời và đèn LED trợ sáng hồng-trắng đặt trên chân máy Tripod đôi vững chắc. Bạn nữ quay phim mặc áo UMT và quần kẻ sọc đen trắng đang điều khiển tay lia (pan bar), cùng bạn nam kỹ thuật ánh sáng đang chỉnh đèn lồng tản sáng Godox.',
      specs: [
        { label: 'Máy quay', value: 'Cinema Rig + Tripod Thủy lực' },
        { label: 'Ánh sáng trái', value: 'Đèn cầu Lantern + Softbox' },
      ],
      x: -1.75, y: 1.65, z: -1.65, standX: -0.3, standZ: -0.6,
    },
    {
      id: 'stu-photo',
      title: 'Nhiếp Ảnh Gia UMT & Đèn Octabox Godox Cỡ Lớn',
      tag: 'Khu Nhiếp Ảnh',
      desc: 'Bên phải trường quay là bạn nam nhiếp ảnh gia mặc áo polo UMT xanh dương cổ đỏ đang ngắm chụp qua máy ảnh Mirrorless gắn ống kính Tele trên chân máy Tripod. Kế bên là đèn Flash Studio gắn chóa bát giác (Octabox) Godox cỡ lớn trên chân inox cao.',
      specs: [
        { label: 'Máy ảnh', value: 'Full-frame + Lens 70-200mm' },
        { label: 'Đèn phải', value: 'Godox Octabox 120cm' },
      ],
      x: 2.15, y: 1.65, z: -1.45, standX: 0.4, standZ: -0.8,
    },
    {
      id: 'stu-curtain',
      title: 'Rèm Nhung Đen Tiêu Âm, Tủ Thiết Bị & Cửa Kính STUDIO',
      tag: 'Khu vực Hậu trường',
      desc: 'Phía sau phòng Studio được trang bị hệ rèm nhung đen xếp ly cao kịch trần giúp kiểm soát ánh sáng phản xạ và tiêu âm. Góc trái là tủ gỗ cao đựng ống kính/thiết bị, góc phải là cửa kính đôi khung đen dán decal chuyển sắc hồng - tím - cam mang dòng chữ "STUDIO".',
      specs: [
        { label: 'Kiểm soát sáng', value: 'Rèm đen cản sáng 100%' },
        { label: 'Lưu trữ', value: 'Tủ gỗ 2 tầng đựng thiết bị' },
      ],
      x: 0.8, y: 1.85, z: 6.9, standX: 0.5, standZ: 3.6,
    },
    {
      id: 'stu-ceiling',
      title: 'Hệ Trần Đèn LED, Máy Lạnh Cassette & Máy Chiếu Panasonic',
      tag: 'Trần Studio',
      desc: 'Trần Studio gồm các tấm thạch cao trắng tích hợp dải đèn LED âm trần ánh sáng chuẩn (CRI > 90), các dàn lạnh âm trần Cassette 4 hướng, lưới hồi gió lớn và máy chiếu Panasonic phục vụ trình chiếu visual lên phông nền.',
      specs: [
        { label: 'Điều hòa', value: 'Cassette âm trần + Lưới gió' },
        { label: 'Trình chiếu', value: 'Máy chiếu Panasonic & Phông cuốn' },
      ],
      x: 0, y: 3.65, z: -1.8, standX: 0, standZ: 1.2,
    },
  ],
  // Chữ vẽ trong phòng, admin sửa ở "Sửa phòng" > Nội dung (ctx.text)
  texts: {
    'sign.title': { label: 'Biển tên phòng', default: 'STUDIO', maxLength: 30 },
  },
};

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
  const npc = (opts) => kit.createCartoonPersonNPC(THREE, ctx, opts);

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(W, L), ctx.mat('floorCarpet', { color: 0x64748b }));
  floor.rotation.x = -Math.PI / 2;
  group.add(floor);
  group.add(
    kit.createCeiling(THREE, ctx, W, L, H, {
      leds: [-3.6, 0, 3.6].flatMap((x) => [-4.0, 0.2, 4.2].map((z) => ({ x, z, w: 0.2, d: 2.6 }))),
    }),
  );
  group.add(kit.buildWalls(THREE, ctx, meta, { color: 0xd1d5db }).group);
  group.add(kit.buildFrames(THREE, ctx, meta));

  // 1. Phông vô cực (sàn + tường trắng, chế độ 0 của drawStudioBackdrop), ghế đẩu, balo, mascot
  const props = kit.parts(THREE);
  props.box(10.6, 0.06, 4.8, 0xf8fafc, { pos: [0, 0.03, -5.0] });
  props.box(10.6, H - 0.2, 0.2, 0xf8fafc, { pos: [0, H / 2, -L / 2 + 0.1] });
  props.box(0.38, 0.65, 0.38, 0xd4a373, { pos: [0, 0.35, -5.0] });
  props.box(0.24, 0.28, 0.18, 0x0284c7, { pos: [0, 1.05, -4.82] });
  props.box(0.34, 0.42, 0.22, 0x0f172a, { pos: [-0.22, 0.25, -4.55] });
  colliders.push({ x: 0, z: -L / 2 + 0.1, w: 10.6, d: 0.2 }, { x: 0, z: -5.0, w: 0.5, d: 0.5 });

  const model = npc({ shirtColor: 0xf472b6, pantsColor: 0xf8fafc, longHair: true });
  add(model, 0, 0.15, -5.0);

  // 2. Bàn đạo diễn (+ logo UMT), gấu Teddy, đạo diễn
  props.box(1.4, 0.75, 0.65, 0xd4a373, { pos: [-3.3, 0.38, -0.4] });
  props.box(0.28, 0.34, 0.22, 0xb45309, { pos: [-2.9, 0.92, -0.4] });
  const director = npc({ shirtColor: 0x0f172a, pantsColor: 0x1e3a8a, glasses: true });
  add(director, -3.5, 0, -1.0);
  colliders.push({ x: -3.3, z: -0.4, w: 1.4, d: 0.65 }, { x: -3.5, z: -1.0, w: 0.5, d: 0.5 });

  // 3. Máy quay trên tripod (đèn REC nhấp nháy), nhiếp ảnh gia
  props.box(0.35, 1.45, 0.45, 0x0f172a, { pos: [-1.75, 0.72, -1.65] });
  const recDot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
  add(recDot, -1.75, 1.52, -1.65);
  colliders.push({ x: -1.75, z: -1.65, w: 0.4, d: 0.5 });
  const photographer = npc({ shirtColor: 0x0284c7, collarColor: 0xdc2626, pantsColor: 0x0f172a, glasses: true, merge: true });
  add(photographer, 2.15, 0, -1.45, 0.45);
  colliders.push({ x: 2.15, z: -1.45, w: 0.5, d: 0.5 });

  // 4. Rèm đen tiêu âm, tủ gỗ cao, khung cửa "STUDIO"
  props.box(7.2, H - 0.2, 0.25, 0x0f172a, { pos: [1.2, H / 2, L / 2 - 0.2] });
  props.box(1.2, 2.8, 0.85, 0xb45309, { pos: [5.6, 1.4, L / 2 - 0.8] });
  [-5.45, -3.35].forEach((dx) => props.box(0.1, 2.7, 0.14, 0x111827, { pos: [dx, 1.35, L / 2 - 0.14] }));
  props.box(2.2, 0.1, 0.14, 0x111827, { pos: [-4.4, 2.65, L / 2 - 0.14] });
  group.add(props.mesh(ctx));
  colliders.push({ x: 1.2, z: L / 2 - 0.2, w: 7.2, d: 0.25 }, { x: 5.6, z: L / 2 - 0.8, w: 1.2, d: 0.85 });
  const sign = new THREE.Mesh(
    new THREE.PlaneGeometry(1.8, 0.68),
    ctx.toon(ctx.palette.white, { map: kit.createDoorSignTexture(THREE, ctx, ctx.text('sign.title'), '', '#d946ef') }),
  );
  add(sign, -4.4, 3.1, L / 2 - 0.12, Math.PI);

  // Chuyển động tự chạy: mẫu quay đầu nhẹ, đạo diễn chỉ tay, đèn REC nhấp nháy
  const update = (dt, t) => {
    model.userData.headGroup.rotation.y = Math.sin(t * 1.6) * 0.18;
    model.userData.headGroup.rotation.z = Math.cos(t * 1.2) * 0.06;
    director.userData.leftArm.rotation.z = -1.2 + Math.sin(t * 2.5) * 0.12;
    recDot.visible = Math.floor(t * 2) % 2 === 0;
  };

  return { group, colliders, update };
}

// Ghi chú: giữ phông vô cực (sàn + tường), ghế đẩu + mẫu + mascot + balo, bàn đạo diễn + gấu + đạo diễn, máy quay +
// đèn REC, nhiếp ảnh gia, rèm đen, tủ gỗ. Dựng tường bằng kit.buildWalls (gốc không có tường), trần + dải LED
// (gốc không có trần). Cửa 'main' giữ đúng vị trí x = -4.4 của cửa STUDIO gốc, mở lỗ cửa nên thay tấm kính hồng
// bằng khung đen + biển "STUDIO" trên lanh tô.
// Bỏ: nút đổi phông (chế độ 1, 2) và chế độ on-air (cố định mặc định: on-air bật), đèn flash PointLight.
