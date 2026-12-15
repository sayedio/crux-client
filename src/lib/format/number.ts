const numberFmt = new Intl.NumberFormat('en-US');

/** `5,012` */
export const formatNumber = (value: number): string => numberFmt.format(value);

/** `1 doctor`, `2 doctors`. Pass a plural for irregular nouns. */
export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return `${formatNumber(count)} ${count === 1 ? singular : plural}`;
}

/** `+8%`-style percent change without decimals unless under 1%. Returns undefined when there is no base. */
export function percentChange(current: number, previous: number): number | undefined {
  if (previous === 0) return current === 0 ? 0 : undefined;
  return ((current - previous) / previous) * 100;
}

/** "up 8%", "down 3%" or "the same as", for sentences. */
export function describeChange(current: number, previous: number): string {
  const change = percentChange(current, previous);
  if (change === undefined) return 'up from none';
  const rounded =
    Math.abs(change) < 1 && change !== 0 ? Math.abs(change).toFixed(1) : String(Math.round(Math.abs(change)));
  if (Number(rounded) === 0) return 'the same as';
  return change > 0 ? `up ${rounded}%` : `down ${rounded}%`;
}

const decimalFmt = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

/** `7.2`, `191.3`, `12`: one decimal at most, for averages and ratios. */
export const formatDecimal = (value: number): string => decimalFmt.format(value);
