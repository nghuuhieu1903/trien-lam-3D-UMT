// Fixture: meta hợp lệ nhưng build() ném lỗi.
export const meta = {
  id: 'broken-throws',
  name: 'Phòng hỏng',
  floor: 1,
  size: { w: 9, d: 8, h: 3.2 },
  doors: [{ id: 'main', wall: 'S', offset: 0, width: 2.0, height: 2.6 }],
  frames: [
    { id: 'f1', wall: 'N', offset: -2, y: 1.7, w: 1.6, h: 1.1 },
    { id: 'f2', wall: 'N', offset: 2, y: 1.7, w: 1.6, h: 1.1 },
    { id: 'f3', wall: 'E', offset: 0, y: 1.7, w: 1.6, h: 1.1 },
    { id: 'f4', wall: 'W', offset: 0, y: 1.7, w: 1.6, h: 1.1 },
  ],
  spawn: { x: 0, z: 2.5, facing: 'N' },
};

export function build() {
  throw new Error('boom từ build');
}
