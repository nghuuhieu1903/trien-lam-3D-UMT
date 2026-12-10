// Đầu vào điều khiển của khách: trạng thái phím và toán cần ảo (hàm thuần, dễ test).

/** Trạng thái phím giữ; clear() dùng khi cửa sổ mất focus để phím không bị kẹt. */
export function createKeyState() {
  const held = new Set();
  return {
    down(code) { held.add(code); },
    up(code) { held.delete(code); },
    clear() { held.clear(); },
    /** x: phải dương; y: xuống (lùi) dương; run: giữ Shift. */
    axis() {
      const x = (held.has('KeyD') || held.has('ArrowRight') ? 1 : 0) - (held.has('KeyA') || held.has('ArrowLeft') ? 1 : 0);
      const y = (held.has('KeyS') || held.has('ArrowDown') ? 1 : 0) - (held.has('KeyW') || held.has('ArrowUp') ? 1 : 0);
      return { x, y, run: held.has('ShiftLeft') || held.has('ShiftRight') };
    },
  };
}

/** Điểm chạm → vector cần ảo: x,y trong [-1,1], knobX/knobY là độ lệch núm (px), kẹp theo bán kính. */
export function joystickVector(touchX, touchY, rect, radius) {
  let dx = touchX - (rect.left + rect.width / 2), dy = touchY - (rect.top + rect.height / 2);
  const d = Math.hypot(dx, dy);
  if (d > radius) { dx = (dx / d) * radius; dy = (dy / d) * radius; }
  return { x: dx / radius, y: dy / radius, knobX: dx, knobY: dy };
}
