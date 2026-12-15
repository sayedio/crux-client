'use client';

import { Search } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Kbd } from '@/components/ui/kbd';
import { cn } from '@/lib/cn';
import { Logo } from './logo';
import { isActive, SETTINGS_NAV, ZONE_NAV, zoneStyles, type NavItem } from './nav-config';
import { ThemeToggle } from './theme-menu';
import { UserMenu } from './user-menu';

function SidebarLink({ item }: { item: NavItem }) {
  const pathname = usePathname();
  const active = isActive(pathname, item.href);
  const styles = zoneStyles[item.zone];
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'group relative flex h-9 items-center gap-2.5 rounded-control px-2.5 text-label transition-[background-color,color,box-shadow] duration-[120ms]',
        active
          ? 'bg-surface text-ink shadow-[0_0_0_1px_var(--line),var(--shadow-card)]'
          : 'text-ink-muted hover:bg-surface-3/60 hover:text-ink',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'grid size-6 place-items-center rounded-[7px] transition-colors duration-[120ms]',
          active ? styles.tile : 'text-ink-muted group-hover:text-ink',
        )}
      >
        <Icon className="size-[15px]" strokeWidth={1.9} />
      </span>
      <span className="flex-1">{item.label}</span>
      <span
        aria-hidden
        className="flex items-center gap-0.5 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        <Kbd>G</Kbd>
        <Kbd>{item.hotkey}</Kbd>
      </span>
    </Link>
  );
}

/** Desktop navigation. It sits on the canvas so the working surfaces read as the foreground. */
export function Sidebar({ onOpenPalette }: { onOpenPalette: () => void }) {
  return (
    <aside
      aria-label="Primary"
      className="fixed inset-y-0 start-0 z-30 hidden w-[240px] flex-col border-e border-line bg-canvas lg:flex"
    >
      <div className="flex h-16 items-center px-5">
        <Link
          href="/dashboard"
          aria-label="Crux Doctor Tracker, go to dashboard"
          className="flex items-center gap-2.5 rounded-control text-ink"
        >
          <Logo variant="lockup" height={22} decorative />
          <span aria-hidden className="h-4 w-px bg-line-strong/50" />
          <span className="text-caption font-semibold text-ink-muted">Doctor Tracker</span>
        </Link>
      </div>

      <div className="px-3 pb-4">
        <button
          type="button"
          onClick={onOpenPalette}
          className="flex h-9 w-full items-center gap-2 rounded-control border border-line bg-surface px-2.5 text-label font-normal text-ink-muted shadow-card transition-colors duration-[120ms] hover:border-line-strong/60 hover:text-ink"
        >
          <Search className="size-4" strokeWidth={1.9} aria-hidden />
          <span className="flex-1 text-start">Search</span>
          <Kbd>Ctrl K</Kbd>
        </button>
      </div>

      <nav aria-label="Sections" className="flex flex-col gap-0.5 px-3">
        {ZONE_NAV.map((item) => (
          <SidebarLink key={item.href} item={item} />
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-0.5 px-3 pb-3">
        <SidebarLink item={SETTINGS_NAV} />
        <div className="mt-3 flex items-center gap-1 rounded-[12px] border border-line bg-surface p-1 shadow-card">
          <UserMenu variant="block" side="top" align="start" className="flex-1" />
          <ThemeToggle />
        </div>
      </div>
    </aside>
  );
}
