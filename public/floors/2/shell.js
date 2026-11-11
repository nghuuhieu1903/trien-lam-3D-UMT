// Khung tầng 2 – Phòng Vinh Danh, theo bản vẽ public/panos/lau_2.jpg (tỉ lệ thật, shellScale 1).
// Bỏ hết vách giữa 8 phòng đa năng và hành lang phía Đông: một sảnh lớn, không bàn ghế. Giữ tường bao của
// khối phòng (Bắc, Nam, Tây), cột, lõi thang bộ và lõi kỹ thuật; dáng "Phòng học lớn lầu 8" của bản HTML:
// tường trắng có dải màu chân tường, cửa sổ, trần đèn, tường đầu phòng có màn chiếu, bảng và chữ nổi "VINH DANH".
// Hình học chung của toà nhà (đường bao, cột, lõi, thang máy, hiệu chỉnh px → m) nằm ở ../_lib/building.js.
import {
  P, walkable, ELEVATOR, ELEVATOR_WAIT, buildBuilding, buildWallFrames, frameRun,
} from '../_lib/building.js';

const HEIGHT = 4.5;
const WALL_T = 0.25;
const WINDOW_SILL = 2.8; // cửa sổ trên cao: tường đặc bên dưới để treo khung ảnh
const WINDOW_TOP = 4.2;

// Tường bao khối phòng, đo trên bản vẽ (px): Tây x 205, Bắc y 100, Nam y 864; góc Tây Bắc vát
// (217,146)→(260,100), góc Tây Nam bo R1000 (205,842)→(227,864). Mặt Tây lõi kỹ thuật x 874.
const [WEST_X, NORTH_Z] = P(205, 100);
const SOUTH_Z = P(0, 864)[1];
const CORE_X = P(874, 0)[0];
const NW = [P(205, 165), P(260, 100)]; // tường vát Tây Bắc
const SW = [P(205, 842), P(227, 864)]; // góc bo Tây Nam
// Hành lang Đông cũ (x 762 → 874 px) nay thuộc sảnh; cửa 3 m ra hai dải hành lang thông thoáng Bắc / Nam.
const GATE = [P(762, 0)[0] + 1, P(762, 0)[0] + 4];

// Đoạn tường [a, b, có cửa sổ trên cao?]
const HALL_WALLS = [
  [[NW[1][0], NORTH_Z], [GATE[0], NORTH_Z], true],
  [[GATE[1], NORTH_Z], [CORE_X, NORTH_Z], false],
  [[SW[1][0], SOUTH_Z], [GATE[0], SOUTH_Z], true],
  [[GATE[1], SOUTH_Z], [CORE_X, SOUTH_Z], false],
  [[WEST_X, NW[0][1]], [WEST_X, SW[0][1]], false], // tường đầu phòng
  [NW[0], NW[1], false],
  [SW[0], SW[1], false],
];

// Mặt trong các tường (khung ảnh áp vào đây)
const N_FACE = NORTH_Z + WALL_T / 2;
const S_FACE = SOUTH_Z - WALL_T / 2;
const W_FACE = WEST_X + WALL_T / 2;

// Tường đầu phòng (Tây): màn chiếu + chữ VINH DANH ở ô giữa hai cột z 0 → 8,4 (thẳng lối vào từ thang máy),
// hai bảng trắng ở ô z -8,4 → 0.
const SCREEN_Z = 4.2;
const BOARD_Z = [-5.8, -2.6];

let n = 0;
const nextWall = () => `w${++n}`;
// 40 khung tường: chừa cửa, cột sát tường, màn chiếu và bảng. rot: 0 = tường Bắc, 180 = Nam, -90 = Tây, 90 = mặt lõi Đông.
const WALL_FRAMES = [
  ...frameRun({ ids: nextWall, n: 5, a: -9.6, b: -0.6, fixed: N_FACE, along: 'x', rot: 0 }),
  ...frameRun({ ids: nextWall, n: 5, a: 0.6, b: 10.2, fixed: N_FACE, along: 'x', rot: 0 }),
  ...frameRun({ ids: nextWall, n: 9, a: -16.4, b: -0.3, fixed: CORE_X, along: 'z', rot: 90 }),
  ...frameRun({ ids: nextWall, n: 4, a: 8.6, b: 16.6, fixed: CORE_X, along: 'z', rot: 90 }),
  ...frameRun({ ids: nextWall, n: 5, a: 10.2, b: 0.6, fixed: S_FACE, along: 'x', rot: 180 }),
  ...frameRun({ ids: nextWall, n: 5, a: -0.6, b: -10.2, fixed: S_FACE, along: 'x', rot: 180 }),
  ...frameRun({ ids: nextWall, n: 4, a: 15.8, b: 9.0, fixed: W_FACE, along: 'z', rot: -90 }),
  ...frameRun({ ids: nextWall, n: 3, a: -9.0, b: -13.9, fixed: W_FACE, along: 'z', rot: -90 }),
];

