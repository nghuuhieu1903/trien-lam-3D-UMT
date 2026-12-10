import { describe, it, expect, afterEach } from 'vitest';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { hashPassword, verifyPassword, signSession, verifySession, createLimiter, ensureAuth, SESSION_TTL_MS, LOCK_MS, MAX_PASSWORD_LENGTH } from '../../lib/server/auth.js';
import { createStore } from '../../lib/server/store.js';

describe('mật khẩu', () => {
  it('đúng và sai', () => {
    const stored = hashPassword('mật-khẩu 🏆');
    expect(stored).toMatch(/^scrypt\$[^$]+\$[^$]+$/);
    expect(verifyPassword('mật-khẩu 🏆', stored)).toBe(true);
    expect(verifyPassword('sai', stored)).toBe(false);
  });
  it('muối ngẫu nhiên', () => {
    expect(hashPassword('a')).not.toBe(hashPassword('a'));
  });
  it('chuỗi băm hỏng hoặc đầu vào lạ / quá dài thì false hoặc từ chối trước scryptSync', () => {
    const valid = hashPassword('a');
    expect(verifyPassword('a', 'rác')).toBe(false);
    expect(verifyPassword('a', 'scrypt$$')).toBe(false);
    expect(verifyPassword('a', undefined)).toBe(false);
    expect(verifyPassword(undefined, valid)).toBe(false);
    expect(verifyPassword('x'.repeat(MAX_PASSWORD_LENGTH + 1), valid)).toBe(false);
    expect(() => hashPassword('x'.repeat(MAX_PASSWORD_LENGTH + 1))).toThrow();
  });
});

describe('phiên', () => {
  const t0 = 1_700_000_000_000;
  it('hợp lệ trong 8 giờ', () => {
    const token = signSession('s', t0);
    expect(SESSION_TTL_MS).toBe(8 * 3600 * 1000);
    expect(verifySession(token, 's', t0)).toBe(true);
    expect(verifySession(token, 's', t0 + SESSION_TTL_MS - 1000)).toBe(true);
  });
  it('hết hạn sau 8 giờ 1 giây', () => {
    expect(verifySession(signSession('s', t0), 's', t0 + SESSION_TTL_MS + 1000)).toBe(false);
  });
  it('sai secret hoặc bị sửa thì từ chối', () => {
    const token = signSession('s', t0);
    expect(verifySession(token, 'khác', t0)).toBe(false);
    const [exp, sig] = token.split('.');
    expect(verifySession(`${Number(exp) + 1000}.${sig}`, 's', t0)).toBe(false);
    for (const bad of ['', 'abc', 'a.b', undefined, null, `${exp}.`]) expect(verifySession(bad, 's', t0)).toBe(false);
  });
});

describe('createLimiter', () => {
  const t0 = 1_000_000;
  it('sai lần thứ 5 thì locked, sau 15 phút thì mở', () => {
    const l = createLimiter();
    for (let i = 0; i < 4; i++) {
      expect(l.fail('ip', t0).locked).toBe(false);
      expect(l.check('ip', t0).locked).toBe(false);
    }
    expect(l.fail('ip', t0).locked).toBe(true);
    const st = l.check('ip', t0 + 1000);
    expect(st.locked).toBe(true);
    expect(st.retryAfterMs).toBe(LOCK_MS - 1000);
    expect(LOCK_MS).toBe(15 * 60 * 1000);
    expect(l.check('ip', t0 + LOCK_MS).locked).toBe(false);
    expect(l.fail('ip', t0 + LOCK_MS).locked).toBe(false); // đếm lại từ đầu
  });
  it('khoá theo từng khoá riêng', () => {
    const l = createLimiter();
    for (let i = 0; i < 5; i++) l.fail('a', t0);
    expect(l.check('a', t0).locked).toBe(true);
    expect(l.check('b', t0).locked).toBe(false);
  });
  it('reset xoá số lần sai của khoá đó', () => {
    const l = createLimiter();
    for (let i = 0; i < 4; i++) l.fail('a', t0);
    l.reset('a');
    expect(l.fail('a', t0).locked).toBe(false);
  });
  it('tổng 20 lần sai trong 15 phút thì khoá mọi địa chỉ', () => {
    const l = createLimiter();
    for (let i = 0; i < 20; i++) l.fail(`ip${i}`, t0 + i);
    const st = l.check('hoàn-toàn-mới', t0 + 100);
    expect(st.locked).toBe(true);
    expect(st.retryAfterMs).toBe(LOCK_MS - 100);
    expect(l.check('hoàn-toàn-mới', t0 + LOCK_MS).locked).toBe(false); // lần sai đầu đã hết hạn
  });
  it('reset không xoá bộ đếm toàn cục', () => {
    const l = createLimiter();
    for (let i = 0; i < 20; i++) l.fail(`ip${i}`, t0);
    l.reset('ip0');
    expect(l.check('ip0', t0).locked).toBe(true);
  });
});

describe('ensureAuth', () => {
  let root;
  afterEach(async () => { if (root) await rm(root, { recursive: true, force: true }); });

  it('tạo auth.json từ biến môi trường, chỉ một lần', async () => {
    root = await mkdtemp(path.join(os.tmpdir(), 'umt-auth-'));
    const store = createStore(root);
    const [a, b] = await Promise.all([ensureAuth(store, 'pw12345678'), ensureAuth(store, 'pw12345678')]);
    expect(a).toEqual(b);
    expect(Object.keys(a).sort()).toEqual(['hash', 'secret']);
    expect(verifyPassword('pw12345678', a.hash)).toBe(true);
    expect(a.secret.length).toBeGreaterThanOrEqual(32);
    expect(await ensureAuth(store, 'khác')).toEqual(a);
  });

  it('thiếu biến môi trường và chưa có auth.json thì null', async () => {
    root = await mkdtemp(path.join(os.tmpdir(), 'umt-auth-'));
    expect(await ensureAuth(createStore(root), undefined)).toBeNull();
    expect(await ensureAuth(createStore(root), '')).toBeNull();
  });
});
