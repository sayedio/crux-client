'use client';

import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/select';
import { cn } from '@/lib/cn';
import { formatNumber } from '@/lib/format/number';
import type { PaginationMeta } from '@/shared';

const PAGE_SIZES = ['10', '20', '50', '100'] as const;

interface PaginationProps {
  pagination: PaginationMeta | undefined;
  noun: { singular: string; plural: string };
  onPageChange: (page: number) => void;
  onPerPageChange: (perPage: number) => void;
  className?: string;
}

/** `[1, 'gap', 4, 5, 6, 'gap', 12]` for the page-number strip. */
export function pageWindow(page: number, total: number): (number | 'gap')[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = new Set([1, total, page - 1, page, page + 1]);
  if (page <= 3) [2, 3, 4].forEach((n) => pages.add(n));
  if (page >= total - 2) [total - 1, total - 2, total - 3].forEach((n) => pages.add(n));
  const sorted = [...pages].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b);
  const out: (number | 'gap')[] = [];
  sorted.forEach((n, i) => {
    const prev = sorted[i - 1];
    if (prev !== undefined && n - prev > 1) out.push('gap');
    out.push(n);
  });
  return out;
}

export function Pagination({ pagination, noun, onPageChange, onPerPageChange, className }: PaginationProps) {
  if (!pagination || pagination.total === 0) return null;
  const { page, perPage, total, totalPages } = pagination;
  const first = (page - 1) * perPage + 1;
  const last = Math.min(page * perPage, total);

  return (
    <div
      className={cn(
        'flex flex-col items-center gap-3 border-t border-line px-4 py-2.5 sm:flex-row sm:justify-between sm:px-5',
        className,
      )}
    >
      <p aria-live="polite" className="tnum text-label font-normal text-ink-muted">
        Showing {formatNumber(first)} to {formatNumber(last)} of {formatNumber(total)}{' '}
        {total === 1 ? noun.singular : noun.plural}
      </p>

      <div className="flex items-center gap-4">
        <nav aria-label="Pagination" className="flex items-center gap-1">
          {/* Mobile: previous, position, next */}
          <div className="flex items-center gap-2 sm:hidden">
            <Button variant="secondary" size="sm" disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
              <ChevronLeft /> Prev
            </Button>
            <span className="tnum px-1 text-body text-ink-muted">
              Page {page} of {totalPages}
            </span>
            <Button
              variant="secondary"
              size="sm"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              Next <ChevronRight />
            </Button>
          </div>

          <div className="hidden items-center gap-1 sm:flex">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="First page"
              disabled={page <= 1}
              onClick={() => onPageChange(1)}
            >
              <ChevronsLeft />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Previous page"
              disabled={page <= 1}
              onClick={() => onPageChange(page - 1)}
            >
              <ChevronLeft />
            </Button>
            {pageWindow(page, totalPages).map((n, i) =>
              n === 'gap' ? (
                <span key={`gap-${i}`} aria-hidden className="grid size-8 place-items-center text-ink-muted">
                  ...
                </span>
              ) : (
                <Button
                  key={n}
                  variant={n === page ? 'secondary' : 'ghost'}
                  size="icon-sm"
                  aria-label={`Page ${n}`}
                  aria-current={n === page ? 'page' : undefined}
                  onClick={() => onPageChange(n)}
                  className={cn('tnum text-label', n === page && 'text-ink')}
                >
                  {n}
                </Button>
              ),
            )}
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Next page"
              disabled={page >= totalPages}
              onClick={() => onPageChange(page + 1)}
            >
              <ChevronRight />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Last page"
              disabled={page >= totalPages}
              onClick={() => onPageChange(totalPages)}
            >
              <ChevronsRight />
            </Button>
          </div>
        </nav>

        <div className="hidden items-center gap-2 sm:flex">
          <label htmlFor="per-page" className="text-label font-normal text-ink-muted">
            Per page
          </label>
          <Select
            id="per-page"
            value={String(perPage)}
            onValueChange={(v) => onPerPageChange(Number(v))}
            options={PAGE_SIZES.map((s) => ({ value: s, label: s }))}
            className="h-8 w-[76px]"
          />
        </div>
      </div>
    </div>
  );
}
