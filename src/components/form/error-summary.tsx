'use client';

import { AlertCircle } from 'lucide-react';
import * as React from 'react';
import type { FieldErrors, FieldValues } from 'react-hook-form';

export interface SummaryItem {
  field: string;
  message: string;
}

/** Flattens react-hook-form errors into `{ field, message }` pairs (nested paths are dotted). */
export function flattenErrors<T extends FieldValues>(errors: FieldErrors<T>, prefix = ''): SummaryItem[] {
  const out: SummaryItem[] = [];
  for (const [key, value] of Object.entries(errors)) {
    if (!value) continue;
    const path = prefix ? `${prefix}.${key}` : key;
    const entry = value as { message?: unknown; type?: unknown };
    if (typeof entry.message === 'string' && entry.type) out.push({ field: path, message: entry.message });
    else out.push(...flattenErrors(value as FieldErrors, path));
  }
  return out;
}

interface ErrorSummaryProps {
  items: SummaryItem[];
  /** Maps a field path to the DOM id of its control. */
  idFor: (field: string) => string;
  /** Extra message that is not tied to a field (e.g. a network error). */
  message?: string | null;
  labels?: Record<string, string>;
}

/** Announced to screen readers on submit failure; each line links to the field with the problem. */
export const ErrorSummary = React.forwardRef<HTMLDivElement, ErrorSummaryProps>(function ErrorSummary(
  { items, idFor, message, labels },
  ref,
) {
  if (items.length === 0 && !message) return null;
  return (
    <div
      ref={ref}
      tabIndex={-1}
      role="alert"
      className="mb-5 rounded-control border border-danger/40 bg-danger-tint p-4 text-body text-ink outline-none"
    >
      <p className="flex items-center gap-2 text-label text-danger">
        <AlertCircle className="size-4" aria-hidden />
        {message ?? `Fix ${items.length} ${items.length === 1 ? 'thing' : 'things'} to continue`}
      </p>
      {items.length > 0 && (
        <ul className="mt-2 flex flex-col gap-1">
          {items.map((i) => (
            <li key={i.field}>
              <a
                href={`#${idFor(i.field)}`}
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById(idFor(i.field))?.focus();
                }}
                className="underline underline-offset-4 hover:text-danger"
              >
                {labels?.[i.field] ?? i.field}: {i.message}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
});
