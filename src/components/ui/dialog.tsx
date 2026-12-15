'use client';

import { X } from 'lucide-react';
import { AlertDialog as AlertPrimitive, Dialog as DialogPrimitive } from 'radix-ui';
import * as React from 'react';
import { cn } from '@/lib/cn';
import { IconButton } from './button';

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;

interface DialogContentProps extends React.ComponentProps<typeof DialogPrimitive.Content> {
  title: string;
  description?: string;
  /** Visually hide the title (it is still announced). */
  hideTitle?: boolean;
  size?: 'sm' | 'md' | 'lg';
  /** Hide the corner close button (use when the footer already has Cancel). */
  hideClose?: boolean;
}

const sizes = { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-2xl' } as const;

export function DialogContent({
  title,
  description,
  hideTitle,
  size = 'md',
  hideClose,
  className,
  children,
  ...props
}: DialogContentProps) {
  return (
    <DialogPrimitive.Portal>
      <DialogPrimitive.Overlay className="anim-overlay fixed inset-0 z-[60] bg-black/50" />
      <DialogPrimitive.Content
        className={cn(
          'anim-pop float fixed left-1/2 top-1/2 z-[61] flex max-h-[min(88dvh,720px)] w-[calc(100vw-24px)] -translate-x-1/2 -translate-y-1/2 flex-col rounded-overlay bg-surface text-ink outline-none',
          sizes[size],
          className,
        )}
        {...props}
      >
        <div className="flex items-start justify-between gap-4 px-6 pb-2 pt-5">
          <div className="min-w-0">
            <DialogPrimitive.Title className={cn('text-title-3', hideTitle && 'sr-only')}>
              {title}
            </DialogPrimitive.Title>
            {description ? (
              <DialogPrimitive.Description className="mt-1 text-body text-ink-muted">
                {description}
              </DialogPrimitive.Description>
            ) : (
              <DialogPrimitive.Description className="sr-only">{title}</DialogPrimitive.Description>
            )}
          </div>
          {!hideClose && (
            <DialogPrimitive.Close asChild>
              <IconButton label="Close" size="icon-sm" className="-me-2 -mt-1">
                <X />
              </IconButton>
            </DialogPrimitive.Close>
          )}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-6 pt-2">{children}</div>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}

export const AlertDialog = AlertPrimitive.Root;
export const AlertDialogTrigger = AlertPrimitive.Trigger;

interface AlertDialogContentProps extends React.ComponentProps<typeof AlertPrimitive.Content> {
  title: string;
  description: React.ReactNode;
  /** Pre-built footer buttons (use AlertDialogCancel / AlertDialogAction). */
  footer: React.ReactNode;
  tone?: 'default' | 'danger';
}

export function AlertDialogContent({
  title,
  description,
  footer,
  tone = 'default',
  className,
  children,
  ...props
}: AlertDialogContentProps) {
  return (
    <AlertPrimitive.Portal>
      <AlertPrimitive.Overlay className="anim-overlay fixed inset-0 z-[60] bg-black/50" />
      <AlertPrimitive.Content
        className={cn(
          'anim-pop float fixed left-1/2 top-1/2 z-[61] w-[calc(100vw-24px)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-overlay bg-surface p-6 text-ink outline-none',
          className,
        )}
        {...props}
      >
        <AlertPrimitive.Title className={cn('text-title-3', tone === 'danger' && 'text-ink')}>
          {title}
        </AlertPrimitive.Title>
        <AlertPrimitive.Description asChild>
          <div className="mt-2 text-body text-ink-muted">{description}</div>
        </AlertPrimitive.Description>
        {children}
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">{footer}</div>
      </AlertPrimitive.Content>
    </AlertPrimitive.Portal>
  );
}

export const AlertDialogCancel = AlertPrimitive.Cancel;
export const AlertDialogAction = AlertPrimitive.Action;
