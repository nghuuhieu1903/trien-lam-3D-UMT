// Khối nhà dùng chung cho các lầu cùng mặt bằng (lầu 2, lầu 3, lầu 9): đường bao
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
export const FLOOR_HEIGHT = 5.0;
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

// Mặt Tây lõi kỹ thuật (x 874 px): tường Đông của sảnh / hành lang các lầu.
export const CORE_X = P(874, 0)[0];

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

// Texture vẽ bằng canvas w × h px: draw(g, w, h) với g là CanvasRenderingContext2D.
export function drawTexture(THREE, ctx, w, h, draw) {
  const c = ctx.createCanvas(w, h);
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

// Ô vuông lặp lại mỗi `size` mét trên hình có UV theo mét (ShapeGeometry)
function tiled(THREE, tex, size) {
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1 / size, 1 / size);
  return tex;
}

function tileTexture(THREE, ctx, { base, line, size = 2.4 }) {
  const tex = drawTexture(THREE, ctx, 256, 256, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);
    const sheen = g.createLinearGradient(0, 0, 256, 256);
    sheen.addColorStop(0, 'rgba(255,255,255,0.14)');
    sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
    sheen.addColorStop(1, 'rgba(15,23,42,0.03)');
    g.fillStyle = sheen;
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = line;
    g.lineWidth = 1.5;
    g.strokeRect(0.75, 0.75, 254.5, 254.5);
  });
  return tiled(THREE, tex, size);
}

// Sàn gạch bóng: màu / ron gạch từ canvas `map` (mỗi lần lặp một viên), vân + độ nhám từ texture gạch thật
// (ctx.mat('floorTile'), 4×4 viên mỗi lần lặp → lặp chậm hơn 4 lần cho khớp viên).
// Sàn khung tầng nằm DƯỚI sàn phòng (y = 0) 8 cm: trong phòng thấy sàn của phòng, không có hai mặt sàn (hay sàn khung
// tầng với thảm / decal của phòng ở y = 0,01) trùng độ cao gây z-fighting cả trên Web Three.js lẫn Unity HDRP Scene View.
export const SHELL_FLOOR_Y = -0.08;

