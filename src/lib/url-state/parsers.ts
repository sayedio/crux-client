import { createParser } from 'nuqs/server';

/** A plain local date (`2026-11-30`) in the URL, so links stay readable and never shift by time zone. */
export const parseAsLocalDate = createParser({
  parse: (value) => (/^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null),
  serialize: (value: string) => value,
});

/** Largest page number the API accepts; a hand-edited URL above it is clamped, not sent as a 422. */
const MAX_PAGE = 10_000;

/** Positive integer with a floor, e.g. page numbers. */
export const parseAsPositiveInt = createParser({
  parse: (value) => {
    const n = Number.parseInt(value, 10);
    return Number.isFinite(n) && n >= 1 ? Math.min(n, MAX_PAGE) : null;
  },
  serialize: (value: number) => String(value),
});

/** Non-negative integer, e.g. min/max filters. */
export const parseAsCount = createParser({
  parse: (value) => {
    const n = Number.parseInt(value, 10);
    return Number.isFinite(n) && n >= 0 ? n : null;
  },
  serialize: (value: number) => String(value),
});

export const PAGE_SIZES = [10, 20, 50, 100] as const;

/** A page size is one of the allowed values, otherwise it falls back to the default. */
export const parseAsPageSize = createParser({
  parse: (value) => {
    const n = Number.parseInt(value, 10);
    return (PAGE_SIZES as readonly number[]).includes(n) ? n : null;
  },
  serialize: (value: number) => String(value),
});
