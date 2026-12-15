import * as React from 'react';
import { AlertCircle } from 'lucide-react';
import { cn } from '@/lib/cn';

const controlBase = [
  'w-full rounded-control border bg-surface text-input text-ink transition-colors duration-[120ms]',
  'placeholder:text-ink-muted/80',
  'border-line-strong hover:border-ink-muted',
  'focus-visible:border-focus focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-focus',
  'disabled:cursor-not-allowed disabled:bg-surface-2 disabled:opacity-70',
  'aria-[invalid=true]:border-danger aria-[invalid=true]:focus-visible:outline-danger',
  'data-[invalid=true]:border-danger data-[invalid=true]:focus-visible:outline-danger',
];

export const controlClass = cn(controlBase);

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, type = 'text', ...props }, ref) {
    return <input ref={ref} type={type} className={cn(controlClass, 'h-11 px-3', className)} {...props} />;
  },
);

export const Textarea = React.forwardRef<
  HTMLTextAreaElement,
  React.TextareaHTMLAttributes<HTMLTextAreaElement>
>(function Textarea({ className, ...props }, ref) {
  return (
    <textarea ref={ref} className={cn(controlClass, 'min-h-24 resize-y px-3 py-2.5', className)} {...props} />
  );
});

interface FieldProps {
  label: string;
  htmlFor: string;
  hint?: React.ReactNode;
  error?: string | undefined;
  required?: boolean;
  /** Extra content on the label row, right aligned (e.g. a character counter). */
  aside?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}

/** Label + control + hint + error, wired together with ids. Pass `htmlFor` as the control's id. */
export function Field({ label, htmlFor, hint, error, required, aside, className, children }: FieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={htmlFor} className="text-label text-ink">
          {label}
          {required && (
            <span aria-hidden className="ms-0.5 text-ink-muted">
              *
            </span>
          )}
        </label>
        {aside && <span className="text-caption text-ink-muted">{aside}</span>}
      </div>
      {children}
      {hint && !error && (
        <p id={`${htmlFor}-hint`} className="text-caption text-ink-muted">
          {hint}
        </p>
      )}
      {error && (
        <p
          id={`${htmlFor}-error`}
          role="alert"
          className="flex items-start gap-1.5 text-caption font-semibold text-danger"
        >
          <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}

/** aria props to spread onto the control so it points at its hint/error. */
export function describedBy(id: string, opts: { hint?: boolean; error?: boolean }): React.AriaAttributes {
  const ids = [opts.error ? `${id}-error` : opts.hint ? `${id}-hint` : undefined].filter(Boolean).join(' ');
  return {
    'aria-invalid': opts.error ? true : undefined,
    'aria-describedby': ids || undefined,
  };
}
