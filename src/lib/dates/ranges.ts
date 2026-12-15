import { formatDate, parseLocalDate, toLocalDateString } from '@/lib/format/date';

export interface DateRangeValue {
  /** `yyyy-MM-dd` */
  from: string | undefined;
  to: string | undefined;
}

export const DATE_PRESETS = [
  { id: '7d', label: 'Last 7 days' },
  { id: '30d', label: 'Last 30 days' },
  { id: '90d', label: 'Last 90 days' },
  { id: 'year', label: 'This year' },
] as const;
export type DatePresetId = (typeof DATE_PRESETS)[number]['id'];

export function presetRange(id: DatePresetId, now: Date = new Date()): Required<DateRangeValue> {
  const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const start = new Date(end);
  if (id === 'year') start.setMonth(0, 1);
  else start.setDate(start.getDate() - (Number.parseInt(id, 10) - 1));
  return { from: toLocalDateString(start), to: toLocalDateString(end) };
}

/** Which preset (if any) the current range equals, so the UI can mark it selected. */
export function matchPreset(range: DateRangeValue, now: Date = new Date()): DatePresetId | undefined {
  return DATE_PRESETS.find((p) => {
    const r = presetRange(p.id, now);
    return r.from === range.from && r.to === range.to;
  })?.id;
}

/** "1 Nov 2026 to 30 Nov 2026", "From 1 Nov 2026" or "Until 30 Nov 2026". */
export function describeRange(range: DateRangeValue): string {
  const from = range.from ? parseLocalDate(range.from) : undefined;
  const to = range.to ? parseLocalDate(range.to) : undefined;
  if (from && to) return `${formatDate(from)} to ${formatDate(to)}`;
  if (from) return `From ${formatDate(from)}`;
  if (to) return `Until ${formatDate(to)}`;
  return '';
}
