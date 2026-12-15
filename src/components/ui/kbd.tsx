import { cn } from '@/lib/cn';

export function Kbd({ className, children, ...props }: React.HTMLAttributes<HTMLElement>) {
  return (
    <kbd
      className={cn(
        'inline-grid h-5 min-w-5 place-items-center rounded-[5px] border border-line bg-surface-2 px-1 font-sans text-caption font-semibold text-ink-muted',
        className,
      )}
      {...props}
    >
      {children}
    </kbd>
  );
}
