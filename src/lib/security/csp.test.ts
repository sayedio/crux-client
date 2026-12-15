import { describe, expect, it } from 'vitest';
import { buildCsp, createNonce } from './csp';

describe('buildCsp', () => {
  it('allows scripts only with the nonce and never in production with eval', () => {
    const csp = buildCsp('abc123');
    expect(csp).toContain("script-src 'self' 'nonce-abc123' 'strict-dynamic'");
    expect(csp).not.toContain('unsafe-eval');
    expect(csp).not.toMatch(/script-src[^;]*unsafe-inline/);
  });

  it('only adds eval and websockets for development', () => {
    const csp = buildCsp('abc123', { dev: true });
    expect(csp).toContain("'unsafe-eval'");
    expect(csp).toContain('connect-src');
    expect(csp).toContain('ws:');
  });

  it('blocks framing, plugins and foreign form targets', () => {
    const csp = buildCsp('n');
    expect(csp).toContain("frame-ancestors 'none'");
    expect(csp).toContain("object-src 'none'");
    expect(csp).toContain("form-action 'self'");
    expect(csp).toContain("base-uri 'self'");
  });
});

describe('createNonce', () => {
  it('is unique per call', () => {
    expect(createNonce()).not.toBe(createNonce());
  });
});
