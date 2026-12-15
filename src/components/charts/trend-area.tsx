'use client';

import {
  Bar,
  BarChart,
  CartesianGrid,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useChartTheme } from '@/hooks/use-chart-theme';
import { formatDate, formatMonth, formatShortDate } from '@/lib/format/date';
import { formatDecimal, formatNumber } from '@/lib/format/number';
import type { TrendInterval } from '@/shared';

export interface TrendPoint {
  bucket: string;
  count: number;
}

interface TrendChartProps {
  points: TrendPoint[];
  interval: TrendInterval;
  /** `patients` or `doctors`: decides the series color and the tooltip noun. */
  series: 'patients' | 'doctors';
}

const tickLabel = (bucket: string, interval: TrendInterval): string =>
  interval === 'month' ? formatMonth(bucket) : formatShortDate(bucket);

const tooltipTitle = (bucket: string, interval: TrendInterval): string =>
  interval === 'week'
    ? `Week of ${formatDate(bucket)}`
    : interval === 'month'
      ? formatMonth(bucket)
      : formatDate(bucket);

function TrendTooltip({
  active,
  payload,
  interval,
  noun,
  average,
}: {
  active?: boolean;
  payload?: { payload: TrendPoint }[];
  interval: TrendInterval;
  noun: string;
  average: number;
}) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  const diff = point.count - average;
  return (
    <div className="min-w-40 rounded-[10px] border border-line bg-surface px-3 py-2.5 shadow-[var(--shadow-float)]">
      <p className="text-caption text-ink-muted">{tooltipTitle(point.bucket, interval)}</p>
      <p className="tnum mt-0.5 text-title-3">
        {formatNumber(point.count)} new {point.count === 1 ? noun.replace(/s$/, '') : noun}
      </p>
      {average > 0 && (
        <p className="tnum mt-0.5 text-caption text-ink-muted">
          {Math.abs(diff) < 0.05
            ? 'Same as the average'
            : `${formatDecimal(Math.abs(diff))} ${diff > 0 ? 'above' : 'below'} the average`}
        </p>
      )}
    </div>
  );
}

/**
 * New records per bucket as columns with 4px rounded tops, plus a dashed line at the average so
 * a busy or quiet day stands out at a glance. Columns read better than a smoothed area here:
 * each bucket is a separate count, not a continuous signal.
 */
export default function TrendChart({ points, interval, series }: TrendChartProps) {
  const theme = useChartTheme();
  const color = series === 'patients' ? theme.patients : theme.doctors;
  const total = points.reduce((n, p) => n + p.count, 0);
  const average = points.length ? total / points.length : 0;
  const dense = points.length > 20;

  return (
    <div className="h-full w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={points}
          margin={{ top: 12, right: 4, bottom: 0, left: -12 }}
          barCategoryGap={dense ? '22%' : '30%'}
          accessibilityLayer
        >
          <CartesianGrid vertical={false} stroke={theme.grid} />
          <XAxis
            dataKey="bucket"
            tickFormatter={(b: string) => tickLabel(b, interval)}
            tick={{ fill: theme.inkMuted, fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: theme.axis }}
            minTickGap={24}
            tickMargin={8}
          />
          <YAxis
            allowDecimals={false}
            width={44}
            tick={{ fill: theme.inkMuted, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ fill: theme.grid, radius: 6 }}
            content={<TrendTooltip interval={interval} noun={series} average={average} />}
          />
          {average > 0 && (
            <ReferenceLine
              y={average}
              stroke={theme.ink}
              strokeOpacity={0.45}
              strokeDasharray="4 4"
              ifOverflow="extendDomain"
            />
          )}
          <Bar dataKey="count" fill={color} radius={[4, 4, 0, 0]} maxBarSize={36} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
