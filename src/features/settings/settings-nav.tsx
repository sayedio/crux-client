'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useCan } from '@/features/auth/session-provider';
import { cn } from '@/lib/cn';
import { asRoute } from '@/lib/routes';
import type { Permission } from '@/shared';

const ITEMS: { href: string; label: string; permission?: Permission }[] = [
  { href: '/settings', label: 'Profile' },
  { href: '/settings/users', label: 'Users', permission: 'user:read' },
  { href: '/settings/vocabularies', label: 'Vocabularies', permission: 'taxonomy:manage' },
  { href: '/settings/activity', label: 'Activity', permission: 'audit:read' },
];

/** Sub navigation for Settings. Sections the role can't use are left out, not greyed. */
export function SettingsNav() {
  const can = useCan();
  const pathname = usePathname();
  const items = ITEMS.filter((i) => !i.permission || can(i.permission));

  return (
    <nav
      aria-label="Settings sections"
      className="no-scrollbar -mt-1 flex gap-1 overflow-x-auto border-b border-line"
    >
      {items.map((item) => {
        const active = item.href === '/settings' ? pathname === item.href : pathname.startsWith(item.href);
        return (
          <Link
            key={item.href}
            href={asRoute(item.href)}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative flex h-11 shrink-0 items-center px-4 text-label text-ink-muted transition-colors duration-[120ms] hover:text-ink',
              'after:absolute after:inset-x-3 after:-bottom-px after:h-0.5 after:rounded-full after:bg-transparent',
              active && 'text-ink after:bg-ink',
            )}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
