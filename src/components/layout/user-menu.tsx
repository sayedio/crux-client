'use client';

import { ChevronsUpDown, LogOut, Monitor, Moon, Settings2, Sun, UserRound } from 'lucide-react';
import Link from 'next/link';
import { useTheme } from 'next-themes';
import * as React from 'react';
import { Avatar } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useSession } from '@/features/auth/session-provider';
import { useSignOut } from '@/features/auth/use-sign-out';
import { cn } from '@/lib/cn';
import { ROLE_LABELS } from '@/lib/format/labels';

interface UserMenuProps {
  /** `block` shows name and role next to the avatar (sidebar); `avatar` is just the avatar. */
  variant: 'block' | 'avatar';
  className?: string;
  align?: 'start' | 'end';
  side?: 'top' | 'bottom' | 'right';
}

export function UserMenu({ variant, className, align = 'end', side = 'bottom' }: UserMenuProps) {
  const { user } = useSession();
  const { theme, setTheme } = useTheme();
  const signOut = useSignOut();
  const viewOnly = user.role === 'VIEWER';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          // The block variant already shows the name and role, so its accessible name is that text
          // plus a hidden suffix. Only the avatar-only variant needs an explicit label.
          aria-label={variant === 'block' ? undefined : `Account menu for ${user.name}`}
          className={cn(
            'flex items-center gap-2.5 rounded-control text-start transition-colors duration-[120ms] hover:bg-surface-2',
            variant === 'block' ? 'w-full p-1.5' : 'rounded-full',
            className,
          )}
        >
          {variant === 'block' ? (
            <span aria-hidden className="contents">
              <Avatar name={user.name} zone="ink" size="md" />
            </span>
          ) : (
            <Avatar name={user.name} zone="ink" size="md" />
          )}
          {variant === 'block' && (
            <>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-label text-ink">{user.name}</span>
                <span className="block truncate text-caption text-ink-muted">{ROLE_LABELS[user.role]}</span>
                <span className="sr-only">Account menu</span>
              </span>
              <ChevronsUpDown className="size-4 shrink-0 text-ink-muted" aria-hidden />
            </>
          )}
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={align} side={side} className="w-64">
        <div className="px-3 pb-2 pt-1.5">
          <p className="truncate text-label text-ink">{user.name}</p>
          <p className="truncate text-caption text-ink-muted">{user.email}</p>
          {viewOnly && (
            <p className="mt-2 rounded-control bg-surface-2 px-2.5 py-1.5 text-caption text-ink-muted">
              You have view-only access.
            </p>
          )}
        </div>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <UserRound /> Profile
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/settings">
            <Settings2 /> Settings
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuLabel>Theme</DropdownMenuLabel>
        <DropdownMenuRadioGroup value={theme ?? 'system'} onValueChange={setTheme}>
          <DropdownMenuRadioItem value="system">
            <Monitor /> System
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="light">
            <Sun /> Light
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="dark">
            <Moon /> Dark
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem destructive onSelect={() => void signOut()}>
          <LogOut /> Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
