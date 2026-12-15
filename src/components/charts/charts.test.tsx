import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RankedBars } from './ranked-bars';
import { SegmentedBar } from './segmented-bar';

describe('RankedBars', () => {
  const items = [
    { key: 'a', label: 'Dr. Arif Rahman', sublabel: 'Cardiology', value: 1200, href: '/doctors/a' },
    { key: 'b', label: 'Dr. Nusrat Jahan', value: 6 },
  ];

  it('prints every value with a thousands separator and a spoken unit', () => {
    render(<RankedBars items={items} color="--chart-1" unit="patients" />);
    expect(screen.getByLabelText('Dr. Arif Rahman: 1,200 patients')).toBeInTheDocument();
    expect(screen.getByLabelText('Dr. Nusrat Jahan: 6 patients')).toBeInTheDocument();
    expect(screen.getByText('Cardiology')).toBeInTheDocument();
  });

  it('links only the rows that have a destination', () => {
    render(<RankedBars items={items} color="--chart-2" unit="patients" />);
    const links = screen.getAllByRole('link');
    expect(links).toHaveLength(1);
    expect(links[0]).toHaveAttribute('href', '/doctors/a');
  });

  it('scales the longest bar to the full width', () => {
    const { container } = render(<RankedBars items={items} color="--chart-1" unit="patients" />);
    const bars = container.querySelectorAll<HTMLElement>('span[style*="width"]');
    expect(bars[0]?.style.width).toBe('100%');
    expect(Number.parseFloat(bars[1]?.style.width ?? '100')).toBeLessThan(5);
  });
});

describe('SegmentedBar', () => {
  const segments = [
    { key: 'low', label: 'Low', value: 60, share: 0.6, color: '#2f9e6e' },
    { key: 'high', label: 'High', value: 35, share: 0.35, color: '#d9822b' },
    { key: 'crit', label: 'Critical', value: 5, share: 0.05, color: '#c8483f' },
    { key: 'none', label: 'Moderate', value: 0, share: 0, color: '#e0b43b' },
  ];

  it('describes every part to assistive tech, in one sentence', () => {
    render(<SegmentedBar segments={segments} unit="patients" />);
    expect(
      screen.getByRole('img', {
        name: 'Low: 60 patients, High: 35 patients, Critical: 5 patients, Moderate: 0 patients',
      }),
    ).toBeInTheDocument();
  });

  it('prints a share only inside parts wide enough to hold it', () => {
    render(<SegmentedBar segments={segments} unit="patients" />);
    const bar = screen.getByRole('img');
    expect(within(bar).getByText('60%')).toBeInTheDocument();
    expect(within(bar).getByText('35%')).toBeInTheDocument();
    expect(within(bar).queryByText('5%')).not.toBeInTheDocument();
  });

  it('keeps every label in the legend so color is never the only signal', () => {
    render(<SegmentedBar segments={segments} unit="patients" />);
    for (const label of ['Low', 'High', 'Critical', 'Moderate']) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });
});
