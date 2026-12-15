'use client';

import * as React from 'react';
import { ConfirmDialog } from '@/components/feedback/confirm-dialog';
import { Button } from '@/components/ui/button';
import { ResponsiveSheet } from '@/components/ui/sheet';

interface FormSheetProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  zone: 'ceil' | 'scrub' | 'ink';
  /** The id of the `<form>` inside, so the footer button can submit it. */
  formId: string;
  submitLabel: string;
  isSubmitting: boolean;
  isDirty: boolean;
  children: React.ReactNode;
}

/**
 * Sheet chrome for create and edit forms: sticky footer, "Discard changes?" guard, and
 * Ctrl or Cmd plus Enter to submit from anywhere inside.
 */
export function FormSheet({
  open,
  onClose,
  title,
  description,
  zone,
  formId,
  submitLabel,
  isSubmitting,
  isDirty,
  children,
}: FormSheetProps) {
  const [confirmOpen, setConfirmOpen] = React.useState(false);

  const requestClose = () => {
    if (isSubmitting) return;
    if (isDirty) setConfirmOpen(true);
    else onClose();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      (document.getElementById(formId) as HTMLFormElement | null)?.requestSubmit();
    }
  };

  return (
    <>
      <ResponsiveSheet
        open={open}
        onOpenChange={(next) => {
          if (!next) requestClose();
        }}
        title={title}
        {...(description ? { description } : {})}
        zone={zone}
        footer={
          <div className="flex items-center justify-between gap-3" onKeyDown={onKeyDown}>
            <p className="hidden text-caption text-ink-muted sm:block">Ctrl+Enter to save</p>
            <div className="ms-auto flex gap-2">
              <Button variant="secondary" onClick={requestClose} disabled={isSubmitting}>
                Cancel
              </Button>
              <Button
                type="submit"
                form={formId}
                variant={zone === 'scrub' ? 'scrub' : zone === 'ink' ? 'primary' : 'ceil'}
                loading={isSubmitting}
              >
                {submitLabel}
              </Button>
            </div>
          </div>
        }
      >
        <div onKeyDown={onKeyDown}>{children}</div>
      </ResponsiveSheet>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Discard changes?"
        description="You have edits that are not saved. They will be lost if you close this form."
        confirmLabel="Discard changes"
        cancelLabel="Keep editing"
        tone="danger"
        onConfirm={() => {
          setConfirmOpen(false);
          onClose();
        }}
      />
    </>
  );
}
