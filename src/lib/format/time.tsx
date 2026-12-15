import { formatDate, formatDateTime, formatRelative } from './date';

interface DateTextProps {
  value: string | Date;
  variant?: 'date' | 'datetime' | 'relative';
  className?: string;
}

/**
 * A `<time>` element. The server renders in its own time zone and the browser in the viewer's, so
 * the text may differ on first paint. That difference is expected and suppressed on purpose.
 */
export function DateText({ value, variant = 'date', className }: DateTextProps) {
  const date = value instanceof Date ? value : new Date(value);
  const iso = Number.isNaN(date.getTime()) ? undefined : date.toISOString();
  const text =
    variant === 'relative'
      ? formatRelative(date)
      : variant === 'datetime'
        ? formatDateTime(date)
        : formatDate(date);
  return (
    <time
      dateTime={iso}
      className={`whitespace-nowrap ${className ?? ''}`}
      suppressHydrationWarning
      title={formatDateTime(date)}
    >
      {text}
    </time>
  );
}
