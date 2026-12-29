// Khung tầng 1: chỉ phần vỏ nhà theo sa bàn thật (40 px = 1 m). Không import gì: three.js đến qua
// tham số THREE, tiện ích qua ctx. build() đọc ctx.shellScale và nhân VỊ TRÍ (không nhân kích thước
// đồ vật); collider trả về đã ở tỉ lệ chơi. assembleFloor chỉ nhân meta (walkable, elevators, anchors).

const P = (x, y) => [(x - 850) / 40, (y - 810) / 40];

// Đường bao đi được theo đúng sa bàn tầng 1 (so-do.jpg).
// Cạnh i đi từ đỉnh i sang đỉnh i+1; 'g' = vách kính, 'w' = tường.
const OUTLINE = [
  [605, 42, 'g'], [1565, 42, 'g'], [1565, 1275, 'w'], [1475, 1275, 'w'], [1475, 1385, 'g'],
  [1315, 1585, 'w'], [215, 1585, 'w'],
  [160, 1560, 'w'], [130, 1500, 'w'], [130, 1130, 'g'], [130, 830, 'w'], [130, 655, 'w'],
  [385, 655, 'w'], [385, 260, 'w'], [405, 200, 'g'], [555, 55, 'g'],
];

// Cột sát tường (bỏ 2 cột giữa sảnh cũ vì nằm lọt vào Coffee và Thư viện).
const COLUMNS = [[145, 672], [145, 978], [145, 1288], [230, 1565], [535, 1565], [930, 1565], [930, 58], [1328, 58]];

const WALL_H = 9.75;
const TRIM_H = 0.25; // gờ trên tường bao / khung trên vách kính: đỉnh ở 10,0 m, chạm trần tự động
const CEILING_H = WALL_H + TRIM_H;
const WALL_T = 0.3;
const FRAME_LIFT = WALL_T / 2 + 0.02;
const ELEVATOR_PX = [1532, 720];

const frame = (id, [px, py], rot) => {
  const [x, z] = P(px, py);
  return { id, x, z, rot, y: 1.7, w: 1.6, h: 1.1 };
};

export const meta = {
  id: 'floor1',
  name: 'Tầng 1',
  height: CEILING_H,
  ceilingHeight: CEILING_H,
  walkable: OUTLINE.map(([x, y]) => P(x, y)),
  elevators: [{ x: P(...ELEVATOR_PX)[0], z: P(...ELEVATOR_PX)[1], rot: 270 }],
  anchors: {
    // trước ô cửa phía Nam; không thẳng hàng cột (145, 978) để camera sau lưng không chui vào cột lúc mới vào tour
    entrance: { x: P(250, 1060)[0], z: P(250, 1060)[1] },
    hall: { x: P(860, 975)[0], z: P(860, 975)[1] },
    elevator: { x: P(1490, 720)[0], z: P(1490, 720)[1] },
  },
  // rot độ theo chiều kim đồng hồ: 0 = treo tường Bắc (mặt nhìn Nam), 180 = tường Nam, -90 = tường Tây.
  frames: [
    frame('s1', [205, 655], 0),
    frame('s2', [310, 655], 0),
    frame('s3', [130, 745], -90),
    frame('s4', [260, 1585], 180),
    frame('s5', [340, 1585], 180),
    frame('s6', [425, 1585], 180),
    frame('s7', [495, 1585], 180),
    frame('s8', [565, 1585], 180),
    frame('s9', [635, 1585], 180),
    frame('s10', [1135, 1585], 180),
    frame('s11', [1205, 1585], 180),
    frame('s12', [1275, 1585], 180),
  ],
  // Chữ vẽ trong sảnh, admin sửa ở "Sửa phòng" > Sảnh tầng > Nội dung (ctx.text)
  texts: {
    'entrance.sign': { label: 'Biển lối vào (ngoài vách kính)', default: 'LỐI VÀO ➜', maxLength: 30 },
  },
};

const canvasTexture = (THREE, canvas) => {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
};

