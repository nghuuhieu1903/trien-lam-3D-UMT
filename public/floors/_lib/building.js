// Khối nhà dùng chung cho các lầu cùng mặt bằng (lầu 2, lầu 3; lầu 9 dùng lại ở phần sau): đường bao
// đi được, lưới cột, lõi thang bộ Tây Bắc, lõi kỹ thuật phía Đông (WC, kỹ thuật, thang máy, thang bộ).
// Đo trên bản vẽ public/panos/lau_2.jpg (1045 × 957 px). Không import gì: three.js đến qua tham số THREE,
// tiện ích qua ctx. Toạ độ mét: gốc ở cột giữa toà nhà, +X Đông, -Z Bắc.
//
// Hiệu chỉnh px → m: lưới cột của bản vẽ có trục cách nhau 10 800 mm theo phương Đông–Tây (đường kích
// thước trên cùng "10800 | 10800") và 8 400 mm theo phương Bắc–Nam (chuỗi 2160 + 300 + 1800 + 840 + 3300
// giữa hai hàng cột). Tâm 14 cột đo trên ảnh: 3 trục dọc ở x ≈ 240,8 / 482,8 / 725,0 px (242,1 px cho
// 10,8 m) và 5 hàng ở y ≈ 103,0 / 291,3 / 479,6 / 668,6 / 856,8 px (188,45 px cho 8,4 m) → 22,43 px/m
// cả hai phương. Kiểm tra chéo: đoạn "6500" từ trục cột Đông tới lõi kỹ thuật dài 146 px (22,46 px/m).
const PX_PER_M = 22.43;
const ORIGIN_PX = [482.8, 479.6]; // tâm cột giữa toà nhà = gốc toạ độ
export const P = (x, y) => [(x - ORIGIN_PX[0]) / PX_PER_M, (y - ORIGIN_PX[1]) / PX_PER_M];

// Sa bàn (storage-seed/data/layout.json, tầng 2): pxPerMeter = PX_PER_M, góc trên trái của ảnh ở P(0, 0).

// Đường bao đi được (px trên bản vẽ). Cạnh i đi từ đỉnh i sang đỉnh i+1:
// 'g' = lan can kính ngoài nhà (hành lang thông thoáng, vách kính Tây), 'c' = mặt lõi đặc.
const OUTLINE_PX = [
  [237, 46, 'g'], // lan can Bắc, sau góc cong R3000
  [874, 46, 'c'], // mặt Tây lõi kỹ thuật
  [874, 482, 'c'], // sảnh thang máy (3475 + 2000 mm)
  [1005, 482, 'c'],
  [1005, 588, 'c'],
  [941, 588, 'c'], // hốc giếng thang máy (cabin do tour dựng)
  [941, 663, 'c'],
  [874, 663, 'c'],
  [874, 913, 'g'], // lan can Nam
  [195, 913, 'g'], // góc cong R2000 Tây Nam
  [166, 901, 'g'],
  [152, 873, 'g'], // vách kính Tây
  [151, 488, 'c'], // mặt Đông lõi thang bộ
  [151, 255, 'c'], // đỉnh lõi thang bộ (cửa thang)
  [89, 201, 'g'], // lan can chéo Tây Bắc
  [200, 90, 'g'],
];

// Lõi đặc (px): thang bộ Tây Bắc; lõi kỹ thuật Đông chia hai khối bởi sảnh thang máy.
const STAIR_CORE_PX = [[89, 201], [151, 255], [151, 488], [140, 490], [45, 428], [43, 245]];
const SERVICE_CORE_PX = [
  [[874, 40], [980, 40], [1005, 65], [1005, 482], [874, 482]],
  [[941, 588], [1005, 588], [1005, 795], [918, 895], [874, 913], [874, 663], [941, 663]],
];

// Lưới cột (trục 10 800 × 8 400 mm, cột vuông 850 mm). Góc Tây Bắc không có cột (góc nhà vát).
const GRID_X = [-10.8, 0, 10.8];
const GRID_Z = [-16.8, -8.4, 0, 8.4, 16.8];
const COLUMN = 0.85;
export const COLUMNS = GRID_Z.flatMap((z) => GRID_X.map((x) => [x, z])).filter(([x, z]) => !(x === -10.8 && z === -16.8));

