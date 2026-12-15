import { describe, expect, it } from 'vitest';
import { formatPhone, telHref } from './phone';

describe('phone formatting', () => {
  it('groups the tail of an E.164 number', () => {
    expect(formatPhone('+8801712345678')).toBe('+880 1712 345678');
    expect(formatPhone('+8801812345678')).toBe('+880 1812 345678');
  });

  it('leaves anything it does not understand alone', () => {
    expect(formatPhone('01712345678')).toBe('01712345678');
    expect(formatPhone('')).toBe('');
  });

  it('builds a tel link from digits and the plus sign only', () => {
    expect(telHref('+880 1712-345678')).toBe('tel:+8801712345678');
  });
});
