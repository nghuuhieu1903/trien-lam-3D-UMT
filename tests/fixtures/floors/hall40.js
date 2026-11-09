// Khung tầng mẫu 40×40 quanh gốc, dùng cho test ghép tầng.
export const meta = {
  id: 'hall40',
  name: 'Sảnh 40×40',
  walkable: [[-20, -20], [20, -20], [20, 20], [-20, 20]],
  elevators: [{ x: 0, z: -15, rot: 0 }],
  anchors: { hall: { x: 0, z: 0 } },
  frames: [],
};

export function build(THREE) {
  const group = new THREE.Group();
  const floor = new THREE.Mesh(new THREE.BoxGeometry(40, 0.1, 40), new THREE.MeshBasicMaterial());
  floor.position.y = -0.05;
  group.add(floor);
  return { group, colliders: [] };
}
