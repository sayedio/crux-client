'use client';

import { ArrowDown, ArrowUp, ChevronsUpDown, MoreHorizontal } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import * as React from 'react';
import { IconButton } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { TableSkeleton } from '@/components/feedback/skeletons';
import { cn } from '@/lib/cn';

export interface RowAction {
  id: string;
  label: string;
  icon?: React.ReactNode;
  onSelect?: () => void;
  href?: Route;
  destructive?: boolean;
  /** Draws a divider above this action. */
  separated?: boolean;
  disabled?: boolean;
  /** Shown as a tooltip when the action is disabled. */
  disabledReason?: string;
}

export interface ColumnDef<T> {
  id: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  /** API sort values for ascending and descending. Makes the header a button. */
  sortKey?: { asc: string; desc: string };
  align?: 'start' | 'end';
  /** CSS width of the column, e.g. `'28%'` or `'96px'`. */
  width?: string;
  hideBelow?: 'md' | 'lg' | 'xl';
  /** How the cell renders in the stacked mobile row. */
  mobile?: 'title' | 'subtitle' | 'meta' | 'badge' | 'hidden';
  /** Extra classes for the cell (e.g. no wrap). */
  className?: string;
}

interface DataTableProps<T> {
  /** Visually hidden table caption for screen readers. */
  caption: string;
  columns: ColumnDef<T>[];
  rows: T[] | undefined;
  getRowId: (row: T) => string;
  getRowHref?: (row: T) => Route;
  isLoading: boolean;
  /** Rows stay on screen but dim while the next page loads. */
  isFetching?: boolean;
  sort?: { value: string; onChange: (value: string) => void };
  rowActions?: (row: T) => RowAction[];
  /** Names a row for its actions menu, so assistive tech hears "Actions for Dr. Rahman". */
  rowLabel?: (row: T) => string;
  /** Called after the pointer rests on a row, to warm the detail query. */
  onRowIntent?: (row: T) => void;
  empty: React.ReactNode;
  /** Zone color of the row hover stripe. */
  zone?: 'ceil' | 'scrub';
  /** Highlights and fades a row that is being removed. */
  removingId?: string | null;
  className?: string;
}

const hide = {
  md: 'hidden md:table-cell',
  lg: 'hidden lg:table-cell',
  xl: 'hidden xl:table-cell',
} as const;

