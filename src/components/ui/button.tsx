import { cva, type VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';
import * as React from 'react';
import { cn } from '@/lib/cn';

export const buttonVariants = cva(
  [
    'relative inline-flex shrink-0 select-none items-center justify-center gap-2 whitespace-nowrap rounded-control',
    'font-semibold text-label transition-[background-color,color,box-shadow,transform] duration-[120ms]',
    'active:translate-y-px disabled:pointer-events-none disabled:opacity-45',
    '[&_svg]:size-4 [&_svg]:shrink-0',
  ],
  {
    variants: {
      variant: {
        primary:
          'bg-ink text-canvas shadow-[inset_0_1px_0_rgb(255_255_255/0.12),0_1px_2px_rgb(16_24_40/0.18)] hover:bg-ink/88',
        ceil: 'bg-ceil text-on-zone shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(16_24_40/0.16)] hover:bg-ceil/92',
        scrub:
          'bg-scrub text-on-zone shadow-[inset_0_1px_0_rgb(255_255_255/0.14),0_1px_2px_rgb(16_24_40/0.16)] hover:bg-scrub/92',
        secondary:
          'border border-line bg-surface text-ink shadow-card hover:border-line-strong/60 hover:bg-surface-2',
        ghost: 'text-ink-muted hover:bg-surface-2 hover:text-ink',
        danger: 'bg-danger text-on-zone shadow-[inset_0_1px_0_rgb(255_255_255/0.14)] hover:bg-danger/90',
        'danger-ghost': 'text-danger hover:bg-danger-tint',
      },
      size: {
        sm: 'h-8 px-2.5 text-caption [&_svg]:size-3.5',
        md: 'h-9 px-3.5',
        lg: 'h-11 px-5 text-body',
        icon: 'size-9',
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
