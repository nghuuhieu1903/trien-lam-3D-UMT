import { describe, it, expect, afterEach } from 'vitest';
import { clientKey, getRateBucket, checkRateLimit } from '../../lib/server/http.js';

const req = (headers = {}) => new Request('http://localhost:3000/api/x', { headers });

describe('clientKey', () => {
  const prev = process.env.TRUST_PROXY;
  afterEach(() => {
    if (prev === undefined) delete process.env.TRUST_PROXY;
    else process.env.TRUST_PROXY = prev;
  });

  it('chưa tin proxy: lấy mục cuối x-forwarded-for, bỏ qua x-real-ip', () => {
    delete process.env.TRUST_PROXY;
    expect(clientKey(req({ 'x-forwarded-for': '198.51.100.9', 'x-real-ip': '203.0.113.55' }))).toBe('198.51.100.9');
    expect(clientKey(req({ 'x-forwarded-for': '1.1.1.1,  198.51.100.9 ' }))).toBe('198.51.100.9');
  });

  it('hai khách khác x-forwarded-for có khoá khác nhau', () => {
    delete process.env.TRUST_PROXY;
    expect(clientKey(req({ 'x-forwarded-for': '198.51.100.1' }))).not.toBe(clientKey(req({ 'x-forwarded-for': '198.51.100.2' })));
  });

  it("header vắng hoặc rỗng thì 'direct'", () => {
    delete process.env.TRUST_PROXY;
    expect(clientKey(req())).toBe('direct');
    expect(clientKey(req({ 'x-forwarded-for': '  ' }))).toBe('direct');
  });

  it('đã tin proxy: ưu tiên x-real-ip, rồi mục cuối x-forwarded-for', () => {
    process.env.TRUST_PROXY = '1';
    expect(clientKey(req({ 'x-real-ip': '203.0.113.55', 'x-forwarded-for': '198.51.100.9' }))).toBe('203.0.113.55');
    expect(clientKey(req({ 'x-forwarded-for': '1.1.1.1, 198.51.100.9' }))).toBe('198.51.100.9');
  });
});

describe('checkRateLimit (trần theo khoá + trần toàn cục 20x)', () => {
  it('giữ giới hạn theo từng khoá như cũ', () => {
    const b = getRateBucket('test.rateLimit.perKey');
    b.clear();
    for (let i = 0; i < 3; i++) expect(checkRateLimit(b, 'a', 3)).toBe(true);
    expect(checkRateLimit(b, 'a', 3)).toBe(false);
    expect(checkRateLimit(b, 'b', 3)).toBe(true);
  });

  it('vượt 20 x giới hạn khoá trên toàn bộ khoá thì từ chối cả khoá mới', () => {
    const b = getRateBucket('test.rateLimit.global');
    b.clear();
    for (let i = 0; i < 60; i++) expect(checkRateLimit(b, `k${i}`, 3)).toBe(true);
    expect(checkRateLimit(b, 'khoa-moi', 3)).toBe(false);
    expect(b.get('*global*').count).toBe(60);
  });

  it('khoá bị từ chối theo khoá thì không tính vào trần toàn cục', () => {
    const b = getRateBucket('test.rateLimit.noCount');
    b.clear();
    for (let i = 0; i < 10; i++) checkRateLimit(b, 'a', 3);
    expect(b.get('*global*').count).toBe(3);
  });
});
