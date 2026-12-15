'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as React from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Dialog, DialogClose, DialogContent } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { Select } from '@/components/ui/select';
import { errorMessage } from '@/lib/api/api-error';
import { ROLE_LABELS, toOptions } from '@/lib/format/labels';
import { generatePassword } from '@/lib/password';
import { qk } from '@/lib/query/query-keys';
import { passwordSchema, type Role, type UpdateUserInput, type UserDto } from '@/shared';
import { usersApi } from './client';
import { CopyablePassword } from './user-sheet';

/** One update call for role and status changes. The API refuses changes to your own account or the last super admin. */
export function useUpdateUser(onDone?: () => void) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: UpdateUserInput; success: string }) =>
      usersApi.update(id, body),
    onSuccess: async (_res, vars) => {
      await qc.invalidateQueries({ queryKey: qk.users.all });
      toast.success(vars.success);
      onDone?.();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
}

export function ChangeRoleDialog({ user, onClose }: { user: UserDto | null; onClose: () => void }) {
  const [role, setRole] = React.useState<Role | undefined>(undefined);
  const update = useUpdateUser(onClose);
  const current = role ?? user?.role;

  return (
    <Dialog open={user !== null} onOpenChange={(open) => !open && onClose()}>
      {user && (
        <DialogContent
          size="sm"
          title={`Change role for ${user.name}`}
          description="The new role applies the next time they load a page."
          hideClose
        >
          <Field label="Role" htmlFor="change-role">
            <Select
              id="change-role"
              value={current}
              onValueChange={(v) => setRole(v as Role)}
              options={toOptions(ROLE_LABELS)}
            />
          </Field>
          <div className="mt-6 flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="secondary" disabled={update.isPending}>
                Cancel
              </Button>
            </DialogClose>
            <Button
              loading={update.isPending}
              disabled={!current || current === user.role}
              onClick={() =>
                current &&
                update.mutate({
                  id: user.id,
                  body: { role: current },
                  success: `${user.name} is now ${ROLE_LABELS[current].toLowerCase()}`,
                })
              }
            >
              Save role
            </Button>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}

export function ResetPasswordDialog({ user, onClose }: { user: UserDto | null; onClose: () => void }) {
  const [password, setPassword] = React.useState(() => generatePassword());
  const [touched, setTouched] = React.useState(false);
  const check = passwordSchema.safeParse(password);
  const error = touched && !check.success ? check.error.issues[0]?.message : undefined;

  const reset = useMutation({
    mutationFn: (id: string) => usersApi.resetPassword(id, { newPassword: password }),
    onSuccess: () => {
      toast.success('Temporary password set', { description: 'Their other sessions were signed out.' });
      onClose();
    },
    onError: (e) => toast.error(errorMessage(e)),
  });

  return (
    <Dialog open={user !== null} onOpenChange={(open) => !open && onClose()}>
      {user && (
        <DialogContent
          size="md"
          title={`Set a temporary password for ${user.name}`}
          description="Copy it before you save. They can change it from Settings after signing in."
          hideClose
        >
          <Field
            label="Temporary password"
            htmlFor="reset-password"
            error={error}
            hint="At least 12 characters with a letter and a number."
          >
            <CopyablePassword
              id="reset-password"
              value={password}
              onChange={(v) => {
                setPassword(v);
                setTouched(true);
              }}
              invalid={Boolean(error)}
              describedById={`reset-password-${error ? 'error' : 'hint'}`}
            />
          </Field>
          <div className="mt-6 flex justify-end gap-2">
            <DialogClose asChild>
              <Button variant="secondary" disabled={reset.isPending}>
                Cancel
              </Button>
            </DialogClose>
            <Button
              loading={reset.isPending}
              onClick={() => {
                setTouched(true);
                if (check.success) reset.mutate(user.id);
              }}
            >
              Set password
            </Button>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
