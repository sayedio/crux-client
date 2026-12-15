import { describe, expect, it } from 'vitest';
import { describeRange, matchPreset, presetRange } from './ranges';

const now = new Date(2026, 10, 30, 15, 0, 0);

describe('date range presets', () => {
  it('counts the current day as part of "last 7 days"', () => {
    expect(presetRange('7d', now)).toEqual({ from: '2026-11-24', to: '2026-11-30' });
    expect(presetRange('30d', now)).toEqual({ from: '2026-11-01', to: '2026-11-30' });
    expect(presetRange('year', now)).toEqual({ from: '2026-01-01', to: '2026-11-30' });
  });

  it('recognises a range that equals a preset', () => {
    expect(matchPreset({ from: '2026-11-24', to: '2026-11-30' }, now)).toBe('7d');
    expect(matchPreset({ from: '2026-11-23', to: '2026-11-30' }, now)).toBeUndefined();
  });

  it('describes open and closed ranges', () => {
    expect(describeRange({ from: '2026-11-01', to: '2026-11-30' })).toBe('1 Nov 2026 to 30 Nov 2026');
    expect(describeRange({ from: '2026-11-01', to: undefined })).toBe('From 1 Nov 2026');
    expect(describeRange({ from: undefined, to: '2026-11-30' })).toBe('Until 30 Nov 2026');
    expect(describeRange({ from: undefined, to: undefined })).toBe('');
  });
});
