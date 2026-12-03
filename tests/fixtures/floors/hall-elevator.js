// Khung tầng thử cho smoke `elevator`: sảnh chữ nhật, thang máy cùng vị trí mặt bằng với tầng 1
// (sau khi nhân shellScale 1,75: x 17,05 × 1,75, z -2,25 × 1,75, quay cửa Tây rot 270). Chỉ dùng khi chưa có shell.js thật.
const EX = 17.05 * 1.75;
const EZ = -2.25 * 1.75;

export const meta = {
  id: 'hall-elevator',
  name: 'Sảnh thử thang máy',
  walkable: [[-35, -35], [35, -35], [35, 35], [-35, 35]],
  elevators: [{ x: EX, z: EZ, rot: 270 }],
  anchors: {
    entrance: { x: -20, z: EZ },
    hall: { x: 0, z: EZ },
    elevator: { x: 16.0 * 1.75, z: EZ },
  },
  frames: [],
};

export function build(THREE, ctx) {
  const scale = ctx.shellScale ?? 1;
  const group = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.BoxGeometry(70 * scale, 0.1, 70 * scale), ctx.toon('#e9e3d7'));
  floor.position.set(0, -0.04, 0);
  floor.receiveShadow = true;
  group.add(floor);
  const wallMat = ctx.toon(ctx.palette.wall);
  const wall = (x, z, w, d) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 3, d), wallMat);
    m.position.set(x, 1.5, z);
    group.add(m);
  };
  wall(0, -35 * scale, 70 * scale, 0.3);
  wall(0, 35 * scale, 70 * scale, 0.3);
  wall(-35 * scale, 0, 0.3, 70 * scale);
  wall(35 * scale, 0, 0.3, 70 * scale);
  return { group, colliders: [] };
}
