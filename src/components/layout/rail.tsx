'use client';

import { Search } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/cn';
import { Logo } from './logo';
import { isActive, SETTINGS_NAV, ZONE_NAV, zoneStyles, type NavItem } from './nav-config';
import { ThemeToggle } from './theme-menu';
import { UserMenu } from './user-menu';

function RailLink({ item }: { item: NavItem }) {
  const pathname = usePathname();
  const active = isActive(pathname, item.href);
  const styles = zoneStyles[item.zone];
  const Icon = item.icon;
  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'group flex h-[60px] w-full flex-col items-center justify-center gap-1 rounded-control text-[11px] font-semibold transition-colors duration-[120ms]',
        active ? 'text-ink' : 'text-ink-muted hover:text-ink',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'grid h-8 w-11 place-items-center rounded-[9px] transition-colors duration-[120ms]',
          active ? styles.tile : 'group-hover:bg-surface-3/70',
        )}
      >
        <Icon className="size-[18px]" strokeWidth={1.8} />
      </span>
      {item.label}
    </Link>
  );
}

/** Tablet navigation: a 76px icon rail with labels under the icons. */
export function Rail({ onOpenPalette }: { onOpenPalette: () => void }) {
  return (
    <aside
      aria-label="Primary"
      className="fixed inset-y-0 start-0 z-30 hidden w-[76px] flex-col items-center border-e border-line bg-canvas px-2 py-4 md:flex lg:hidden"
    >
      <Link
        href="/dashboard"
        aria-label="Crux Doctor Tracker, go to dashboard"
        className="mb-5 rounded-control p-2"
      >
        <Logo variant="mark" height={28} decorative />
      </Link>
      <nav aria-label="Sections" className="flex w-full flex-col gap-1">
        {ZONE_NAV.map((item) => (
          <RailLink key={item.href} item={item} />
        ))}
      </nav>
      <div className="mt-auto flex w-full flex-col items-center gap-1">
        <button
          type="button"
          onClick={onOpenPalette}
          aria-label="Search"
          className="grid size-11 place-items-center rounded-control text-ink-muted hover:bg-surface-2 hover:text-ink"
        >
          <Search className="size-5" strokeWidth={1.75} aria-hidden />
        </button>
        <RailLink item={SETTINGS_NAV} />
        <ThemeToggle />
        <UserMenu variant="avatar" side="right" align="end" className="mt-1" />
      </div>
    </aside>
  );
}
