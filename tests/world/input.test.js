import { describe, it, expect } from 'vitest';
import { createKeyState, joystickVector } from '../../lib/world/input.js';

describe('createKeyState', () => {
  it('WASD / mũi tên cho trục đúng dấu (x phải dương, y xuống dương)', () => {
    const k = createKeyState();
    k.down('KeyW');
    expect(k.axis()).toEqual({ x: 0, y: -1, run: false });
    k.down('ArrowRight');
    expect(k.axis()).toEqual({ x: 1, y: -1, run: false });
    k.down('KeyA');
    expect(k.axis().x).toBe(0); // A + phải triệt tiêu
    k.down('ArrowDown');
    expect(k.axis().y).toBe(0);
    k.down('ShiftRight');
    expect(k.axis().run).toBe(true);
  });
  it('clear() trả mọi phím về 0 và run false', () => {
    const k = createKeyState();
    k.down('KeyW'); k.down('ShiftLeft');
    k.clear();
    expect(k.axis()).toEqual({ x: 0, y: 0, run: false });
  });
  it('up() phím không giữ không lỗi; up() nhả đúng phím', () => {
    const k = createKeyState();
    expect(() => k.up('KeyZ')).not.toThrow();
    k.down('KeyS'); k.up('KeyS');
    expect(k.axis().y).toBe(0);
  });
});

describe('joystickVector', () => {
  const rect = { left: 100, top: 200, width: 112, height: 112 };
  const radius = 56;
  it('chạm ngay tâm cho 0', () => {
    expect(joystickVector(156, 256, rect, radius)).toEqual({ x: 0, y: 0, knobX: 0, knobY: 0 });
  });
  it('vượt bán kính bị kẹp về độ dài 1', () => {
    const v = joystickVector(156 + 500, 256, rect, radius);
    expect(v.x).toBeCloseTo(1); expect(v.y).toBeCloseTo(0); expect(v.knobX).toBeCloseTo(56);
    const d = joystickVector(156 + 300, 256 + 300, rect, radius);
    expect(Math.hypot(d.x, d.y)).toBeCloseTo(1);
  });
  it('trong bán kính giữ nguyên tỉ lệ và đúng dấu', () => {
    const v = joystickVector(156 - 28, 256 + 14, rect, radius);
    expect(v.x).toBeCloseTo(-0.5); expect(v.y).toBeCloseTo(0.25);
    expect(v.knobX).toBe(-28); expect(v.knobY).toBe(14);
  });
});
