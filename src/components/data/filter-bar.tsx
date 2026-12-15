'use client';

import { ArrowDownUp, ChevronDown, Search, SlidersHorizontal, X } from 'lucide-react';
import * as React from 'react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { ResponsiveSheet } from '@/components/ui/sheet';
import { cn } from '@/lib/cn';
import type { FilterSpec } from './filters';

/* ---------------------------------------------------------------- search */

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  label: string;
  className?: string;
}

/**
 * Search box with a local value so typing never waits on the URL. The URL follows 300 ms after the
 * last keystroke, and external changes (Clear all, Back) flow back in.
 */
export function SearchInput({ value, onChange, placeholder, label, className }: SearchInputProps) {
  const [local, setLocal] = React.useState(value);
  const [seen, setSeen] = React.useState(value);
  if (value !== seen) {
    setSeen(value);
    setLocal(value);
  }

  React.useEffect(() => {
    if (local === value) return;
    const id = setTimeout(() => onChange(local), 300);
    return () => clearTimeout(id);
  }, [local, value, onChange]);

  return (
    <div className={cn('relative', className)}>
      <Search
        className="pointer-events-none absolute start-3.5 top-1/2 size-[18px] -translate-y-1/2 text-ink-muted"
        aria-hidden
      />
      <input
        data-search-input
        type="search"
        role="searchbox"
        aria-label={label}
        placeholder={placeholder}
        value={local}
        onChange={(e) => setLocal(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Escape' && local) {
            e.stopPropagation();
            setLocal('');
            onChange('');
          }
        }}
        className={cn(
          'h-11 w-full rounded-control border border-line-strong bg-surface ps-11 pe-10 text-input text-ink transition-colors duration-[120ms]',
          'placeholder:text-ink-muted/80 hover:border-ink-muted',
          'focus-visible:border-focus focus-visible:outline-2 focus-visible:outline-focus',
          '[&::-webkit-search-cancel-button]:hidden',
        )}
      />
      {local && (
        <button
          type="button"
          aria-label="Clear search"
          onClick={() => {
            setLocal('');
            onChange('');
          }}
          className="absolute end-2 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-control text-ink-muted hover:bg-surface-2 hover:text-ink"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- sort */

export interface SortOption {
  value: string;
  label: string;
}

function SortMenu({
  value,
  options,
  onChange,
}: {
  value: string;
  options: SortOption[];
  onChange: (value: string) => void;
}) {
  const current = options.find((o) => o.value === value);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" className="h-11 shrink-0">
          <ArrowDownUp />
          <span className="text-ink-muted">Sort:</span> {current?.label ?? 'Default'}
          <ChevronDown className="text-ink-muted" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent>
        <DropdownMenuRadioGroup value={value} onValueChange={onChange}>
          {options.map((o) => (
            <DropdownMenuRadioItem key={o.value} value={o.value}>
              {o.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/* ---------------------------------------------------------------- bar */

interface FilterBarProps {
  search: SearchInputProps;
  filters: FilterSpec[];
  sort?: { value: string; options: SortOption[]; onChange: (value: string) => void };
  onClearAll: () => void;
  /** Total matching results, for the mobile sheet button. */
  resultCount?: number | undefined;
  /** Include the search text when counting "active" so Clear all appears for it too. */
  className?: string;
}

function FilterTrigger({ spec }: { spec: FilterSpec }) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="secondary"
          className={cn('h-11 shrink-0', spec.activeCount > 0 && 'border-ink bg-surface-2')}
        >
          {spec.label}
          {spec.activeCount > 0 && (
            <span className="tnum grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1.5 text-caption font-bold text-canvas">
              {spec.activeCount}
            </span>
          )}
          <ChevronDown className="text-ink-muted" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="p-4" style={{ width: spec.width ?? 300 }}>
        <p className="mb-3 text-label text-ink-muted">{spec.label}</p>
        {spec.content}
      </PopoverContent>
    </Popover>
  );
}

export function FilterBar({ search, filters, sort, onClearAll, resultCount, className }: FilterBarProps) {
  const [sheetOpen, setSheetOpen] = React.useState(false);
  const chips = filters.flatMap((f) => f.chips);
  const activeCount = filters.reduce((n, f) => n + f.activeCount, 0);
  const hasAny = chips.length > 0 || search.value.length > 0;

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      <div className="flex flex-wrap items-center gap-2.5">
        <SearchInput {...search} className="min-w-0 flex-1 basis-full sm:basis-72 md:max-w-md" />

        {/* Mobile: one button, one sheet */}
        <Button variant="secondary" className="h-11 flex-1 md:hidden" onClick={() => setSheetOpen(true)}>
          <SlidersHorizontal />
          Filters
          {activeCount > 0 && (
            <span className="tnum grid h-5 min-w-5 place-items-center rounded-full bg-ink px-1.5 text-caption font-bold text-canvas">
              {activeCount}
            </span>
          )}
        </Button>

        {sort && (
          <div className="flex-1 md:ms-auto md:flex-none">
            <SortMenu {...sort} />
          </div>
        )}
      </div>

      {/* Desktop: one trigger per filter */}
      <div className="hidden flex-wrap items-center gap-2.5 md:flex">
        {filters.map((f) => (
          <FilterTrigger key={f.id} spec={f} />
        ))}
      </div>

      {hasAny && (
        <ul className="flex flex-wrap items-center gap-2" aria-label="Active filters">
          {chips.map((chip) => (
            <li key={chip.key}>
              <button
                type="button"
                onClick={chip.onRemove}
                aria-label={`Remove filter ${chip.label}`}
                className="inline-flex h-8 items-center gap-1.5 rounded-full bg-surface-2 ps-3 pe-2 text-label text-ink hover:bg-line"
              >
                {chip.label}
                <X className="size-3.5 text-ink-muted" aria-hidden />
              </button>
            </li>
          ))}
          <li>
            <button
              type="button"
              onClick={onClearAll}
              className="h-8 rounded-control px-2.5 text-label text-ink-muted underline-offset-4 hover:text-ink hover:underline"
            >
              Clear all
            </button>
          </li>
        </ul>
      )}

      <ResponsiveSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        title="Filters"
        footer={
          <div className="flex gap-2">
            <Button variant="secondary" className="flex-1" onClick={onClearAll} disabled={!hasAny}>
              Clear all
            </Button>
            <Button className="flex-[2]" onClick={() => setSheetOpen(false)}>
              {resultCount !== undefined ? `Show ${resultCount.toLocaleString('en-US')} results` : 'Done'}
            </Button>
          </div>
        }
      >
        <div className="flex flex-col gap-6">
          {filters.map((f) => (
            <section key={f.id} aria-labelledby={`sheet-${f.id}`}>
              <h3 id={`sheet-${f.id}`} className="mb-2 text-label text-ink">
                {f.label}
              </h3>
              {f.content}
            </section>
          ))}
        </div>
      </ResponsiveSheet>
    </div>
  );
}
