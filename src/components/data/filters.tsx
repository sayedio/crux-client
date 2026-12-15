'use client';

import { Search } from 'lucide-react';
import * as React from 'react';
import { Checkbox } from '@/components/ui/checkbox';
import { DatePicker } from '@/components/ui/date-picker';
import { Input } from '@/components/ui/field';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/cn';
import {
  DATE_PRESETS,
  describeRange,
  matchPreset,
  presetRange,
  type DateRangeValue,
} from '@/lib/dates/ranges';
import { formatNumber } from '@/lib/format/number';

export interface FilterChip {
  key: string;
  label: string;
  onRemove: () => void;
}

export interface FilterSpec {
  id: string;
  label: string;
  /** Count shown on the trigger; 0 means the filter is off. */
  activeCount: number;
  chips: FilterChip[];
  content: React.ReactNode;
  /** Popover width in px on desktop. */
  width?: number;
}

/* ---------------------------------------------------------------- multi select */

export interface MultiOption {
  value: string;
  label: string;
  count?: number | undefined;
  /** Replaces the label (e.g. a severity meter). */
  render?: React.ReactNode;
}

interface MultiSelectContentProps {
  label: string;
  options: MultiOption[];
  value: string[];
  onChange: (value: string[]) => void;
  searchable?: boolean;
}

function MultiSelectContent({ label, options, value, onChange, searchable }: MultiSelectContentProps) {
  const [query, setQuery] = React.useState('');
  const visible = query
    ? options.filter((o) => o.label.toLowerCase().includes(query.trim().toLowerCase()))
    : options;

  return (
    <div className="flex flex-col">
      {searchable && (
        <div className="relative mb-2">
          <Search
            className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-ink-muted"
            aria-hidden
          />
          <Input
            type="search"
            aria-label={`Search ${label.toLowerCase()}`}
            placeholder={`Search ${label.toLowerCase()}`}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-10 ps-9"
          />
        </div>
      )}
      <ul className="max-h-64 overflow-y-auto" aria-label={label}>
        {visible.map((o) => {
          const checked = value.includes(o.value);
          return (
            <li key={o.value}>
              <label className="flex min-h-10 cursor-pointer items-center gap-3 rounded-control px-2 py-1.5 hover:bg-surface-2">
                <Checkbox
                  checked={checked}
                  onCheckedChange={() =>
                    onChange(checked ? value.filter((v) => v !== o.value) : [...value, o.value])
                  }
                />
                <span className="min-w-0 flex-1 truncate text-body">{o.render ?? o.label}</span>
                {o.count !== undefined && (
                  <span className="tnum text-caption text-ink-muted">{formatNumber(o.count)}</span>
                )}
              </label>
            </li>
          );
        })}
        {visible.length === 0 && <li className="px-2 py-4 text-body text-ink-muted">No matches</li>}
      </ul>
      {value.length > 0 && (
        <button
          type="button"
          onClick={() => onChange([])}
          className="mt-2 self-start rounded-control px-2 py-1 text-label text-ink-muted hover:bg-surface-2 hover:text-ink"
        >
          Clear selection
        </button>
      )}
    </div>
  );
}

export function multiFilter(args: {
  id: string;
  label: string;
  options: MultiOption[];
  value: string[];
  onChange: (value: string[]) => void;
  searchable?: boolean;
  /** Label for a chip: defaults to the option label. */
  chipLabel?: (option: MultiOption) => string;
}): FilterSpec {
  const { id, label, options, value, onChange, searchable, chipLabel } = args;
  return {
    id,
    label,
    activeCount: value.length,
    chips: value.map((v) => {
      const option = options.find((o) => o.value === v);
      return {
        key: `${id}:${v}`,
        label: `${label}: ${option ? (chipLabel ? chipLabel(option) : option.label) : v}`,
        onRemove: () => onChange(value.filter((x) => x !== v)),
      };
    }),
    content: (
      <MultiSelectContent
        label={label}
        options={options}
        value={value}
        onChange={onChange}
        {...(searchable !== undefined ? { searchable } : {})}
      />
    ),
    width: 300,
  };
}

/* ---------------------------------------------------------------- date range */

