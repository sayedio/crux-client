'use client';

import { Command } from 'cmdk';
import { Check, ChevronsUpDown, Loader2, Plus, Search, X } from 'lucide-react';
import * as React from 'react';
import { cn } from '@/lib/cn';
import { controlClass } from './field';
import { Popover, PopoverContent, PopoverTrigger } from './popover';

export interface ComboboxOption {
  value: string;
  label: string;
  /** Muted secondary text on the right (a code, a count). */
  hint?: React.ReactNode;
  /** Muted second line under the label. */
  description?: React.ReactNode;
  disabled?: boolean;
}

interface BaseProps {
  id?: string;
  options: ComboboxOption[];
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  /** Provide for server-side search: options are then shown as given and not filtered here. */
  onSearchChange?: (query: string) => void;
  loading?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  'aria-describedby'?: string;
  className?: string;
  /** Lets the user keep a typed value that is not in the list (e.g. a new hospital name). */
  allowCustom?: boolean;
  contentClassName?: string;
}

interface SingleProps extends BaseProps {
  multiple?: false;
  value: string | undefined;
  onValueChange: (value: string | undefined) => void;
  clearable?: boolean;
  /** Label to show when the selected value is not in the current options (async lists). */
  selectedLabel?: string;
}

interface MultiProps extends BaseProps {
  multiple: true;
  value: string[];
  onValueChange: (value: string[]) => void;
  max?: number;
  selectedLabel?: never;
  clearable?: never;
}

export type ComboboxProps = SingleProps | MultiProps;

const itemClass = cn(
  'flex min-h-11 cursor-pointer select-none items-center gap-3 rounded-control px-3 py-2 text-body outline-none',
  'data-[selected=true]:bg-surface-2 data-[disabled=true]:cursor-not-allowed data-[disabled=true]:opacity-45',
);

/**
 * Searchable select built on cmdk inside a popover. Single or multiple. Pass `onSearchChange` to
 * query the server as the user types, otherwise options are filtered locally.
 */
export function Combobox(props: ComboboxProps) {
  const {
    id,
    options,
    placeholder = 'Select',
    searchPlaceholder = 'Search',
    emptyText = 'No matches',
    onSearchChange,
    loading,
    disabled,
    invalid,
    className,
    allowCustom,
    contentClassName,
    ...rest
  } = props;
  const [open, setOpen] = React.useState(false);
  const [query, setQuery] = React.useState('');
  const listId = React.useId();

  const selected = props.multiple ? props.value : props.value ? [props.value] : [];
  const atMax = props.multiple && props.max !== undefined && props.value.length >= props.max;

  const pick = (value: string) => {
    if (props.multiple) {
      const has = props.value.includes(value);
      if (!has && atMax) return;
      props.onValueChange(has ? props.value.filter((v) => v !== value) : [...props.value, value]);
    } else {
      props.onValueChange(value === props.value && props.clearable ? undefined : value);
      setOpen(false);
    }
  };

  const labelFor = (value: string) =>
    options.find((o) => o.value === value)?.label ??
    (props.multiple ? undefined : props.selectedLabel) ??
    value;

  const triggerLabel = props.multiple
    ? props.value.length === 0
      ? undefined
      : `${props.value.length} selected`
    : props.value
      ? labelFor(props.value)
      : undefined;

  const trimmed = query.trim();
  const showCustom =
    allowCustom &&
    trimmed.length > 0 &&
    !options.some((o) => o.label.toLowerCase() === trimmed.toLowerCase());

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setQuery('');
          onSearchChange?.('');
        }
      }}
    >
      <div className="relative">
        <PopoverTrigger asChild>
          <button
            id={id}
            type="button"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-haspopup="listbox"
            data-invalid={invalid || undefined}
            disabled={disabled}
            className={cn(
              controlClass,
              'flex h-11 items-center justify-between gap-2 px-3 text-start',
              props.clearable && props.value && 'pe-16',
              className,
            )}
            {...(rest['aria-describedby'] ? { 'aria-describedby': rest['aria-describedby'] } : {})}
          >
            <span className={cn('truncate', !triggerLabel && 'text-ink-muted/80')}>
              {triggerLabel ?? placeholder}
            </span>
            <ChevronsUpDown className="size-4 shrink-0 text-ink-muted" aria-hidden />
          </button>
        </PopoverTrigger>
        {!props.multiple && props.clearable && props.value && !disabled && (
          <button
            type="button"
            aria-label="Clear selection"
            onClick={() => props.onValueChange(undefined)}
            className="absolute end-9 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-control text-ink-muted hover:bg-surface-2 hover:text-ink"
          >
            <X className="size-4" aria-hidden />
          </button>
        )}
      </div>

      <PopoverContent
        className={cn('w-[var(--radix-popover-trigger-width)] min-w-[280px] p-0', contentClassName)}
      >
        <Command shouldFilter={!onSearchChange} loop label={placeholder}>
          <div className="flex items-center gap-2.5 border-b border-line px-3">
            <Search className="size-4 shrink-0 text-ink-muted" aria-hidden />
            <Command.Input
              value={query}
              onValueChange={(v) => {
                setQuery(v);
                onSearchChange?.(v);
              }}
              placeholder={searchPlaceholder}
              className="h-12 flex-1 bg-transparent text-input text-ink outline-none placeholder:text-ink-muted/80"
            />
            {loading && <Loader2 className="size-4 animate-spin text-ink-muted" aria-label="Searching" />}
          </div>
          <Command.List id={listId} className="max-h-64 overflow-y-auto p-1.5">
            <Command.Empty className="px-3 py-6 text-center text-body text-ink-muted">
              {loading ? 'Searching' : emptyText}
            </Command.Empty>
            {showCustom && (
              <Command.Item
                value={`__custom__${trimmed}`}
                onSelect={() => {
                  if (!props.multiple) {
                    props.onValueChange(trimmed);
                    setOpen(false);
                  }
                }}
                className={itemClass}
              >
                <Plus className="size-4 text-ink-muted" aria-hidden />
                <span>
                  Use <strong className="font-semibold">&ldquo;{trimmed}&rdquo;</strong>
                </span>
              </Command.Item>
            )}
            {options.map((o) => {
              const isSelected = selected.includes(o.value);
              return (
                <Command.Item
                  key={o.value}
                  value={`${o.label} ${o.value}`}
                  disabled={o.disabled || (!isSelected && atMax)}
                  onSelect={() => pick(o.value)}
                  className={itemClass}
                >
                  <span className="grid size-4 shrink-0 place-items-center">
                    {isSelected && <Check className="size-4" aria-hidden />}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate">{o.label}</span>
                    {o.description && (
                      <span className="block truncate text-caption text-ink-muted">{o.description}</span>
                    )}
                  </span>
                  {o.hint && <span className="shrink-0 text-caption text-ink-muted">{o.hint}</span>}
                </Command.Item>
              );
            })}
          </Command.List>
          {props.multiple && props.max !== undefined && (
            <p className="border-t border-line px-3 py-2 text-caption text-ink-muted">
              {props.value.length} of {props.max} chosen
            </p>
          )}
        </Command>
      </PopoverContent>
    </Popover>
  );
}
