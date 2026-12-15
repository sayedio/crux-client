'use client';

import { Search } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { IconButton } from '@/components/ui/button';
import { cn } from '@/lib/cn';
import { Logo } from './logo';
import { isActive, titleForPath, ZONE_NAV, zoneStyles } from './nav-config';
import { UserMenu } from './user-menu';

/** Mobile top bar: the mark, the current zone, search and the account menu. */
export function MobileTopbar({ onOpenPalette }: { onOpenPalette: () => void }) {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-surface px-4 md:hidden">
      <Link href="/dashboard" aria-label="Crux Doctor Tracker, go to dashboard" className="rounded-control">
        <Logo variant="mark" height={28} decorative />
      </Link>
      <p className="min-w-0 flex-1 truncate text-title-3">{titleForPath(pathname)}</p>
      <IconButton label="Search" onClick={onOpenPalette}>
        <Search />
      </IconButton>
      <UserMenu variant="avatar" side="bottom" align="end" />
    </header>
  );
}

/** Mobile bottom bar: three zone signs. The active one is a zone-tinted plate with a stripe on top. */
export function MobileTabBar() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Sections"
      className="fixed inset-x-0 bottom-0 z-30 grid grid-cols-3 gap-1 border-t border-line bg-surface px-2 pt-1.5 pb-[max(8px,env(safe-area-inset-bottom))] md:hidden"
    >
      {ZONE_NAV.map((item) => {
        const active = isActive(pathname, item.href);
        const styles = zoneStyles[item.zone];
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'relative flex h-14 flex-col items-center justify-center gap-0.5 overflow-hidden rounded-control text-caption font-semibold',
              active ? styles.active : 'text-ink-muted',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'absolute inset-x-3 top-0 h-[3px] rounded-b-full',
                active ? styles.chip : 'bg-transparent',
              )}
            />
            <Icon className="size-5" strokeWidth={1.75} aria-hidden />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