function DateRangeContent({
  label,
  value,
  onChange,
}: {
  label: string;
  value: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
}) {
  const active = matchPreset(value);
  const id = React.useId();
  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-wrap gap-2" aria-label={`${label} presets`}>
        {DATE_PRESETS.map((p) => (
          <li key={p.id}>
            <button
              type="button"
              aria-pressed={active === p.id}
              onClick={() => onChange(presetRange(p.id))}
              className={cn(
                'h-9 rounded-full border px-3.5 text-label transition-colors',
                active === p.id
                  ? 'border-ink bg-ink text-canvas'
                  : 'border-line-strong bg-surface text-ink hover:bg-surface-2',
              )}
            >
              {p.label}
            </button>
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-from`} className="text-label">
            From
          </label>
          <DatePicker
            id={`${id}-from`}
            value={value.from}
            max={value.to}
            clearable
            placeholder="Start"
            yearsBack={20}
            onValueChange={(from) => onChange({ ...value, from })}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor={`${id}-to`} className="text-label">
            To
          </label>
          <DatePicker
            id={`${id}-to`}
            value={value.to}
            min={value.from}
            clearable
            placeholder="End"
            yearsBack={20}
            onValueChange={(to) => onChange({ ...value, to })}
          />
        </div>
      </div>
    </div>
  );
}

export function dateRangeFilter(args: {
  id: string;
  label: string;
  value: DateRangeValue;
  onChange: (value: DateRangeValue) => void;
}): FilterSpec {
  const { id, label, value, onChange } = args;
  const active = Boolean(value.from || value.to);
  return {
    id,
    label,
    activeCount: active ? 1 : 0,
    chips: active
      ? [
          {
            key: id,
            label: `${label}: ${describeRange(value)}`,
            onRemove: () => onChange({ from: undefined, to: undefined }),
          },
        ]
      : [],
    content: <DateRangeContent label={label} value={value} onChange={onChange} />,
    width: 340,
  };
}

/* ---------------------------------------------------------------- number range */

export interface NumberRangeValue {
  min: number | null;
  max: number | null;
}

function NumberRangeContent({
  label,
  value,
  onChange,
  max,
}: {
  label: string;
  value: NumberRangeValue;
  onChange: (value: NumberRangeValue) => void;
  max?: number;
}) {
  const id = React.useId();
  const parse = (raw: string): number | null => {
    if (raw.trim() === '') return null;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : null;
  };
  return (
    <div className="grid grid-cols-2 gap-3">
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-min`} className="text-label">
          Min {label.toLowerCase()}
        </label>
        <Input
          id={`${id}-min`}
          type="number"
          inputMode="numeric"
          min={0}
          {...(max !== undefined ? { max } : {})}
          placeholder="0"
          className="tnum"
          value={value.min ?? ''}
          onChange={(e) => onChange({ ...value, min: parse(e.target.value) })}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor={`${id}-max`} className="text-label">
          Max {label.toLowerCase()}
        </label>
        <Input
          id={`${id}-max`}
          type="number"
          inputMode="numeric"
          min={0}
          {...(max !== undefined ? { max } : {})}
          placeholder="Any"
          className="tnum"
          value={value.max ?? ''}
          onChange={(e) => onChange({ ...value, max: parse(e.target.value) })}
        />
      </div>
    </div>
  );
}

export function numberRangeFilter(args: {
  id: string;
  label: string;
  value: NumberRangeValue;
  onChange: (value: NumberRangeValue) => void;
  max?: number;
}): FilterSpec {
  const { id, label, value, onChange, max } = args;
  const active = value.min !== null || value.max !== null;
  const text =
    value.min !== null && value.max !== null
      ? `${value.min} to ${value.max}`
      : value.min !== null
        ? `${value.min} or more`
        : `${value.max} or fewer`;
  return {
    id,
    label,
    activeCount: active ? 1 : 0,
    chips: active
      ? [{ key: id, label: `${label}: ${text}`, onRemove: () => onChange({ min: null, max: null }) }]
      : [],
    content: (
      <NumberRangeContent
        label={label}
        value={value}
        onChange={onChange}
        {...(max !== undefined ? { max } : {})}
      />
    ),
    width: 300,
  };
}

/* ---------------------------------------------------------------- toggle */

export function toggleFilter(args: {
  id: string;
  label: string;
  description: string;
  value: boolean;
  onChange: (value: boolean) => void;
}): FilterSpec {
  const { id, label, description, value, onChange } = args;
  return {
    id,
    label,
    activeCount: value ? 1 : 0,
    chips: value ? [{ key: id, label, onRemove: () => onChange(false) }] : [],
    content: (
      <div className="flex items-start justify-between gap-4">
        <label htmlFor={`${id}-switch`} className="cursor-pointer text-body">
          {description}
        </label>
        <Switch id={`${id}-switch`} checked={value} onCheckedChange={onChange} />
      </div>
    ),
    width: 320,
  };
}

/** A fully custom filter (e.g. a doctor combobox). Supply the chips yourself. */
export function customFilter(spec: FilterSpec): FilterSpec {
  return spec;
}
