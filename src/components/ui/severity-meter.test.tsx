import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Severity } from '@/shared';
import { SeverityMeter } from './severity-meter';

describe('SeverityMeter', () => {
  it.each([
    ['LOW', 'Low', 1],
    ['MODERATE', 'Moderate', 2],
    ['HIGH', 'High', 3],
    ['CRITICAL', 'Critical', 4],
  ] as [Severity, string, number][])('names %s and fills %i of 4 segments', (level, label, rank) => {
    render(<SeverityMeter level={level} />);
    const meter = screen.getByRole('img', { name: `Severity: ${label} (${rank} of 4)` });
    const filled = Array.from(meter.children).filter((el) => !el.className.includes('bg-surface-3'));
    expect(filled).toHaveLength(rank);
    expect(screen.getByText(label)).toBeInTheDocument();
  });

  it('can hide the text and still keep an accessible name', () => {
    render(<SeverityMeter level="HIGH" hideLabel />);
    expect(screen.queryByText('High')).not.toBeInTheDocument();
    expect(screen.getByRole('img', { name: /severity: high/i })).toBeInTheDocument();
  });
});
