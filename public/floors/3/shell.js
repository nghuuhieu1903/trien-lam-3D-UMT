// Khung tầng 3 – Thư viện & Phòng Lab. Không có bản vẽ riêng: cùng khối nhà với lầu 2 (đường bao, lõi
// thang bộ, lõi kỹ thuật, thang máy – dùng chung ../_lib/building.js), bên trong là sàn trống để đặt 4 phòng
// libhall, winlab, imac, studio thành hai dãy hai bên hành lang giữa rộng 4 m (z -0,6 → 3,4, chạy Đông–Tây,
// thông ra sảnh thang máy ở đầu Đông). Vị trí phòng nằm trong storage-seed/data/layout.json.
import { walkable, COLUMNS, ELEVATOR, ELEVATOR_WAIT, buildBuilding, buildWallFrames, buildStandees, buildCeiling } from '../_lib/building.js';

const HEIGHT = 5.0;

// Chỉ giữ hàng cột z = 0 (nằm trong hành lang giữa, còn ≥ 2,9 m lối đi phía Nam). Các cột khác của lưới
// rơi vào bên trong 4 phòng theo bố cục khởi tạo nên bỏ ở tầng này (phòng tự có tường, không cần cột lộ ra).
const CORRIDOR_COLUMNS = COLUMNS.filter(([, z]) => z === 0);

const CORRIDOR = { x: 2.5, z: 1.4 };

export const meta = {
  id: 'floor3',
  name: 'Lầu 3 – Thư viện & Phòng Lab',
  height: HEIGHT, // tường + lõi: tour cắt ngay dưới mức này khi camera ở cao hơn
  ceilingHeight: HEIGHT,
  walkable: walkable(),
  elevators: [{ ...ELEVATOR }],
  anchors: {
    center: CORRIDOR,
    hall: CORRIDOR,
    elevator: { ...ELEVATOR_WAIT },
    entrance: { ...ELEVATOR_WAIT },
  },
  frames: [],
};

export function build(THREE, ctx) {
  const { group, colliders, kit } = buildBuilding(THREE, ctx, {
    height: HEIGHT,
    columns: CORRIDOR_COLUMNS,
    floor: { base: ctx.palette.floor, line: '#ddd3c4' },
  });
  // Trần phủ cả đường bao đi được (hành lang giữa, sảnh thang máy, hành lang ngoài – sàn lầu 4 che phía trên).
  // Phòng có trần riêng thấp hơn; camera góc ba trên cao thì tour cắt khung tầng dưới meta.height nên trần này ẩn.
  buildCeiling(THREE, ctx, kit, walkable(), HEIGHT);
  // Khung ảnh tường và standee (hỗ trợ layout.shellOverrides)
  buildWallFrames(THREE, ctx, group, meta.frames);
  buildStandees(THREE, ctx, group, colliders, (meta.frames || []).filter((f) => f.kind === 'standee'));
  // Thang máy: chỉ khai báo trong meta.elevators; cabin do tour dựng (lib/world/elevator.js).
  return { group, colliders };
}
