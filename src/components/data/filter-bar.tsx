'use client';

import { ArrowDownUp, ChevronDown, Plus, Search, SlidersHorizontal, X } from 'lucide-react';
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
        className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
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
          'h-9 w-full rounded-control border border-line-strong/80 bg-surface ps-9 pe-9 text-input text-ink shadow-card transition-[border-color,box-shadow] duration-[120ms]',
          'placeholder:text-ink-muted/75 hover:border-line-strong',
          'focus-visible:border-focus focus-visible:shadow-[0_0_0_3px_color-mix(in_srgb,var(--focus)_22%,transparent)] focus-visible:outline-none',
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
          className="absolute end-1.5 top-1/2 grid size-6 -translate-y-1/2 place-items-center rounded-[6px] text-ink-muted hover:bg-surface-2 hover:text-ink"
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
        <Button variant="ghost" size="sm" className="h-8 shrink-0 text-label">
          <ArrowDownUp />
          <span className="font-normal">Sort</span>
          <span className="text-ink">{current?.label ?? 'Default'}</span>
          <ChevronDown />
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
        <button
          type="button"
          className={cn(
            'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-label transition-colors duration-[120ms]',
            spec.activeCount > 0
              ? 'border-ink/20 bg-surface-3/70 text-ink hover:bg-surface-3'
              : 'border-dashed border-line-strong/70 text-ink-muted hover:border-line-strong hover:text-ink',
          )}
        >
          {spec.activeCount > 0 ? null : <Plus className="size-3.5" aria-hidden />}
          {spec.label}
          {spec.activeCount > 0 && (
            <span className="tnum grid h-[18px] min-w-[18px] place-items-center rounded-full bg-ink px-1 text-[11px] font-bold text-canvas">
              {spec.activeCount}
            </span>
          )}
          <ChevronDown className="size-3.5 opacity-60" aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="p-3" style={{ width: spec.width ?? 300 }}>
        <p className="mb-2.5 px-1 text-label text-ink">{spec.label}</p>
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
      <div className="flex flex-wrap items-center gap-2">
        <SearchInput {...search} className="min-w-0 flex-1 basis-full sm:basis-64 md:max-w-[300px]" />

        {/* Desktop: one trigger per filter, on the same row as search */}
        <div className="hidden flex-wrap items-center gap-1.5 md:flex">
          {filters.map((f) => (
            <FilterTrigger key={f.id} spec={f} />
          ))}
        </div>

        {/* Mobile: one button, one sheet */}
        <Button variant="secondary" className="flex-1 md:hidden" onClick={() => setSheetOpen(true)}>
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

      {hasAny && (
        <ul className="flex flex-wrap items-center gap-2" aria-label="Active filters">
          {chips.map((chip) => (
            <li key={chip.key}>
              <button
                type="button"
                onClick={chip.onRemove}
                aria-label={`Remove filter ${chip.label}`}
                className="inline-flex h-7 items-center gap-1.5 rounded-full bg-ceil-tint/70 ps-2.5 pe-1.5 text-caption font-semibold text-ink hover:bg-surface-3"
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
              className="h-7 rounded-control px-2 text-caption font-semibold text-ink-muted underline-offset-4 hover:text-ink hover:underline"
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