// Thang máy: buồng thang Tây Nam của sảnh thang máy (tâm 908, 627 px), cửa mở về phía Bắc ra sảnh.
const [EX, EZ] = P(908, 627);
export const ELEVATOR = { x: EX, z: EZ, rot: 0 };
export const ELEVATOR_WAIT = { x: EX, z: EZ - 2.3 }; // chỗ đứng chờ trước cửa cabin

export const walkable = () => OUTLINE_PX.map(([x, y]) => P(x, y));
const corePolygons = () => [STAIR_CORE_PX, ...SERVICE_CORE_PX].map((poly) => poly.map(([x, y]) => P(x, y)));

const canvasTexture = (THREE, canvas) => {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};

function tileTexture(THREE, ctx, { base, line, size = 2.4 }) {
  const c = ctx.createCanvas(128, 128);
  const g = c.getContext('2d');
  g.fillStyle = base;
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = line;
  g.lineWidth = 3;
  g.strokeRect(0, 0, 128, 128);
  const tex = canvasTexture(THREE, c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1 / size, 1 / size);
  return tex;
}

// Bộ dựng hình nhỏ: mọi vị trí truyền vào là mét CHƯA nhân shellScale; at() nhân giùm.
function makeKit(THREE, ctx, group) {
  const scale = ctx.shellScale ?? 1;
  const at = (x, z) => [x * scale, z * scale];
  const add = (mesh, shadow = true) => {
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  };
  const box = (x, z, w, d, h, mat, y0 = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    const [px, pz] = at(x, z);
    m.position.set(px, y0 + h / 2, pz);
    return add(m);
  };
  // tường thẳng từ a tới b ([x, z] mét chưa nhân tỉ lệ); dài thêm 0,6·t để các góc liền nhau
  const wall = (a, b, h, t, mat, y0 = 0) => {
    const [ax, az] = at(...a);
    const [bx, bz] = at(...b);
    const L = Math.hypot(bx - ax, bz - az);
    const m = new THREE.Mesh(new THREE.BoxGeometry(L + t * 0.6, h, t), mat);
    m.position.set((ax + bx) / 2, y0 + h / 2, (az + bz) / 2);
    m.rotation.y = -Math.atan2(bz - az, bx - ax);
    return add(m);
  };
  // khối đặc theo đa giác [x, z] (mét chưa nhân tỉ lệ), từ y0 cao thêm h
  const prism = (poly, h, mat, y0 = 0) => {
    const shape = new THREE.Shape(poly.map(([x, z]) => new THREE.Vector2(x * scale, -z * scale)));
    const m = new THREE.Mesh(new THREE.ExtrudeGeometry(shape, { depth: h, bevelEnabled: false }), mat);
    m.rotation.x = -Math.PI / 2;
    m.position.y = y0;
    return add(m);
  };
  // collider { x, z, w, d, rot } ở tỉ lệ chơi cho đoạn tường a → b
  const wallCollider = (a, b, t) => {
    const [ax, az] = at(...a);
    const [bx, bz] = at(...b);
    const rot = (Math.atan2(bz - az, bx - ax) * 180) / Math.PI;
    const c = { x: (ax + bx) / 2, z: (az + bz) / 2, w: Math.hypot(bx - ax, bz - az), d: t };
    if (Math.abs(rot) > 1e-9 && Math.abs(Math.abs(rot) - 180) > 1e-9) c.rot = rot;
    return c;
  };
  return { scale, at, add, box, wall, prism, wallCollider };
}

