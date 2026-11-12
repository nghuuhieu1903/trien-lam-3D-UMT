// Khung tầng 9 – Sảnh lớn & Hội trường, theo bản vẽ public/panos/lau_9.jpg (tỉ lệ thật, shellScale 1).
// Cùng khối nhà với lầu 2 (đường bao, lõi thang bộ Tây Bắc, lõi kỹ thuật Đông, thang máy – ../_lib/building.js):
// đặt đường bao chung lên lau_9.jpg theo hiệu chỉnh bên dưới thì trùng bản vẽ trong khoảng 0,2 m (đo trên ảnh qua P():
// mép trong lan can Bắc 0,0 m, mép trong lan can Nam 0,16 m, vách kính Tây ≤ 0,2 m, mặt Tây lõi kỹ thuật 0,02 m,
// khối giếng thang máy ≤ 0,15 m).
// Khối Hội trường + Giảng đường KHÔNG dựng ở đây: phòng public/rooms/auditorium.js (24 × 22 m) đặt vào đó qua bố cục
// (storage-seed/data/layout.json, xoay 90° cho sân khấu về phía Giảng đường, cửa mở ra Sảnh lớn). Vùng đó để trống,
// không có tường. Khung tầng chỉ dựng: tường Sảnh lớn (tường vát Tây Bắc, tường kính Bắc ra hành lang có mái che,
// đoạn tường Tây), trần Sảnh, cột ngoài hội trường, 25 khung ảnh. Không bàn ghế.
//
// Hiệu chỉnh px → m của lau_9.jpg (1086 × 990 px, ảnh quét khác cỡ / lệch so với lau_2.jpg): 11 cột đo được trên ảnh
// (các cột giữa khối hội trường bị ghế che) có trục x ≈ 263,4 / 507,2 / 754,7 px (245,7 px cho 10 800 mm, đường kích
// thước "10800 | 10800" trên cùng) và hàng y ≈ 117,3 / 309,4 / 503,7 / 695,0 / 886,8 px (192,4 px cho 8 400 mm).
// Khớp bình phương nhỏ nhất một tỉ lệ chung cho lưới cột 10,8 × 8,4 m: 22,847 px/m, cột giữa toà nhà (gốc toạ độ)
// ở (508,59; 502,44) px; sai số từng cột ≤ 0,15 m. Kiểm tra chéo: "23900" bề ngang hội trường = 546 px (22,85 px/m).
import { walkable, COLUMNS, CORE_X, ELEVATOR, ELEVATOR_WAIT, buildBuilding, buildWallFrames, buildHallWalls, buildCeiling, frameRun } from '../_lib/building.js';

const PX_PER_M = 22.847;
const ORIGIN_PX = [508.587, 502.443];
const P = (x, y) => [(x - ORIGIN_PX[0]) / PX_PER_M, (y - ORIGIN_PX[1]) / PX_PER_M];
// Sa bàn (storage-seed/data/layout.json, tầng 9): pxPerMeter = PX_PER_M, góc trên trái của ảnh ở P(0, 0).

const HEIGHT = 4.5;
const WALL_T = 0.25;

// Sảnh lớn đo trên bản vẽ (px): tường đặc vát Tây Bắc (237,162)→(280,112.8)→(307,112.8), cong xuống tường Tây
// x 217 (182 → 247, tới tường Bắc khối hội trường); vách Bắc là hai nét y 108,5 / 117 (tâm 112,8) chạy liền tới mặt
// Tây lõi kỹ thuật (x 906). Bản vẽ không vẽ cửa nào trên vách này nên không khoét cửa: hành lang có mái che vào từ
// góc Tây Bắc (vòng qua tường vát, xuống dải phía Tây) – test shellHall kiểm tra đi tới được.
const NW = [P(237, 162), P(280, 112.8), P(307, 112.8)];
const WEST = [P(217, 182), P(217, 247)];
const NORTH_Z = NW[2][1];
const HALL_NORTH_Z = WEST[1][1]; // tường Bắc khối hội trường trên bản vẽ (Sảnh lớn sâu 6 m)
// Trần Sảnh phủ tới mặt Bắc của phòng hội trường theo bố cục khởi tạo (phòng xoay 90°, sâu 24 m theo Bắc–Nam, tâm
// z 4,2 → mép Bắc z −7,8), để trước cửa hội trường không hở trần.
const SANH_SOUTH_Z = -7.8;

