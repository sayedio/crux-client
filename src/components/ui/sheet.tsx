'use client';

import { X } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import * as React from 'react';
import { Drawer } from 'vaul';
import { useIsDesktop } from '@/hooks/use-media-query';
import { cn } from '@/lib/cn';
import { IconButton } from './button';

interface ResponsiveSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  /** Sticky footer (action buttons). */
  footer?: React.ReactNode;
  /** Colors the header stripe: the zone the content belongs to. */
  zone?: 'ceil' | 'scrub' | 'ink';
  /** Called before the sheet closes from outside clicks / Esc. Return false to keep it open. */
  onInteractOutside?: (event: Event) => void;
  children: React.ReactNode;
  className?: string;
}

const stripe = { ceil: 'bg-ceil', scrub: 'bg-scrub', ink: 'bg-ink' } as const;

/**
 * Side sheet from the md breakpoint up, bottom sheet (vaul, with drag physics) below it.
 * Same content either way, so forms never fork between breakpoints.
 */
export function ResponsiveSheet({
  open,
  onOpenChange,
  title,
  description,
  footer,
  zone = 'ink',
  onInteractOutside,
  children,
  className,
}: ResponsiveSheetProps) {
  const isDesktop = useIsDesktop();

  const header = (
    <div className="flex items-start justify-between gap-4 border-b border-line px-6 pb-4 pt-5">
      <div className="min-w-0">
        {isDesktop ? (
          <DialogPrimitive.Title className="text-title-2">{title}</DialogPrimitive.Title>
        ) : (
          <Drawer.Title className="text-title-2">{title}</Drawer.Title>
        )}
        {description &&
          (isDesktop ? (
            <DialogPrimitive.Description className="mt-1 text-body text-ink-muted">
              {description}
            </DialogPrimitive.Description>
          ) : (
            <Drawer.Description className="mt-1 text-body text-ink-muted">{description}</Drawer.Description>
          ))}
      </div>
      <IconButton label="Close" size="icon-sm" className="-me-2 -mt-1" onClick={() => onOpenChange(false)}>
        <X />
      </IconButton>
    </div>
  );

  const body = (
    <>
      {header}
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-5">{children}</div>
      {footer && (
        <div className="border-t border-line bg-surface px-6 py-4 pb-[max(16px,env(safe-area-inset-bottom))]">
          {footer}
        </div>
      )}
    </>
  );

  if (isDesktop) {
    return (
      <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}>
        <DialogPrimitive.Portal>
          <DialogPrimitive.Overlay className="anim-overlay fixed inset-0 z-[60] bg-black/50" />
          <DialogPrimitive.Content
            onInteractOutside={onInteractOutside}
            {...(description ? {} : { 'aria-describedby': undefined })}
            className={cn(
              'anim-sheet float fixed inset-y-0 right-0 z-[61] flex w-full max-w-[520px] flex-col rounded-s-overlay border-e-0 bg-surface text-ink outline-none',
              className,
            )}
          >
            <span className={cn('absolute inset-x-0 top-0 h-1', stripe[zone])} aria-hidden />
            {body}
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      </DialogPrimitive.Root>
    );
  }

  return (
    <Drawer.Root open={open} onOpenChange={onOpenChange} shouldScaleBackground={false}>
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-[60] bg-black/50" />
        <Drawer.Content
          onInteractOutside={onInteractOutside}
          {...(description ? {} : { 'aria-describedby': undefined })}
          className={cn(
            'float fixed inset-x-0 bottom-0 z-[61] flex max-h-[92dvh] flex-col rounded-t-overlay bg-surface text-ink outline-none',
            className,
          )}
        >
          <span className={cn('absolute inset-x-0 top-0 h-1 rounded-t-overlay', stripe[zone])} aria-hidden />
          <div className="mx-auto mt-3 h-1.5 w-10 shrink-0 rounded-full bg-line-strong/60" aria-hidden />
          {body}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
