import { describe, expect, it } from 'vitest';
import { describeChange, formatNumber, percentChange, pluralize } from './number';

describe('number formatting', () => {
  it('groups thousands', () => {
    expect(formatNumber(5012)).toBe('5,012');
    expect(formatNumber(0)).toBe('0');
  });

  it('pluralizes with the count included', () => {
    expect(pluralize(1, 'doctor')).toBe('1 doctor');
    expect(pluralize(2, 'doctor')).toBe('2 doctors');
    expect(pluralize(0, 'patient')).toBe('0 patients');
    expect(pluralize(3, 'person', 'people')).toBe('3 people');
    expect(pluralize(1200, 'patient')).toBe('1,200 patients');
  });

  it('computes percent change and refuses a zero base', () => {
    expect(percentChange(108, 100)).toBeCloseTo(8);
    expect(percentChange(50, 100)).toBeCloseTo(-50);
    expect(percentChange(0, 0)).toBe(0);
    expect(percentChange(5, 0)).toBeUndefined();
  });

  it('words the change for a sentence', () => {
    expect(describeChange(108, 100)).toBe('up 8%');
    expect(describeChange(97, 100)).toBe('down 3%');
    expect(describeChange(100, 100)).toBe('the same as');
    expect(describeChange(5, 0)).toBe('up from none');
    expect(describeChange(1005, 1000)).toBe('up 0.5%');
  });
});
