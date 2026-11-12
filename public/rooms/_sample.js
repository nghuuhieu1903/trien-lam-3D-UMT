// Phòng mẫu viết đúng khuôn trong prompts/GEMINI_PROMPT_PHONG_TANG_1.md – dùng làm fixture test.
// Không import gì: three.js đến qua tham số THREE, mọi tiện ích khác qua ctx.

export const meta = {
  id: '_sample',
  name: 'Phòng mẫu',
  floor: 1,
  size: { w: 9, d: 8, h: 3.2 },
  doors: [
    { id: 'main', wall: 'S', offset: 0, width: 2.0, height: 2.6 },
    { id: 'east', wall: 'E', offset: 1, width: 1.8, height: 2.6 },
  ],
  frames: [
    { id: 'f1', wall: 'N', offset: -2.5, y: 1.7, w: 1.6, h: 1.1 },
    { id: 'f2', wall: 'N', offset: 0, y: 1.7, w: 1.6, h: 1.1 },
    { id: 'f3', wall: 'N', offset: 2.5, y: 1.7, w: 1.6, h: 1.1 },
    { id: 'f4', wall: 'W', offset: -1.5, y: 1.7, w: 1.6, h: 1.1 },
    { id: 'f5', wall: 'W', offset: 1.5, y: 1.7, w: 1.6, h: 1.1 },
    { id: 'f6', wall: 'E', offset: -2, y: 1.7, w: 1.4, h: 1.0 },
  ],
  spawn: { x: 0, z: 2.5, facing: 'N' },
};

