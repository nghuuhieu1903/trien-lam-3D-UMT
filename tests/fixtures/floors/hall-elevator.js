// Khung tầng thử cho smoke `elevator`: sảnh chữ nhật, thang máy cùng vị trí mặt bằng với tầng 1
// (sau khi nhân shellScale 1,75: x 0,9375 × 1,75, z 30,5 × 1,75). Chỉ dùng khi chưa có shell.js thật.
const EX = 0.9375 * 1.75;
const EZ = 30.5 * 1.75;

export const meta = {
  id: 'hall-elevator',
  name: 'Sảnh thử thang máy',
  walkable: [[-32, -32], [32, -32], [32, 56], [-32, 56]],
  elevators: [{ x: EX, z: EZ, rot: 0 }],
  anchors: {
    entrance: { x: EX, z: 44 },
    hall: { x: 0, z: 30 },
    elevator: { x: EX, z: 28.7 * 1.75 },
  },
  frames: [],
};

export function build(THREE, ctx) {
  const scale = ctx.shellScale ?? 1;
  const group = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.BoxGeometry(64 * scale, 0.1, 88 * scale), ctx.toon('#e9e3d7'));
  floor.position.set(0, -0.04, 12 * scale);
  floor.receiveShadow = true;
  group.add(floor);
  const wallMat = ctx.toon(ctx.palette.wall);
  const wall = (x, z, w, d) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 3, d), wallMat);
    m.position.set(x, 1.5, z);
    group.add(m);
  };
  wall(0, -32 * scale, 64 * scale, 0.3);
  wall(0, 56 * scale, 64 * scale, 0.3);
  wall(-32 * scale, 12 * scale, 0.3, 88 * scale);
  wall(32 * scale, 12 * scale, 0.3, 88 * scale);
  return { group, colliders: [] };
}
