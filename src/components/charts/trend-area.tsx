'use client';

import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useChartTheme } from '@/hooks/use-chart-theme';
import { formatDate, formatMonth, formatShortDate } from '@/lib/format/date';
import { formatNumber } from '@/lib/format/number';
import type { TrendInterval } from '@/shared';

export interface TrendPoint {
  bucket: string;
  count: number;
}

interface TrendAreaProps {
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
}: {
  active?: boolean;
  payload?: { payload: TrendPoint }[];
  interval: TrendInterval;
  noun: string;
}) {
  const point = payload?.[0]?.payload;
  if (!active || !point) return null;
  return (
    <div className="rounded-control border border-line bg-surface px-3 py-2 shadow-float">
      <p className="text-caption text-ink-muted">{tooltipTitle(point.bucket, interval)}</p>
      <p className="tnum text-label">
        {formatNumber(point.count)} new {point.count === 1 ? noun.replace(/s$/, '') : noun}
      </p>
    </div>
  );
}

/** One series as an area at 12% opacity under a 2px line, with a crosshair and a tooltip. */
export default function TrendArea({ points, interval, series }: TrendAreaProps) {
  const theme = useChartTheme();
  const color = series === 'patients' ? theme.patients : theme.doctors;

  return (
    <div className="h-full w-full" aria-hidden={false}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={points} margin={{ top: 8, right: 8, bottom: 0, left: 0 }} accessibilityLayer>
          <CartesianGrid vertical={false} stroke={theme.grid} />
          <XAxis
            dataKey="bucket"
            tickFormatter={(b: string) => tickLabel(b, interval)}
            tick={{ fill: theme.inkMuted, fontSize: 12 }}
            tickLine={false}
            axisLine={{ stroke: theme.axis }}
            minTickGap={28}
            tickMargin={8}
          />
          <YAxis
            allowDecimals={false}
            width={36}
            tick={{ fill: theme.inkMuted, fontSize: 12 }}
            tickLine={false}
            axisLine={false}
          />
          <Tooltip
            cursor={{ stroke: theme.line, strokeWidth: 1 }}
            content={<TrendTooltip interval={interval} noun={series} />}
          />
          <Area
            type="monotone"
            dataKey="count"
            stroke={color}
            strokeWidth={2}
            fill={color}
            fillOpacity={0.12}
            dot={false}
            activeDot={{ r: 5, fill: color, stroke: theme.surface, strokeWidth: 2 }}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