export function build(THREE, ctx) {
  // ctx.palette: bảng màu UMT · ctx.toon(color): vật liệu sơn mờ (PBR) · ctx.mat(kind, opts): vật liệu PBR theo loại bề mặt (floorTile, wallPaint, wood, fabric, metal, glass…) · ctx.createCanvas(w, h): canvas vẽ texture
  const group = new THREE.Group();
  const colliders = [];
  const { w, d, h } = meta.size;
  const T = 0.2; // tường dày 0.2 m, tâm tường nằm đúng trên đường biên (mặt trong cách biên 0.1 m)

  const box = (sx, sy, sz, x, y, z, mat, parent = group) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  };
  // s: vị trí dọc tường (quy ước offset), t: khoảng cách vào trong tính từ đường bao
  const wallPoint = (wall, s, t) =>
    wall === 'N' ? [s, -d / 2 + t] : wall === 'E' ? [w / 2 - t, s] : wall === 'S' ? [-s, d / 2 - t] : [-w / 2 + t, -s];
  const alongX = (wall) => wall === 'N' || wall === 'S';
  const facing = { N: 0, E: -Math.PI / 2, S: Math.PI, W: Math.PI / 2 };

  // Sàn
  box(w, 0.1, d, 0, -0.05, 0, ctx.toon(ctx.palette.floor));

  // 4 tường, chừa lỗ cửa theo meta.doors. N/S dài thêm nửa bề dày mỗi đầu để kín góc,
  // E/W nằm giữa mặt trong của N/S.
  const wallMat = ctx.toon(ctx.palette.wall);
  for (const wall of ['N', 'E', 'S', 'W']) {
    const half = (alongX(wall) ? w : d) / 2;
    const lo = alongX(wall) ? -half - T / 2 : -half + T / 2;
    const hi = alongX(wall) ? half + T / 2 : half - T / 2;
    const holes = meta.doors
      .filter((dr) => dr.wall === wall)
      .map((dr) => [dr.offset - dr.width / 2, dr.offset + dr.width / 2, dr.height])
      .sort((a, b) => a[0] - b[0]);
    const pieces = [];
    let cur = lo;
    for (const [a, b, dh] of holes) {
      if (a > cur) pieces.push([cur, a, 0, h]);
      pieces.push([a, b, dh, h]); // lanh tô phía trên cửa
      cur = b;
    }
    if (hi > cur) pieces.push([cur, hi, 0, h]);
    for (const [a, b, y0, y1] of pieces) {
      const [x, z] = wallPoint(wall, (a + b) / 2, 0);
      const len = b - a;
      box(alongX(wall) ? len : T, y1 - y0, alongX(wall) ? T : len, x, (y0 + y1) / 2, z, wallMat);
    }
  }
  // Chân tường màu navy
  const skirt = ctx.toon(ctx.palette.navy);
  box(w - T, 0.12, 0.02, 0, 0.06, -d / 2 + T / 2 + 0.01, skirt);
  box(0.02, 0.12, d - T, -w / 2 + T / 2 + 0.01, 0.06, 0, skirt);

  // Khung ảnh: viền navy + tấm phẳng xám nhạt tên 'frame:<id>'
  const border = ctx.toon(ctx.palette.navy);
  const blank = ctx.toon('#DADADA');
  for (const f of meta.frames) {
    const [x, z] = wallPoint(f.wall, f.offset, T / 2 + 0.02); // ngay trước mặt trong tường
    const holder = new THREE.Group();
    holder.position.set(x, f.y, z);
    holder.rotation.y = facing[f.wall];
    box(f.w + 0.1, f.h + 0.1, 0.014, 0, 0, -0.009, border, holder); // viền áp tường, sau tấm phẳng
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(f.w, f.h), blank);
    plane.name = `frame:${f.id}`;
    holder.add(plane);
    group.add(holder);
  }

  // 2 bàn gỗ (cao 0.75 m → có collider) + ghế đôn thấp (0.45 m, không cần collider)
  const wood = ctx.toon(ctx.palette.wood);
  const legMat = ctx.toon(ctx.palette.gray);
  const tables = [
    { x: -1.8, z: -0.5 },
    { x: 1.8, z: -0.5 },
  ];
  for (const t of tables) {
    box(1.6, 0.06, 0.9, t.x, 0.72, t.z, wood);
    box(1.4, 0.69, 0.7, t.x, 0.345, t.z, legMat);
    colliders.push({ x: t.x, z: t.z, w: 1.6, d: 0.9 });
  }
  const stools = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.22, 0.45, 8), ctx.toon(ctx.palette.cyan), 4);
  const mtx = new THREE.Matrix4();
  [[-2.2, 0.35], [-1.4, 0.35], [1.4, 0.35], [2.2, 0.35]].forEach(([x, z], i) => {
    mtx.makeTranslation(x, 0.225, z);
    stools.setMatrixAt(i, mtx);
  });
  group.add(stools);

  // Chậu cây góc Tây Bắc (cao 1.2 m → collider)
  box(0.5, 0.45, 0.5, -3.9, 0.225, -3.4, ctx.toon(ctx.palette.red));
  const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(0.45, 0), ctx.toon('#3FA34D'));
  leaves.position.set(-3.9, 0.9, -3.4);
  group.add(leaves);
  colliders.push({ x: -3.9, z: -3.4, w: 0.6, d: 0.6 });

  // Biển tên trên cửa chính, vẽ bằng canvas
  const canvas = ctx.createCanvas(512, 128);
  const g = canvas.getContext('2d');
  g.fillStyle = ctx.palette.navy;
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = ctx.palette.white;
  g.font = 'bold 56px sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('PHÒNG MẪU', 256, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const signMat = ctx.toon(ctx.palette.white, { map: tex }); // có tuỳ chọn → vật liệu riêng, không dùng chung
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.5), signMat);
  sign.position.set(0, 2.9, d / 2 - T / 2 - 0.02);
  sign.rotation.y = Math.PI;
  group.add(sign);

  // Quả địa cầu nhỏ trên bàn, quay chậm
  const globe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.15, 1), ctx.toon(ctx.palette.cyan));
  globe.position.set(1.8, 0.92, -0.5);
  group.add(globe);
  const update = (dt) => {
    globe.rotation.y += dt * 0.6;
  };

  return { group, colliders, update };
}

// Ghi chú: phòng mẫu không theo ảnh thật – chỉ minh hoạ khuôn: 2 cửa (S, E), 6 khung, 2 bàn có collider,
// chậu cây góc, biển tên vẽ bằng canvas, một chuyển động nhỏ qua update(dt, t).