function tiledFloorMaterial(ctx, map) {
  return ctx.mat('floorTile', { map, repeat: [map.repeat.x / 4, map.repeat.y / 4] });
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
  return { group, scale, at, add, box, wall, prism, wallCollider };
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
    tiledFloorMaterial(ctx, tileTexture(THREE, ctx, floor)),
  );
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = SHELL_FLOOR_Y;
  floorMesh.receiveShadow = true;
  floorMesh.name = 'shell-floor';
  group.add(floorMesh);

  // Vách kính bao che kín chiều cao tầng ở các cạnh ngoài nhà (va chạm lấy từ cạnh walkable trong assembleFloor)
  const parapetMat = ctx.mat('wallPaint', { color: palette.wall });
  const railMat = ctx.mat('metal', { color: '#3b4252' });
  const glassMat = ctx.mat('glass', { color: '#a9def5', opacity: 0.35 });
  outline.forEach((a, i) => {
    if (OUTLINE_PX[i][2] !== 'g') return;
    const b = outline[(i + 1) % outline.length];
    kit.wall(a, b, 0.85, 0.25, parapetMat);
    kit.wall(a, b, Math.max(0.2, height - 1.15), 0.08, glassMat, 0.85).castShadow = false;
    kit.wall(a, b, 0.08, 0.14, railMat, 0.85);
    kit.wall(a, b, 0.06, 0.12, railMat, Math.min(height - 0.5, 2.85));
    kit.wall(a, b, 0.30, 0.25, parapetMat, height - 0.30);
  });

  // Lõi đặc: khối tường cao hết tầng. Camera trên cao thì tour cắt khung tầng ngay dưới meta.height (= height,
  // lib/world/cutaway.js): tấm nắp xám dưới mặt cắt cho lõi trông đặc (không nhìn xuyên xuống cỏ).
  const coreMat = ctx.mat('wallPaint', { color: '#e6e1d8' });
  const capMat = toon('#9aa3ad');
  for (const poly of corePolygons()) {
    kit.prism(poly, height, coreMat);
    kit.prism(poly, 0.04, capMat, height - 0.4);
  }

  // Đầu phía Đông của sảnh thang máy (x 1005 px, giữa hai khối lõi): tường ngoài có cửa sổ theo bản vẽ – tường
  // thấp, kính, dầm trên. Mặt trong trùng cạnh walkable (va chạm có sẵn từ cạnh walkable trong assembleFloor).
  const LOBBY_T = 0.25;
  const [lx] = P(1005, 0);
  const [, lzN] = P(0, 482);
  const [, lzS] = P(0, 588);
  const la = [lx + LOBBY_T / 2, lzN], lb = [lx + LOBBY_T / 2, lzS];
  const LOBBY_SILL = 1.0, LOBBY_HEAD = height - 0.5;
  kit.wall(la, lb, LOBBY_SILL, LOBBY_T, coreMat).name = 'lobby-east-sill';
  const lobbyGlass = kit.wall(la, lb, LOBBY_HEAD - LOBBY_SILL, 0.06, glassMat, LOBBY_SILL);
  lobbyGlass.castShadow = false;
  lobbyGlass.name = 'lobby-east-glass';
  kit.wall(la, lb, height - LOBBY_HEAD, LOBBY_T, coreMat, LOBBY_HEAD).name = 'lobby-east-head';
  // khung cửa sổ: đố dọc chia 4 ô + thanh ngang giữa, để kính đọc ra là cửa sổ chứ không phải ô trống
  const PANES = 4;
  for (let i = 0; i <= PANES; i++) {
    const z = lzN + ((lzS - lzN) * i) / PANES;
    kit.box(la[0], z, 0.08, 0.08, LOBBY_HEAD - LOBBY_SILL, railMat, LOBBY_SILL).name = 'lobby-east-mullion';
  }
  kit.wall(la, lb, 0.06, 0.08, railMat, (LOBBY_SILL + LOBBY_HEAD) / 2).name = 'lobby-east-transom';

  // Cột: một InstancedMesh cho tất cả
  const colMat = ctx.mat('wallPaint', { color: '#d5d8dc' });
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

// Ma trận đặt một vật quay mặt theo rot (độ, chiều kim đồng hồ, 0 = mặt nhìn Nam +Z) tại (x, z) mét ở tỉ lệ chơi:
// đẩy ra trước mặt `out` mét, tâm cao y, co giãn scale [sx, sy, sz]. Dùng cho InstancedMesh và Mesh.applyMatrix4.
export function poseMatrix(THREE, x, z, rot, { out = 0, y = 0, scale = [1, 1, 1] } = {}) {
  const rad = (rot * Math.PI) / 180;
  const q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -rad);
  const p = new THREE.Vector3(x - Math.sin(rad) * out, y, z + Math.cos(rad) * out);
  return new THREE.Matrix4().compose(p, q, new THREE.Vector3(...scale));
}

// Khung ảnh treo tường: meta frame có x, z ở mặt tường, rot độ (0 = mặt nhìn Nam), y tâm khung.
// Viền khung gộp thành một InstancedMesh; tấm 'frame:<id>' là Mesh riêng để tour gắn ảnh.
export function buildWallFrames(THREE, ctx, group, frames) {
  const wallFrames = (frames || []).filter((f) => f.kind !== 'standee');
  if (!wallFrames.length) return;
  const scale = ctx.shellScale ?? 1;
  const backs = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.03), ctx.toon('#3b4252'), wallFrames.length);
  const plateMat = ctx.toon('#ffffff');
  wallFrames.forEach((f, i) => {
    const [px, pz] = [f.x * scale, f.z * scale];
    const rot = f.rot || 0;
    const y = typeof f.y === 'number' && Number.isFinite(f.y) ? f.y : 1.7;
    backs.setMatrixAt(i, poseMatrix(THREE, px, pz, rot, { out: 0.015, y, scale: [f.w + 0.12, f.h + 0.12, 1] }));
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(f.w, f.h), plateMat);
    plate.name = 'frame:' + f.id;
    plate.applyMatrix4(poseMatrix(THREE, px, pz, rot, { out: 0.035, y }));
    group.add(plate);
  });
  backs.name = 'frame-borders';
  group.add(backs);
}

