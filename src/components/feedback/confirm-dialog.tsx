'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
} from '@/components/ui/dialog';

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger';
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
}

/** Confirmation for irreversible actions. The confirm button repeats the action's name ("Delete patient"). */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel,
  cancelLabel = 'Cancel',
  tone = 'default',
  loading,
  onConfirm,
}: ConfirmDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        title={title}
        description={description}
        tone={tone}
        footer={
          <>
            <AlertDialogCancel asChild>
              <Button variant="secondary" disabled={loading}>
                {cancelLabel}
              </Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button
                variant={tone === 'danger' ? 'danger' : 'primary'}
                loading={loading}
                onClick={(e) => {
                  // Keep the dialog open while the request runs; the caller closes it on success.
                  e.preventDefault();
                  void onConfirm();
                }}
              >
                {confirmLabel}
              </Button>
            </AlertDialogAction>
          </>
        }
      />
    </AlertDialog>
  );
}

interface VersionConflictDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReload: () => void;
  noun: 'doctor' | 'patient';
}

/** Shown on 409 VERSION_CONFLICT: someone else saved first. */
export function VersionConflictDialog({ open, onOpenChange, onReload, noun }: VersionConflictDialogProps) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent
        title={`This ${noun} was changed by someone else`}
        description="Reload to see the latest details. Your edits in the form are kept until you reload."
        footer={
          <>
            <AlertDialogCancel asChild>
              <Button variant="secondary">Keep editing</Button>
            </AlertDialogCancel>
            <AlertDialogAction asChild>
              <Button onClick={onReload}>Reload latest</Button>
            </AlertDialogAction>
          </>
        }
      />
    </AlertDialog>
  );
}