// Đoạn tường [a, b, có cửa sổ trên cao?]: tường Bắc đặc tới 2,8 m (treo khung ảnh), kính phía trên.
const HALL_WALLS = [
  [NW[0], NW[1], false],
  [NW[1], NW[2], false],
  [NW[0], WEST[0], false],
  [WEST[0], WEST[1], false],
  [NW[2], [CORE_X, NORTH_Z], true],
];

// Cột: bỏ 4 cột trục x -10,8 và 0 ở hàng z 0 và 8,4 – chúng rơi vào trong hội trường, phòng tự có kết cấu. Hàng z -8,4
// đứng trong Sảnh sát tường Bắc hội trường, trục x 10,8 sát tường Đông, hàng Bắc / Nam trên tường Sảnh và hành lang Nam.
const HALL_COLUMNS = COLUMNS.filter(([x, z]) => !(x < 10 && (z === 0 || z === 8.4)));

// 25 khung ảnh thành cụm: tường Bắc Sảnh lớn (hai ô giữa ba cột), mặt Tây lõi kỹ thuật dọc hành lang Đông (hai đoạn
// hai bên sảnh thang máy), đoạn tường Tây Sảnh. rot: 0 = nhìn Nam, 90 = nhìn Tây, -90 = nhìn Đông.
const N_FACE = NORTH_Z + WALL_T / 2;
const W_FACE = WEST[0][0] + WALL_T / 2;
let n = 0;
const ids = () => `w${++n}`;
const FRAMES = [
  ...frameRun({ ids, n: 5, a: -8.4, b: -0.7, fixed: N_FACE, along: 'x', rot: 0 }),
  ...frameRun({ ids, n: 5, a: 0.7, b: 10.2, fixed: N_FACE, along: 'x', rot: 0 }),
  ...frameRun({ ids, n: 9, a: -16.4, b: -0.3, fixed: CORE_X, along: 'z', rot: 90 }),
  ...frameRun({ ids, n: 4, a: 8.6, b: 16.6, fixed: CORE_X, along: 'z', rot: 90 }),
  ...frameRun({ ids, n: 2, a: WEST[0][1], b: WEST[1][1], fixed: W_FACE, along: 'z', rot: -90 }),
];

const LOBBY = { x: 2.5, z: (NORTH_Z + HALL_NORTH_Z) / 2 }; // giữa Sảnh lớn, trước cửa hội trường

export const meta = {
  id: 'floor9',
  name: 'Lầu 9 – Hội trường',
  height: HEIGHT, // tường + trần Sảnh lớn: tour cắt ngay dưới mức này khi camera ở cao hơn
  walkable: walkable(),
  elevators: [{ ...ELEVATOR }],
  anchors: {
    center: LOBBY,
    hall: LOBBY,
    elevator: { ...ELEVATOR_WAIT },
    entrance: { ...ELEVATOR_WAIT },
  },
  frames: FRAMES,
};

export function build(THREE, ctx) {
  const { group, colliders, kit } = buildBuilding(THREE, ctx, { height: HEIGHT, columns: HALL_COLUMNS });
  colliders.push(...buildHallWalls(THREE, ctx, kit, HALL_WALLS, { height: HEIGHT, thick: WALL_T }));
  // Trần Sảnh lớn, tới mặt Bắc hội trường
  buildCeiling(THREE, ctx, kit, [NW[1], NW[2], [CORE_X, NORTH_Z], [CORE_X, SANH_SOUTH_Z], [WEST[1][0], SANH_SOUTH_Z], WEST[1], WEST[0], NW[0]], HEIGHT);
  // meta.frames (không phải FRAMES): trang quản trị có thể thay danh sách khung (layout.shellOverrides)
  buildWallFrames(THREE, ctx, group, meta.frames);
  // Thang máy: chỉ khai báo trong meta.elevators; cabin do tour dựng (lib/world/elevator.js).
  return { group, colliders };
}