function Actions({ actions, label }: { actions: RowAction[]; label: string }) {
  const router = useRouter();
  if (actions.length === 0) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <IconButton label={label} size="icon-sm" onClick={(e) => e.stopPropagation()}>
          <MoreHorizontal />
        </IconButton>
      </DropdownMenuTrigger>
      <DropdownMenuContent onClick={(e) => e.stopPropagation()}>
        {actions.map((a) => (
          <React.Fragment key={a.id}>
            {a.separated && <DropdownMenuSeparator />}
            <div title={a.disabled ? a.disabledReason : undefined}>
              <DropdownMenuItem
                destructive={a.destructive}
                disabled={a.disabled}
                onSelect={() => {
                  if (a.href) router.push(a.href);
                  a.onSelect?.();
                }}
              >
                {a.icon}
                {a.label}
              </DropdownMenuItem>
            </div>
          </React.Fragment>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function SortHeader<T>({
  column,
  sort,
}: {
  column: ColumnDef<T>;
  sort: NonNullable<DataTableProps<T>['sort']>;
}) {
  const key = column.sortKey!;
  const state = sort.value === key.asc ? 'asc' : sort.value === key.desc ? 'desc' : 'none';
  const Icon = state === 'asc' ? ArrowUp : state === 'desc' ? ArrowDown : ChevronsUpDown;
  return (
    <button
      type="button"
      onClick={() => sort.onChange(state === 'asc' ? key.desc : key.asc)}
      className={cn(
        '-mx-2 inline-flex h-7 items-center gap-1 rounded-[6px] px-2 hover:bg-surface-3/70 hover:text-ink',
        state !== 'none' && 'text-ink',
        column.align === 'end' && 'flex-row-reverse',
      )}
    >
      {column.header}
      <Icon className={cn('size-3.5', state === 'none' && 'opacity-50')} aria-hidden />
    </button>
  );
}

/**
 * The backbone of every list. A real table from the md breakpoint up, a stacked list below it.
 * Whole rows are clickable, but the title cell keeps a real link so keyboard and screen reader
 * users get a proper target.
 */
export function DataTable<T>({
  caption,
  columns,
  rows,
  getRowId,
  getRowHref,
  isLoading,
  isFetching,
  sort,
  rowActions,
  rowLabel,
  onRowIntent,
  empty,
  zone = 'ceil',
  removingId,
  className,
}: DataTableProps<T>) {
  const router = useRouter();
  const intentTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const stripe = zone === 'ceil' ? 'bg-ceil' : 'bg-scrub';

  const onRowClick = (event: React.MouseEvent, row: T) => {
    const href = getRowHref?.(row);
    if (!href) return;
    const target = event.target as HTMLElement;
    if (target.closest('a, button, [role="menuitem"], [role="combobox"], input')) return;
    if (event.metaKey || event.ctrlKey) window.open(href, '_blank');
    else router.push(href);
  };

  const intent = (row: T) => {
    if (!onRowIntent) return;
    clearTimeout(intentTimer.current);
    intentTimer.current = setTimeout(() => onRowIntent(row), 150);
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLElement>) => {
    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
    const links = Array.from(event.currentTarget.querySelectorAll<HTMLElement>('[data-row-link]')).filter(
      (el) => el.offsetParent !== null,
    );
    const index = links.indexOf(document.activeElement as HTMLElement);
    if (index === -1) return;
    event.preventDefault();
    links[Math.max(0, Math.min(links.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)))]?.focus();
  };

  if (isLoading) return <TableSkeleton className={className} />;
  if (rows && rows.length === 0) return <div className={className}>{empty}</div>;

  const list = rows ?? [];
  const byMobile = (kind: NonNullable<ColumnDef<T>['mobile']>) => columns.filter((c) => c.mobile === kind);
  const actionsHeader = rowActions ? 'Actions' : undefined;

  return (
    <div
      className={cn('transition-opacity duration-150', isFetching && 'opacity-60', className)}
      aria-busy={isFetching || undefined}
    >
      {/* lg and up: a real table, scrolling sideways rather than overflowing the page */}
      <div className="relative hidden overflow-x-auto lg:block">
        <table className="w-full min-w-[600px] border-collapse text-start" onKeyDown={onKeyDown}>
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr className="border-b border-line">
              {columns.map((c) => (
                <th
                  key={c.id}
                  scope="col"
                  style={c.width ? { width: c.width } : undefined}
                  aria-sort={
                    c.sortKey && sort
                      ? sort.value === c.sortKey.asc
                        ? 'ascending'
                        : sort.value === c.sortKey.desc
                          ? 'descending'
                          : 'none'
                      : undefined
                  }
                  className={cn(
                    'h-10 whitespace-nowrap bg-surface-2/60 px-3 text-caption font-semibold text-ink-muted first:ps-5 min-[1440px]:px-4',
                    c.align === 'end' ? 'text-end' : 'text-start',
                    c.hideBelow && hide[c.hideBelow],
                  )}
                >
                  {c.sortKey && sort ? <SortHeader column={c} sort={sort} /> : c.header}
                </th>
              ))}
              {rowActions && (
                <th scope="col" className="w-14 bg-surface-2/60 pe-4">
                  <span className="sr-only">{actionsHeader}</span>
                </th>
              )}
            </tr>
          </thead>
          <tbody>
            {list.map((row) => {
              const id = getRowId(row);
              const href = getRowHref?.(row);
              return (
                <tr
                  key={id}
                  onClick={(e) => onRowClick(e, row)}
                  onMouseEnter={() => intent(row)}
                  onMouseLeave={() => clearTimeout(intentTimer.current)}
                  onFocus={() => intent(row)}
                  className={cn(
                    'group relative border-b border-line last:border-b-0 transition-colors duration-100 hover:bg-surface-2/60 focus-within:bg-surface-2/60',
                    href && 'cursor-pointer',
                    removingId === id && 'opacity-40',
                  )}
                >
                  {columns.map((c, i) => (
                    <td
                      key={c.id}
                      className={cn(
                        'h-[var(--row-h)] px-3 align-middle text-body min-[1440px]:px-4',
                        i === 0 && 'relative ps-5',
                        c.align === 'end' && 'text-end',
                        c.hideBelow && hide[c.hideBelow],
                        c.className,
                      )}
                    >
                      {i === 0 && (
                        <span
                          aria-hidden
                          className={cn(
                            'absolute inset-y-0 start-0 w-0.5 scale-y-0 transition-transform duration-100 group-hover:scale-y-100 group-focus-within:scale-y-100',
                            stripe,
                          )}
                        />
                      )}
                      {c.cell(row)}
                    </td>
                  ))}
                  {rowActions && (
                    <td className="w-14 pe-4 text-end">
                      <Actions
                        actions={rowActions(row)}
                        label={rowLabel ? `Actions for ${rowLabel(row)}` : 'Row actions'}
                      />
                    </td>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* below lg: stacked rows, not cards */}
      <ul className="divide-y divide-line lg:hidden" aria-label={caption} onKeyDown={onKeyDown}>
        {list.map((row) => {
          const id = getRowId(row);
          const title = byMobile('title')[0];
          return (
            <li
              key={id}
              onClick={(e) => onRowClick(e, row)}
              className={cn(
                'relative flex min-h-[64px] items-center gap-3 px-4 py-3 active:bg-surface-2',
                removingId === id && 'opacity-40',
              )}
            >
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 text-body font-semibold">{title?.cell(row)}</div>
                  <div className="flex shrink-0 items-center gap-2">
                    {byMobile('badge').map((c) => (
                      <span key={c.id}>{c.cell(row)}</span>
                    ))}
                  </div>
                </div>
                {byMobile('subtitle').length > 0 && (
                  <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-caption text-ink-muted">
                    {byMobile('subtitle').map((c) => (
                      <span key={c.id}>{c.cell(row)}</span>
                    ))}
                  </div>
                )}
                {byMobile('meta').length > 0 && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-caption text-ink-muted">
                    {byMobile('meta').map((c) => (
                      <span key={c.id}>{c.cell(row)}</span>
                    ))}
                  </div>
                )}
              </div>
              {rowActions && (
                <Actions
                  actions={rowActions(row)}
                  label={rowLabel ? `Actions for ${rowLabel(row)}` : 'Row actions'}
                />
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Title cell: a real link, so the row works with keyboard, middle click and screen readers. */
export function RowLink({
  href,
  children,
  prefetch,
  className,
}: {
  href: Route;
  children: React.ReactNode;
  prefetch?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={href}
      data-row-link
      prefetch={prefetch ?? false}
      className={cn(
        'rounded-sm font-semibold text-ink decoration-line-strong underline-offset-4 hover:underline',
        className,
      )}
    >
      {children}
    </Link>
  );
}
