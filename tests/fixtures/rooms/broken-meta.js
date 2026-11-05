// Fixture: meta thiếu doors.
export const meta = {
  id: 'broken-meta',
  name: 'Phòng thiếu cửa',
  floor: 1,
  size: { w: 9, d: 8, h: 3.2 },
  frames: [],
  spawn: { x: 0, z: 2.5, facing: 'N' },
};

export function build(THREE) {
  return { group: new THREE.Group(), colliders: [] };
}
