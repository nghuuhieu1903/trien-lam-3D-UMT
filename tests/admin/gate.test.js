import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { gateReducer, INITIAL_GATE } from '../../lib/admin/gate.js';

describe('gateReducer', () => {
  it('trạng thái đầu là checking, không reauth', () => {
    expect(INITIAL_GATE).toEqual({ phase: 'checking', reauth: false });
  });
  it('session-ok / session-none khi đang kiểm tra', () => {
    expect(gateReducer(INITIAL_GATE, 'session-ok')).toEqual({ phase: 'in', reauth: false });
    expect(gateReducer(INITIAL_GATE, 'session-none')).toEqual({ phase: 'login', reauth: false });
  });
  it('unauthorized khi đang ở trong giữ phase in và bật reauth', () => {
    expect(gateReducer({ phase: 'in', reauth: false }, 'unauthorized')).toEqual({ phase: 'in', reauth: true });
  });
  it('unauthorized khi đang ở màn đăng nhập hoặc checking giữ nguyên', () => {
    const login = { phase: 'login', reauth: false };
    expect(gateReducer(login, 'unauthorized')).toBe(login);
    expect(gateReducer(INITIAL_GATE, 'unauthorized')).toBe(INITIAL_GATE);
  });
  it('login-ok tắt reauth và vào phase in', () => {
    expect(gateReducer({ phase: 'in', reauth: true }, 'login-ok')).toEqual({ phase: 'in', reauth: false });
    expect(gateReducer({ phase: 'login', reauth: false }, 'login-ok')).toEqual({ phase: 'in', reauth: false });
  });
  it('logout về login, tắt reauth', () => {
    expect(gateReducer({ phase: 'in', reauth: true }, 'logout')).toEqual({ phase: 'login', reauth: false });
    expect(gateReducer({ phase: 'in', reauth: false }, 'logout')).toEqual({ phase: 'login', reauth: false });
  });
  it('sự kiện lạ giữ nguyên state', () => {
    const s = { phase: 'in', reauth: false };
    expect(gateReducer(s, 'xyz')).toBe(s);
  });
});

describe('AdminGate giữ Shell khi hết phiên (hồi quy cấu trúc)', () => {
  const src = readFileSync(new URL('../../components/admin/AdminGate.jsx', import.meta.url), 'utf8');
  it('nhánh in luôn trả cùng một fragment: content rồi overlay có điều kiện', () => {
    expect(src).toMatch(/\{content\}\s*\{gate\.reauth\s*&&/);
  });
  it('không có đường return content riêng cho phase in', () => {
    expect(src).not.toMatch(/return content;/);
  });
});