// Standee đặt trên sàn: chân đế, trụ chân, tấm lưng, dải viền đầu đỏ và tấm 'frame:<id>'.
// Với nhóm standee cùng kích thước, dùng InstancedMesh cho các chi tiết khung để tiết kiệm draw calls & mesh budget.
export function buildStandees(THREE, ctx, group, colliders, standees) {
  if (!standees || !standees.length) return;
  const scale = ctx.shellScale ?? 1;
  const plateMat = ctx.toon('#ffffff');
  const navyMat = ctx.toon(ctx.palette.navy);
  const redMat = ctx.toon(ctx.palette.red);
  const darkMat = ctx.toon('#3b4252');

  // Chuẩn hoá thông số từng standee
  const items = standees.map((f) => {
    const w = f.w || 0.8;
    const h = f.h || 2;
    const footW = Math.max(0.6, w + 0.2);
    const footD = 0.45;
    const rot = f.rot || 0;
    const y = typeof f.y === 'number' && Number.isFinite(f.y) ? f.y : 0.3 + h / 2;
    const px = f.x * scale;
    const pz = f.z * scale;
    return { f, w, h, footW, footD, rot, y, px, pz };
  });

  // Nhóm theo kích thước (w, h, y, footW, footD) để dùng InstancedMesh nếu có nhiều standee cùng cỡ
  const groups = new Map();
  items.forEach((item) => {
    const key = `${item.w}_${item.h}_${item.y}_${item.footW}_${item.footD}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(item);
  });

  groups.forEach((list) => {
    const first = list[0];
    const { w, h, footW, footD, y } = first;
    const legH = Math.max(0.1, y - h / 2);
    const topY = y + h / 2 + 0.08;

    if (list.length === 1) {
      const it = list[0];
      const base = new THREE.Mesh(new THREE.BoxGeometry(footW, 0.06, footD), navyMat);
      base.applyMatrix4(poseMatrix(THREE, it.px, it.pz, it.rot, { out: 0, y: 0.03 }));
      group.add(base);

      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, legH, 0.06), darkMat);
      leg.applyMatrix4(poseMatrix(THREE, it.px, it.pz, it.rot, { out: -0.03, y: legH / 2 }));
      group.add(leg);

      const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.04), navyMat);
      back.applyMatrix4(poseMatrix(THREE, it.px, it.pz, it.rot, { out: -0.03, y }));
      group.add(back);

      const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.12, 0.06), redMat);
      top.applyMatrix4(poseMatrix(THREE, it.px, it.pz, it.rot, { out: -0.03, y: topY }));
      group.add(top);
    } else {
      const baseInst = new THREE.InstancedMesh(new THREE.BoxGeometry(footW, 0.06, footD), navyMat, list.length);
      const legInst = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, legH, 0.06), darkMat, list.length);
      const backInst = new THREE.InstancedMesh(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.04), navyMat, list.length);
      const topInst = new THREE.InstancedMesh(new THREE.BoxGeometry(w + 0.1, 0.12, 0.06), redMat, list.length);

      list.forEach((it, k) => {
        baseInst.setMatrixAt(k, poseMatrix(THREE, it.px, it.pz, it.rot, { out: 0, y: 0.03 }));
        legInst.setMatrixAt(k, poseMatrix(THREE, it.px, it.pz, it.rot, { out: -0.03, y: legH / 2 }));
        backInst.setMatrixAt(k, poseMatrix(THREE, it.px, it.pz, it.rot, { out: -0.03, y }));
        topInst.setMatrixAt(k, poseMatrix(THREE, it.px, it.pz, it.rot, { out: -0.03, y: topY }));
      });

      group.add(baseInst);
      group.add(legInst);
      group.add(backInst);
      group.add(topInst);
    }

    list.forEach((it) => {
      const plate = new THREE.Mesh(new THREE.PlaneGeometry(it.w, it.h), plateMat);
      plate.name = 'frame:' + it.f.id;
      plate.applyMatrix4(poseMatrix(THREE, it.px, it.pz, it.rot, { y: it.y }));
      group.add(plate);

      if (colliders) {
        colliders.push({ x: it.px, z: it.pz, w: it.footW, d: it.footD, rot: it.rot });
      }
    });
  });
}

function mergeBoxGeos(THREE, geos) {
  let vCount = 0;
  let iCount = 0;
  for (const g of geos) {
    vCount += g.attributes.position.count;
    iCount += g.index.count;
  }
  const pos = new Float32Array(vCount * 3);
  const norm = new Float32Array(vCount * 3);
  const uv = new Float32Array(vCount * 2);
  const idx = vCount > 65535 ? new Uint32Array(iCount) : new Uint16Array(iCount);
  const partRecords = [];
  let vOff = 0;
  let iOff = 0;
  geos.forEach((g, segIdx) => {
    const posAttr = g.attributes.position;
    const n = posAttr.count;
    const box = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
    for (let i = 0; i < n; i++) {
      const x = posAttr.getX(i);
      const y = posAttr.getY(i);
      const z = posAttr.getZ(i);
      if (x < box[0]) box[0] = x;
      if (y < box[1]) box[1] = y;
      if (z < box[2]) box[2] = z;
      if (x > box[3]) box[3] = x;
      if (y > box[4]) box[4] = y;
      if (z > box[5]) box[5] = z;
    }
    pos.set(posAttr.array, vOff * 3);
    norm.set(g.attributes.normal.array, vOff * 3);
    uv.set(g.attributes.uv.array, vOff * 2);
    const gi = g.index.array;
    for (let k = 0; k < gi.length; k++) idx[iOff + k] = gi[k] + vOff;
    partRecords.push({ triStart: iOff / 3, triCount: gi.length / 3, scopePath: [segIdx + 1], box });
    vOff += n;
    iOff += gi.length;
    g.dispose();
  });
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  out.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
  out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  out.setIndex(new THREE.BufferAttribute(idx, 1));
  out.userData.partRecords = partRecords;
  return out;
}

function wallGeo(THREE, kit, a, b, h, t, y0 = 0) {
  const [ax, az] = kit.at(...a);
  const [bx, bz] = kit.at(...b);
  const L = Math.hypot(bx - ax, bz - az);
  const g = new THREE.BoxGeometry(L + t * 0.6, h, t);
  g.rotateY(-Math.atan2(bz - az, bx - ax));
  g.translate((ax + bx) / 2, y0 + h / 2, (az + bz) / 2);
  return g;
}

function inPolygon(px, pz, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i];
    const [xj, zj] = poly[j];
    if ((zi > pz) !== (zj > pz) && px < ((xj - xi) * (pz - zi)) / (zj - zi) + xi) {
      inside = !inside;
    }
  }
  return inside;
}

// Tường bao của sảnh, kiểu "Phòng học lớn lầu 8": trắng, dải màu chân tường hai mặt, đoạn có cửa sổ thì đặc tới
// bậu (treo được khung ảnh) + kính + tường trên. walls: [[a, b, có cửa sổ?], …] ([x, z] mét chưa nhân tỉ lệ).
// -> colliders của các đoạn tường
export function buildHallWalls(THREE, ctx, kit, walls, { height, thick = 0.25, sill = 2.8, top }) {
  const headY = top ?? Math.max(sill + 0.4, height - 0.4);
  const { palette, toon } = ctx;
  const wallMat = ctx.mat('wallPaint', { color: '#f8fafc' });
  const baseMat = toon(palette.navy);
  const glassMat = ctx.mat('glass', { color: '#bfe6f7', opacity: 0.4 });
  const wallGeos = [];
  const glassGeos = [];
  const baseGeos = [];
  const colliders = walls.map(([a, b, windows]) => {
    if (windows) {
      wallGeos.push(wallGeo(THREE, kit, a, b, sill, thick));
      glassGeos.push(wallGeo(THREE, kit, a, b, headY - sill, 0.08, sill));
      wallGeos.push(wallGeo(THREE, kit, a, b, height - headY, thick, headY));
    } else {
      wallGeos.push(wallGeo(THREE, kit, a, b, height, thick));
    }
    baseGeos.push(wallGeo(THREE, kit, a, b, 0.16, thick + 0.04));
    return kit.wallCollider(a, b, thick);
  });
  if (wallGeos.length) kit.add(new THREE.Mesh(mergeBoxGeos(THREE, wallGeos), wallMat));
  if (glassGeos.length) kit.add(new THREE.Mesh(mergeBoxGeos(THREE, glassGeos), glassMat), false);
  if (baseGeos.length) kit.add(new THREE.Mesh(mergeBoxGeos(THREE, baseGeos), baseMat));
  return colliders;
}

// Trần phẳng đồng bộ phủ đa giác poly [[x, z], …] mét chưa nhân tỉ lệ ở độ cao height + lưới đèn LED âm trần 0,48 × 0,48 m.
// Camera cao hơn trần thì tour cắt bỏ (mặt cắt ngay dưới meta.height của khung tầng), nên chỉ thấy khi ở dưới trần.
export function buildCeiling(THREE, ctx, kit, poly, height) {
  const scaled = poly.map(([x, z]) => kit.at(x, z));
  const mat = ctx.mat('ceiling', { color: '#F1F5F9' });
  const shape = new THREE.Shape(scaled.map(([x, z]) => new THREE.Vector2(x, z)));
  const ceiling = new THREE.Mesh(new THREE.ShapeGeometry(shape), mat);
  ceiling.rotation.x = Math.PI / 2; // hình (x, z) nằm ngang ở độ cao height, mặt quay xuống
  ceiling.position.y = height;
  ceiling.name = 'ceiling';
  kit.group.add(ceiling);

  if (scaled.length >= 3) {
    const xs = scaled.map((p) => p[0]);
    const zs = scaled.map((p) => p[1]);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minZ = Math.min(...zs);
    const maxZ = Math.max(...zs);
    const cx = (minX + maxX) / 2;
    const cz = (minZ + maxZ) / 2;
    const step = 4.2;
    const margin = 0.7;
    const kx = Math.floor((maxX - cx) / step);
    const kz = Math.floor((maxZ - cz) / step);
    const pts = [];
    for (let ix = -kx; ix <= kx; ix++) {
      const wx = cx + ix * step;
      for (let iz = -kz; iz <= kz; iz++) {
        const wz = cz + iz * step;
        if (
          inPolygon(wx, wz, scaled) &&
          inPolygon(wx - margin, wz - margin, scaled) &&
          inPolygon(wx + margin, wz - margin, scaled) &&
          inPolygon(wx + margin, wz + margin, scaled) &&
          inPolygon(wx - margin, wz + margin, scaled)
        ) {
          pts.push([wx, wz]);
        }
      }
    }
    if (pts.length > 0) {
      const h = 0.24;
      const y = height - 0.008;
      const pos = new Float32Array(pts.length * 12);
      const norm = new Float32Array(pts.length * 12);
      const idx = pts.length * 4 > 65535 ? new Uint32Array(pts.length * 6) : new Uint16Array(pts.length * 6);
      pts.forEach(([wx, wz], i) => {
        const v = i * 4;
        const p = v * 3;
        pos[p] = wx - h;     pos[p + 1] = y; pos[p + 2] = wz - h;
        pos[p + 3] = wx + h; pos[p + 4] = y; pos[p + 5] = wz - h;
        pos[p + 6] = wx + h; pos[p + 7] = y; pos[p + 8] = wz + h;
        pos[p + 9] = wx - h; pos[p + 10] = y; pos[p + 11] = wz + h;
        for (let k = 0; k < 4; k++) norm[p + k * 3 + 1] = -1;
        const q = i * 6;
        idx[q] = v; idx[q + 1] = v + 1; idx[q + 2] = v + 2;
        idx[q + 3] = v; idx[q + 4] = v + 2; idx[q + 5] = v + 3;
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(norm, 3));
      geo.setIndex(new THREE.BufferAttribute(idx, 1));
      const lights = new THREE.Mesh(
        geo,
        new THREE.MeshBasicMaterial({
          color: 0xffffff,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        }),
      );
      lights.name = 'ceiling-lights';
      kit.group.add(lights);
    }
  }

  return ceiling;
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