// Phần vỏ chung: sàn trong đường bao, lan can / vách kính ngoài nhà, hai lõi đặc, các cột đã chọn.
// -> { group, colliders, kit }
export function buildBuilding(THREE, ctx, { height, columns = COLUMNS, floor = { base: '#cbd5e1', line: '#b6c2d1' } }) {
  const group = new THREE.Group();
  const colliders = [];
  const kit = makeKit(THREE, ctx, group);
  const { palette, toon } = ctx;
  const outline = walkable();

  const floorMesh = new THREE.Mesh(
    new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(...kit.at(x, -z))))),
    toon('#ffffff', { map: tileTexture(THREE, ctx, floor) }),
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = 0.01;
  floorMesh.receiveShadow = true;
  floorMesh.name = 'shell-floor';
  group.add(floorMesh);

  // Lan can ngoài nhà: tường thấp + kính + tay vịn (va chạm lấy từ cạnh walkable trong assembleFloor)
  const parapetMat = toon(palette.wall);
  const railMat = toon('#3b4252');
  const glassMat = toon('#a9def5', { transparent: true, opacity: 0.35, depthWrite: false });
  outline.forEach((a, i) => {
    if (OUTLINE_PX[i][2] !== 'g') return;
    const b = outline[(i + 1) % outline.length];
    kit.wall(a, b, 0.5, 0.25, parapetMat);
    kit.wall(a, b, 0.7, 0.06, glassMat, 0.5).castShadow = false;
    kit.wall(a, b, 0.08, 0.12, railMat, 1.2);
  });

  // Lõi đặc: khối tường cao hết tầng. Camera trên cao thì tour cắt mọi thứ trên 3,2 m: tấm nắp xám ngay dưới
  // mặt cắt cho lõi trông đặc (không nhìn xuyên xuống cỏ).
  const coreMat = toon('#e6e1d8');
  const capMat = toon('#9aa3ad');
  for (const poly of corePolygons()) {
    kit.prism(poly, height, coreMat);
    kit.prism(poly, 0.04, capMat, 3.12);
  }

  // Cột: một InstancedMesh cho tất cả
  const colMat = toon('#d5d8dc');
  const cols = new THREE.InstancedMesh(new THREE.BoxGeometry(COLUMN, height, COLUMN), colMat, columns.length);
  const m4 = new THREE.Matrix4();
  columns.forEach(([x, z], i) => {
    const [px, pz] = kit.at(x, z);
    cols.setMatrixAt(i, m4.makeTranslation(px, height / 2, pz));
    colliders.push({ x: px, z: pz, w: COLUMN, d: COLUMN });
  });
  cols.name = 'columns';
  kit.add(cols);

  return { group, colliders, kit };
}

// Khung ảnh treo tường: meta frame có x, z ở mặt tường, rot độ (0 = mặt nhìn Nam), y tâm khung.
// Viền khung gộp thành một InstancedMesh; tấm 'frame:<id>' là Mesh riêng để tour gắn ảnh.
export function buildWallFrames(THREE, ctx, group, frames) {
  if (!frames.length) return;
  const scale = ctx.shellScale ?? 1;
  const backs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.03), ctx.toon('#3b4252'), frames.length);
  const plateMat = ctx.toon('#ffffff');
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  frames.forEach((f, i) => {
    const rad = (f.rot * Math.PI) / 180;
    const nx = -Math.sin(rad);
    const nz = Math.cos(rad);
    const px = f.x * scale;
    const pz = f.z * scale;
    q.setFromAxisAngle(up, -rad);
    m4.compose(new THREE.Vector3(px + nx * 0.015, f.y, pz + nz * 0.015), q, new THREE.Vector3(f.w + 0.12, f.h + 0.12, 1));
    backs.setMatrixAt(i, m4);
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(f.w, f.h), plateMat);
    plate.name = 'frame:' + f.id;
    plate.position.set(px + nx * 0.035, f.y, pz + nz * 0.035);
    plate.rotation.y = -rad;
    group.add(plate);
  });
  backs.name = 'frame-borders';
  group.add(backs);
}

// n khung đều nhau trên đoạn tường từ a tới b (toạ độ dọc tường); ids() cho id kế tiếp.
// fixed: toạ độ mặt tường theo phương còn lại; along 'x' (tường Bắc/Nam) hoặc 'z' (tường Đông/Tây).
export function frameRun({ ids, n, a, b, fixed, along, rot, y = 1.7, w = 1, h = 1.4 }) {
  const out = [];
  const step = (b - a) / n;
  for (let k = 0; k < n; k++) {
    const s = a + step * (k + 0.5);
    const [x, z] = along === 'x' ? [s, fixed] : [fixed, s];
    out.push({ id: ids(), x, z, rot, y, w, h });
  }
  return out;
}
