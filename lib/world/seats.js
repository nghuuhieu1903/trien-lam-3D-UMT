// Ghế ngồi xem (meta.seats của phòng, assembleFloor đổi sang toạ độ thế giới): tư thế camera khi ngồi
// và ghế gần nhất để gợi ý "Ngồi xuống". Hàm thuần, không cần three.js.

export const SEATED_EYE = 1.15; // tầm mắt khi ngồi, tính từ sàn chỗ ghế (bậc khán đài)
export const SEAT_RANGE = 1.0; // đứng cách chỗ đứng của ghế trong bán kính này thì gợi ý "Ngồi xuống"

/**
 * world: { x, y?, z, rot } – rot độ theo chiều kim đồng hồ, 0 = nhìn về +Z (như khung ảnh).
 * -> { eye: { x, y, z }, dir: { x, z } (vectơ đơn vị hướng nhìn), yaw (rad, quy ước state.rot: hướng (sin, cos)) }
 */
export function seatView({ x, y = 0, z, rot }) {
  const rad = (rot * Math.PI) / 180;
  const dir = { x: -Math.sin(rad), z: Math.cos(rad) };
  return { eye: { x, y: y + SEATED_EYE, z }, dir, yaw: Math.atan2(dir.x, dir.z) };
}

/** Ghế (bản ghi của assembleFloor) có chỗ đứng gần (px, pz) nhất trong bán kính range, hoặc null. */
export function nearestSeat(seats, px, pz, range = SEAT_RANGE) {
  let best = null;
  (seats || []).forEach((rec, index) => {
    const distance = Math.hypot(rec.world.standX - px, rec.world.standZ - pz);
    if (distance < range && (!best || distance < best.distance)) best = { index, rec, distance };
  });
  return best;
}