function signTexture(THREE, ctx, text, bg, fg) {
  const c = ctx.createCanvas(512, 128);
  const g = c.getContext('2d');
  g.fillStyle = bg;
  g.fillRect(0, 0, 512, 128);
  g.fillStyle = fg;
  g.font = '800 64px "Segoe UI", Arial, sans-serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  ctx.fitText(g, text, 256, 68, { maxWidth: 496 });
  return canvasTexture(THREE, c);
}

function tileTexture(THREE, ctx) {
  const c = ctx.createCanvas(256, 256);
  const g = c.getContext('2d');
  g.fillStyle = ctx.palette.floor;
  g.fillRect(0, 0, 256, 256);
  const sheen = g.createLinearGradient(0, 0, 256, 256);
  sheen.addColorStop(0, 'rgba(255,255,255,0.16)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(15,23,42,0.025)');
  g.fillStyle = sheen;
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#e2d9cb';
  g.lineWidth = 1.5;
  g.strokeRect(0.75, 0.75, 254.5, 254.5);
  const tex = canvasTexture(THREE, c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1 / 2.4, 1 / 2.4);
  return tex;
}

export function build(THREE, ctx) {
  const scale = ctx.shellScale ?? 1;
  const group = new THREE.Group();
  const colliders = [];
  const { palette, toon } = ctx;
  const at = (px, py) => {
    const [x, z] = P(px, py);
    return [x * scale, z * scale];
  };

  const add = (mesh, shadow = true) => {
    if (shadow) {
      mesh.castShadow = true;
      mesh.receiveShadow = true;
    }
    group.add(mesh);
    return mesh;
  };
  const box = (x, z, w, d, h, mat, y0 = 0) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y0 + h / 2, z);
    return add(m);
  };
  const wall = (a, b, h, t, mat, y0 = 0) => {
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const m = new THREE.Mesh(new THREE.BoxGeometry(L + t * 0.6, h, t), mat);
    m.position.set((a[0] + b[0]) / 2, y0 + h / 2, (a[1] + b[1]) / 2);
    m.rotation.y = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    return add(m);
  };

  // Sàn gạch toàn bộ đường bao
  const outline = OUTLINE.map(([x, y]) => at(x, y));
  const floor = new THREE.Mesh(
    new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, -z)))),
    // màu / ron từ canvas (một viên 2,4 m mỗi lần lặp); vân + độ bóng từ texture gạch thật (4×4 viên mỗi lần lặp)
    ctx.mat('floorTile', { map: tileTexture(THREE, ctx), repeat: [1 / 9.6, 1 / 9.6] }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.08; // dưới sàn phòng (y = 0) 8 cm – như SHELL_FLOOR_Y của _lib/building.js: không z-fighting (Web & Unity)
  floor.receiveShadow = true;
  floor.name = 'shell-floor';
  group.add(floor);

  const wallMat = ctx.mat('wallPaint', { color: palette.wall });
  const trimMat = toon(palette.navy);
  const frameMat = ctx.mat('metal', { color: '#3b4252' });
  const glassMat = ctx.mat('glass', { color: '#a9def5', opacity: 0.35 });

  // Tường bao + vách kính (va chạm lấy từ cạnh walkable trong assembleFloor)
  outline.forEach((a, i) => {
    const b = outline[(i + 1) % outline.length];
    if (OUTLINE[i][2] === 'g') {
      wall(a, b, WALL_H, 0.12, glassMat).castShadow = false;
      wall(a, b, TRIM_H, 0.2, frameMat, WALL_H);
      wall(a, b, 0.15, 0.22, frameMat);
    } else {
      wall(a, b, WALL_H, WALL_T, wallMat);
      wall(a, b, TRIM_H, WALL_T + 0.04, trimMat, WALL_H);
    }
  });

  // Trần tĩnh cho chế độ xem riêng khung tầng (assembleFloor thay bằng auto-ceiling khoét lỗ các phòng)
  const ceiling = new THREE.Mesh(
    new THREE.ShapeGeometry(new THREE.Shape(outline.map(([x, z]) => new THREE.Vector2(x, z)))),
    ctx.mat('ceiling', { color: '#F1F5F9' }),
  );
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.y = CEILING_H;
  ceiling.name = 'ceiling';
  group.add(ceiling);

  // Cột
  for (const [px, py] of COLUMNS) {
    const [x, z] = at(px, py);
    box(x, z, 0.75, 0.75, CEILING_H, ctx.mat('wallPaint', { color: '#d5d8dc' }));
    colliders.push({ x, z, w: 0.75, d: 0.75 });
  }

  // Lối vào: khung cửa kính + chữ "LỐI VÀO"
  const entranceX = at(130, 975)[0] + 0.2;
  for (const py of [866, 1085]) {
    const z = at(130, py)[1];
    box(entranceX, z - 1.7, 0.2, 0.2, 2.8, frameMat);
    box(entranceX, z + 1.7, 0.2, 0.2, 2.8, frameMat);
    box(entranceX, z, 0.25, 3.6, 0.25, frameMat, 2.7);
  }
  const entranceSign = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: signTexture(THREE, ctx, ctx.text('entrance.sign'), palette.navy, '#ffffff'), depthWrite: false }),
  );
  entranceSign.scale.set(4, 1, 1);
  // Đặt ngoài vách kính để camera (luôn ở trong sảnh) không bao giờ đứng sát biển.
  entranceSign.position.set(entranceX - 3, 3.6, at(130, 975)[1]);
  group.add(entranceSign);

  // Khung ảnh trên tường và standee (hỗ trợ layout.shellOverrides)
  for (const f of meta.frames || []) {
    const rot = f.rot || 0;
    const rad = (rot * Math.PI) / 180;
    const rotY = -rad;
    const px = f.x * scale;
    const pz = f.z * scale;

    if (f.kind === 'standee') {
      const w = f.w || 0.8;
      const h = f.h || 2;
      const footW = Math.max(0.6, w + 0.2);
      const footD = 0.45;
      const y = typeof f.y === 'number' && Number.isFinite(f.y) ? f.y : 0.3 + h / 2;
      const legH = Math.max(0.1, y - h / 2);
      const nx = -Math.sin(rad);
      const nz = Math.cos(rad);

      const base = new THREE.Mesh(new THREE.BoxGeometry(footW, 0.06, footD), trimMat);
      base.position.set(px, 0.03, pz);
      base.rotation.y = rotY;
      group.add(base);

      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, legH, 0.06), frameMat);
      leg.position.set(px - nx * 0.03, legH / 2, pz - nz * 0.03);
      leg.rotation.y = rotY;
      group.add(leg);

      const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.04), trimMat);
      back.position.set(px - nx * 0.03, y, pz - nz * 0.03);
      back.rotation.y = rotY;
      group.add(back);

      const top = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.12, 0.06), toon(palette.red));
      top.position.set(px - nx * 0.03, y + h / 2 + 0.08, pz - nz * 0.03);
      top.rotation.y = rotY;
      group.add(top);

      const plate = new THREE.Mesh(new THREE.PlaneGeometry(w, h), toon('#ffffff'));
      plate.name = 'frame:' + f.id;
      plate.position.set(px, y, pz);
      plate.rotation.y = rotY;
      group.add(plate);

      colliders.push({ x: px, z: pz, w: footW, d: footD, rot });
    } else {
      const y = typeof f.y === 'number' && Number.isFinite(f.y) ? f.y : 1.7;
      const w = f.w || 1.6;
      const h = f.h || 1.1;
      const nx = -Math.sin(rad);
      const nz = Math.cos(rad);
      const fx = px + nx * FRAME_LIFT;
      const fz = pz + nz * FRAME_LIFT;

      const back = new THREE.Mesh(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.03), frameMat);
      back.position.set(fx, y, fz);
      back.rotation.y = rotY;
      group.add(back);

      const plate = new THREE.Mesh(new THREE.PlaneGeometry(w, h), toon('#ffffff'));
      plate.name = 'frame:' + f.id;
      plate.position.set(fx + nx * 0.02, y, fz + nz * 0.02);
      plate.rotation.y = rotY;
      group.add(plate);
    }
  }

  // Thang máy: chỉ khai báo trong meta.elevators; cabin (cửa đôi, bảng số tầng, vật cản) do tour dựng
  // (lib/world/elevator.js) để mọi tầng dùng chung một kiểu cabin.

  return { group, colliders };
}
