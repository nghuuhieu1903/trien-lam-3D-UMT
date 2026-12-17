import { describe, it, expect, beforeAll } from 'vitest';
import nextConfig from '../../next.config.mjs';

// Header bảo mật cho bản Node: CSP chặn nạp script/kết nối ra ngoài, HSTS ép HTTPS,
// không lộ "X-Powered-By: Next.js".
let global;

function parseCsp(value) {
  return Object.fromEntries(
    value
      .split(';')
      .map((d) => d.trim())
      .filter(Boolean)
      .map((d) => {
        const [name, ...sources] = d.split(/\s+/);
        return [name, sources];
      }),
  );
}

beforeAll(async () => {
  const rules = await nextConfig.headers();
  const rule = rules.find((r) => r.source === '/:path*');
  global = Object.fromEntries(rule.headers.map((h) => [h.key.toLowerCase(), h.value]));
});

describe('security headers', () => {
  it('turns off the X-Powered-By header', () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });

  it('sends HSTS for one year without includeSubDomains/preload', () => {
    const hsts = global['strict-transport-security'];
    expect(hsts).toBe('max-age=31536000');
  });

  it('sends a Content-Security-Policy that only allows same-origin resources', () => {
    const csp = parseCsp(global['content-security-policy'] || '');
    expect(csp['default-src']).toEqual(["'self'"]);
    expect(csp['object-src']).toEqual(["'none'"]);
    expect(csp['base-uri']).toEqual(["'self'"]);
    expect(csp['form-action']).toEqual(["'self'"]);
    expect(csp['frame-ancestors']).toEqual(["'self'"]);
  });

  it('allows what the tour and admin actually need (inline Next scripts, blob/data images and models)', () => {
    const csp = parseCsp(global['content-security-policy'] || '');
    expect(csp['script-src']).toEqual(expect.arrayContaining(["'self'", "'unsafe-inline'"]));
    expect(csp['style-src']).toEqual(["'self'", "'unsafe-inline'"]);
    expect(csp['img-src']).toEqual(["'self'", 'data:', 'blob:']);
    expect(csp['media-src']).toEqual(["'self'", 'blob:']);
    expect(csp['connect-src']).toEqual(["'self'", 'blob:', 'data:']);
    expect(csp['font-src']).toEqual(["'self'", 'data:']);
    expect(csp['worker-src']).toEqual(["'self'", 'blob:']);
  });

  it('never allows remote hosts or wildcards in any directive', () => {
    const csp = parseCsp(global['content-security-policy'] || '');
    for (const [name, sources] of Object.entries(csp)) {
      for (const s of sources) {
        expect(s, `${name} ${s}`).not.toMatch(/^(https?:|\*|wss?:)/);
      }
    }
  });

  it("allows 'wasm-unsafe-eval' so the meshopt decoder can unpack compressed .glb (mascot.glb)", () => {
    const csp = parseCsp(global['content-security-policy'] || '');
    expect(csp['script-src']).toContain("'wasm-unsafe-eval'");
  });

  it("only allows 'unsafe-eval' in development (Next dev/HMR needs it)", () => {
    const csp = parseCsp(global['content-security-policy'] || '');
    const hasEval = csp['script-src'].includes("'unsafe-eval'");
    expect(hasEval).toBe(process.env.NODE_ENV === 'development');
  });
});
