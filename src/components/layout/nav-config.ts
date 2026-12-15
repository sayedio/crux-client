import type { LucideIcon } from 'lucide-react';
import { Gauge, Settings2, Stethoscope, UsersRound } from 'lucide-react';
import type { Route } from 'next';

export type NavZone = 'ink' | 'ceil' | 'scrub';

export interface NavItem {
  href: Route;
  label: string;
  icon: LucideIcon;
  zone: NavZone;
  /** `G` then this key. */
  hotkey: string;
}

/** The three zones. Each keeps its color everywhere that entity appears. */
export const ZONE_NAV: NavItem[] = [
  { href: '/dashboard' as Route, label: 'Dashboard', icon: Gauge, zone: 'ink', hotkey: 'H' },
  { href: '/doctors' as Route, label: 'Doctors', icon: Stethoscope, zone: 'ceil', hotkey: 'D' },
  { href: '/patients' as Route, label: 'Patients', icon: UsersRound, zone: 'scrub', hotkey: 'P' },
];

export const SETTINGS_NAV: NavItem = {
  href: '/settings' as Route,
  label: 'Settings',
  icon: Settings2,
  zone: 'ink',
  hotkey: 'S',
};

export const zoneStyles: Record<
  NavZone,
  { chip: string; active: string; stripe: string; text: string; tile: string }
> = {
  ink: {
    chip: 'bg-ink',
    active: 'bg-surface-2 text-ink',
    stripe: 'bg-ink',
    text: 'text-ink',
    tile: 'bg-ink text-canvas',
  },
  ceil: {
    chip: 'bg-ceil',
    active: 'bg-ceil-tint text-ceil',
    stripe: 'bg-ceil',
    text: 'text-ceil',
    tile: 'bg-ceil text-on-zone',
  },
  scrub: {
    chip: 'bg-scrub',
    active: 'bg-scrub-tint text-scrub',
    stripe: 'bg-scrub',
    text: 'text-scrub',
    tile: 'bg-scrub text-on-zone',
  },
};

export function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function titleForPath(pathname: string): string {
  const all = [...ZONE_NAV, SETTINGS_NAV];
  return all.find((i) => isActive(pathname, i.href))?.label ?? 'Crux Doctor Tracker';
}
