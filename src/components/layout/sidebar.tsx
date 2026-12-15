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
        'group relative flex h-12 items-center gap-3 overflow-hidden rounded-control ps-5 pe-3 text-label transition-colors duration-[120ms]',
        active ? styles.active : 'text-ink hover:bg-surface-2',
      )}
    >
      {/* Zone chip: a short bar that grows into a full-height stripe on the active item. */}
      <span
        aria-hidden
        className={cn(
          'absolute start-0 rounded-e-full transition-all duration-[160ms]',
          styles.chip,
          active ? 'inset-y-0 w-1' : 'top-1/2 h-5 w-1.5 -translate-y-1/2 opacity-70 group-hover:opacity-100',
        )}
      />
      <Icon className="size-[18px] shrink-0" strokeWidth={1.75} aria-hidden />
      <span className="flex-1">{item.label}</span>
      <span
        aria-hidden
        className="flex items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
      >
        <Kbd>G</Kbd>
        <Kbd>{item.hotkey}</Kbd>
      </span>
    </Link>
  );
}

export function Sidebar({ onOpenPalette }: { onOpenPalette: () => void }) {
  return (
    <aside
      aria-label="Primary"
      className="fixed inset-y-0 start-0 z-30 hidden w-[248px] flex-col border-e border-line bg-surface lg:flex"
    >
      <div className="px-5 pb-6 pt-6">
        <Link
          href="/dashboard"
          aria-label="Crux Doctor Tracker, go to dashboard"
          className="inline-flex flex-col rounded-control text-ink"
        >
          <Logo variant="lockup" height={26} decorative />
          <span className="ps-[40px] pt-1 text-caption font-semibold text-ink-muted">Doctor Tracker</span>
        </Link>
      </div>

      <nav aria-label="Sections" className="flex flex-col gap-1 px-3">
        {ZONE_NAV.map((item) => (
          <SidebarLink key={item.href} item={item} />
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-1 px-3 pb-3">
        <button
          type="button"
          onClick={onOpenPalette}
          className="group flex h-11 items-center gap-3 rounded-control px-4 text-label text-ink-muted transition-colors duration-[120ms] hover:bg-surface-2 hover:text-ink"
        >
          <Search className="size-[18px]" strokeWidth={1.75} aria-hidden />
          <span className="flex-1 text-start">Search</span>
          <Kbd>Ctrl K</Kbd>
        </button>
        <SidebarLink item={SETTINGS_NAV} />
        <div className="mt-2 flex items-center gap-1 border-t border-line pt-3">
          <UserMenu variant="block" side="top" align="start" className="flex-1" />
          <ThemeToggle />
        </div>
      </div>
    </aside>
  );
}