// 30 standee thành 6 cụm vòng tròn 5 tấm, quay mặt ra ngoài; chừa lối thẳng từ thang máy tới màn chiếu
// (dải z -1 → 9) và dải hành lang Đông cũ. Cụm phía Bắc có một tấm nhìn về lối giữa, cụm phía Nam cũng vậy.
const STANDEE = { w: 0.8, h: 2, footW: 1.0, footD: 0.45 };
const RING_R = 2.5;
const CLUSTERS = [
  [-5.4, -4.0, 90], [5.4, -4.0, 90], [-5.4, -12.2, 90], [5.4, -12.2, 90], [-5.4, 12.4, -90], [5.4, 12.4, -90],
];
const STANDEES = CLUSTERS.flatMap(([cx, cz, phi0], c) =>
  Array.from({ length: 5 }, (_, k) => {
    const phi = ((phi0 + k * 72) * Math.PI) / 180;
    const [dx, dz] = [Math.cos(phi), Math.sin(phi)];
    const rot = Math.round((Math.atan2(-dx, dz) * 180) / Math.PI * 1000) / 1000;
    const r3 = (v) => Math.round(v * 1000) / 1000;
    return { id: `t${c * 5 + k + 1}`, kind: 'standee', x: r3(cx + dx * RING_R), z: r3(cz + dz * RING_R), rot, w: STANDEE.w, h: STANDEE.h };
  }),
);

const CENTER = { x: 2.5, z: 2.5 };

export const meta = {
  id: 'floor2',
  name: 'Tầng 2 – Phòng Vinh Danh',
  walkable: walkable(),
  elevators: [{ ...ELEVATOR }],
  anchors: {
    center: CENTER,
    hall: CENTER,
    elevator: { ...ELEVATOR_WAIT },
    entrance: { ...ELEVATOR_WAIT },
  },
  frames: [...WALL_FRAMES, ...STANDEES],
};

