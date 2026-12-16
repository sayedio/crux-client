import { describe, expect, it } from 'vitest';
import { PAGE_SIZES, parseAsCount, parseAsLocalDate, parseAsPageSize, parseAsPositiveInt } from './parsers';

describe('URL parsers', () => {
  it('accepts only plain local dates', () => {
    expect(parseAsLocalDate.parse('2026-11-30')).toBe('2026-11-30');
    expect(parseAsLocalDate.parse('2026-11-30T00:00:00Z')).toBeNull();
    expect(parseAsLocalDate.parse('yesterday')).toBeNull();
  });

  it('keeps page numbers at 1 or more', () => {
    expect(parseAsPositiveInt.parse('3')).toBe(3);
    expect(parseAsPositiveInt.parse('0')).toBeNull();
    expect(parseAsPositiveInt.parse('-2')).toBeNull();
    expect(parseAsPositiveInt.parse('abc')).toBeNull();
    expect(parseAsPositiveInt.parse('99999')).toBe(10_000);
  });

  it('allows zero for counts but not negatives', () => {
    expect(parseAsCount.parse('0')).toBe(0);
    expect(parseAsCount.parse('-1')).toBeNull();
  });

  it('accepts only the offered page sizes', () => {
    for (const size of PAGE_SIZES) expect(parseAsPageSize.parse(String(size))).toBe(size);
    expect(parseAsPageSize.parse('25')).toBeNull();
  });
});
