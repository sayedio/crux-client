import { cn } from '@/lib/cn';

export function Kbd({ className, children, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      className={cn(
        'inline-grid h-[18px] min-w-[18px] place-items-center rounded-[5px] border border-line bg-surface px-1 font-sans text-[11px] font-semibold leading-none text-ink-muted shadow-[0_1px_0_var(--line)]',
        className,
      )}
      {...props}
    >
      {children}
    </kbd>
  );
}