function textTexture(THREE, ctx, w, h, draw) {
  const c = ctx.createCanvas(w, h);
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function ceilingTexture(THREE, ctx) {
  const tex = textTexture(THREE, ctx, 128, 128, (g) => {
    g.fillStyle = '#f1f5f9';
    g.fillRect(0, 0, 128, 128);
    g.strokeStyle = '#d7dde5';
    g.lineWidth = 2;
    g.strokeRect(0, 0, 128, 128);
    g.fillStyle = '#ffffff';
    g.fillRect(40, 40, 48, 48); // đèn panel âm trần
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1 / 2.4, 1 / 2.4);
  return tex;
}

export function build(THREE, ctx) {
  const { group, colliders, kit } = buildBuilding(THREE, ctx, { height: HEIGHT });
  const { palette, toon } = ctx;
  const s = kit.scale;
  const wallMat = toon('#f8fafc');
  const baseMat = toon(palette.navy);
  const glassMat = toon('#bfe6f7', { transparent: true, opacity: 0.4, depthWrite: false });

  // Tường bao khối phòng: tường đặc (hoặc tường thấp + cửa sổ trên cao), dải màu chân tường hai mặt
  for (const [a, b, windows] of HALL_WALLS) {
    if (windows) {
      kit.wall(a, b, WINDOW_SILL, WALL_T, wallMat);
      kit.wall(a, b, WINDOW_TOP - WINDOW_SILL, 0.08, glassMat, WINDOW_SILL).castShadow = false;
      kit.wall(a, b, HEIGHT - WINDOW_TOP, WALL_T, wallMat, WINDOW_TOP);
    } else {
      kit.wall(a, b, HEIGHT, WALL_T, wallMat);
    }
    kit.wall(a, b, 0.16, WALL_T + 0.04, baseMat);
    colliders.push(kit.wallCollider(a, b, WALL_T));
  }

  // Trần sảnh (camera trên cao 3,2 m thì tour cắt bỏ, nên chỉ thấy khi đứng trong sảnh)
  const ceilW = (CORE_X - WEST_X) * s;
  const ceilD = (SOUTH_Z - NORTH_Z) * s;
  // tự sáng: mặt trần nhìn xuống chỉ nhận màu cỏ của đèn bán cầu nên trông xanh lá
  const ceilTex = ceilingTexture(THREE, ctx);
  const ceilMat = toon('#ffffff', { map: ceilTex, emissive: '#ffffff', emissiveMap: ceilTex, emissiveIntensity: 0.75 });
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(ceilW, ceilD), ceilMat);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(((CORE_X + WEST_X) / 2) * s, HEIGHT, ((SOUTH_Z + NORTH_Z) / 2) * s);
  ceiling.name = 'ceiling';
  group.add(ceiling);

  // Tường đầu phòng: màn chiếu, hai bảng trắng, bảng chữ nổi "VINH DANH"
  const face = W_FACE * s;
  const onWall = (mesh, z, y, out) => {
    mesh.position.set(face + out, y, z * s);
    mesh.rotation.y = Math.PI / 2; // mặt tấm nhìn sang Đông
    return kit.add(mesh, false);
  };
  const screenTex = textTexture(THREE, ctx, 512, 224, (g, w, h) => {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    g.fillStyle = palette.navy;
    g.font = '800 56px "Segoe UI", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('TỰ HÀO UMT', w / 2, h * 0.42);
    g.fillStyle = palette.red;
    g.fillRect(w / 2 - 80, h * 0.62, 160, 6);
  });
  onWall(new THREE.Mesh(new THREE.BoxGeometry(4.6, 2.1, 0.06), toon('#1f2937')), SCREEN_Z, 1.45, 0.03);
  onWall(new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1.9), toon('#ffffff', { map: screenTex })), SCREEN_Z, 1.45, 0.065);
  for (const z of BOARD_Z) {
    onWall(new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.4, 0.04), toon('#94a3b8')), z, 1.55, 0.02);
    onWall(new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.3), toon('#ffffff')), z, 1.55, 0.045);
  }
  const titleTex = textTexture(THREE, ctx, 1024, 112, (g, w, h) => {
    g.fillStyle = palette.navy;
    g.fillRect(0, 0, w, h);
    g.font = '900 84px "Segoe UI", Arial, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#7a5a12'; // bóng chữ: chữ nổi lên khỏi nền
    g.fillText('VINH DANH', w / 2 + 4, h / 2 + 6);
    g.fillStyle = '#f5c542';
    g.fillText('VINH DANH', w / 2, h / 2 + 2);
  });
  onWall(new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.7, 0.12), toon(palette.red)), SCREEN_Z, 2.85, 0.06);
  onWall(new THREE.Mesh(new THREE.PlaneGeometry(6.4, 0.62), toon('#ffffff', { map: titleTex })), SCREEN_Z, 2.85, 0.125);

  // Khung ảnh tường
  buildWallFrames(THREE, ctx, group, WALL_FRAMES);

  // Standee: chân đế, tấm lưng, dải đỏ trên đầu (gộp InstancedMesh), tấm ảnh 'frame:tN' riêng
  const { w, h, footW, footD } = STANDEE;
  const y = 0.3 + h / 2;
  const parts = [
    [new THREE.BoxGeometry(footW, 0.06, footD), toon(palette.navy), 0.03, 0],
    [new THREE.BoxGeometry(w + 0.1, h + 0.1, 0.04), toon(palette.navy), y, -0.03],
    [new THREE.BoxGeometry(w + 0.1, 0.12, 0.06), toon(palette.red), 0.3 + h + 0.1, -0.03],
    [new THREE.BoxGeometry(0.06, 0.3, 0.06), toon('#3b4252'), 0.15, -0.03],
  ].map(([geo, mat, py, pz]) => ({ mesh: new THREE.InstancedMesh(geo, mat, STANDEES.length), py, pz }));
  const plateMat = toon('#ffffff');
  const m4 = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const one = new THREE.Vector3(1, 1, 1);
  STANDEES.forEach((f, i) => {
    const rad = (f.rot * Math.PI) / 180;
    const [px, pz] = kit.at(f.x, f.z);
    q.setFromAxisAngle(up, -rad);
    const nx = -Math.sin(rad);
    const nz = Math.cos(rad);
    for (const p of parts) {
      p.mesh.setMatrixAt(i, m4.compose(new THREE.Vector3(px + nx * p.pz, p.py, pz + nz * p.pz), q, one));
    }
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(w, h), plateMat);
    plate.name = 'frame:' + f.id;
    plate.position.set(px, y, pz);
    plate.rotation.y = -rad;
    group.add(plate);
    colliders.push({ x: px, z: pz, w: footW, d: footD, rot: f.rot });
  });
  for (const p of parts) kit.add(p.mesh);

  // Thảm tròn dưới mỗi cụm standee
  const rugs = new THREE.InstancedMesh(new THREE.CircleGeometry(RING_R + 0.9, 40), toon('#dbe4f0'), CLUSTERS.length);
  const flat = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
  CLUSTERS.forEach(([cx, cz], i) => {
    const [px, pz] = kit.at(cx, cz);
    rugs.setMatrixAt(i, m4.compose(new THREE.Vector3(px, 0.02, pz), flat, one));
  });
  rugs.receiveShadow = true;
  group.add(rugs);

  // Thang máy: chỉ khai báo trong meta.elevators; cabin do tour dựng (lib/world/elevator.js).
  return { group, colliders };
}
