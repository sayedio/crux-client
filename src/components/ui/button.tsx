import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import * as React from 'react';
import { cn } from '@/lib/cn';

export const buttonVariants = cva(
  [
    'relative inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-control',
    'font-semibold text-label transition-colors duration-[120ms]',
    'disabled:pointer-events-none disabled:opacity-45',
    '[&_svg]:size-4 [&_svg]:shrink-0',
  ],
  {
    variants: {
      variant: {
        primary: 'bg-ink text-canvas hover:bg-ink/85 active:bg-ink/75',
        ceil: 'bg-ceil text-on-zone hover:bg-ceil/90 active:bg-ceil/80',
        scrub: 'bg-scrub text-on-zone hover:bg-scrub/90 active:bg-scrub/80',
        secondary: 'border border-line-strong bg-surface text-ink hover:bg-surface-2 active:bg-surface-2/70',
        ghost: 'text-ink hover:bg-surface-2 active:bg-surface-2/70',
        danger: 'bg-danger text-on-zone hover:bg-danger/90 active:bg-danger/80',
        'danger-ghost': 'text-danger hover:bg-danger-tint',
      },
      size: {
        sm: 'h-8 px-3',
        md: 'h-10 px-4',
        lg: 'h-12 px-6 text-input',
        icon: 'size-10',
        'icon-sm': 'size-8',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** Keeps the button's width and swaps the label for a 3-dot pulse. */
  loading?: boolean;
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  disabled,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const Comp = asChild ? Slot.Root : 'button';
  return (
    <Comp
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...(asChild ? {} : { type })}
      {...props}
    >
      {asChild ? (
        children
      ) : (
        <>
          <span className={cn('inline-flex items-center gap-2', loading && 'invisible')}>{children}</span>
          {loading && (
            <span className="absolute inset-0 inline-flex items-center justify-center gap-1" aria-hidden>
              {[0, 1, 2].map((i) => (
                <span
                  key={i}
                  className="size-1.5 rounded-full bg-current"
                  style={{ animation: 'dot-pulse 1s infinite', animationDelay: `${i * 160}ms` }}
                />
              ))}
            </span>
          )}
        </>
      )}
    </Comp>
  );
}

export interface IconButtonProps extends Omit<ButtonProps, 'size'> {
  /** Required: icon-only buttons need an accessible name. */
  label: string;
  size?: 'icon' | 'icon-sm';
}

export function IconButton({ label, size = 'icon', variant = 'ghost', ...props }: IconButtonProps) {
  return <Button aria-label={label} title={label} variant={variant} size={size} {...props} />;
}
