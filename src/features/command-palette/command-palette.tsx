'use client';

import { useQuery } from '@tanstack/react-query';
import { Command } from 'cmdk';
import {
  CornerDownLeft,
  Gauge,
  Monitor,
  Moon,
  Plus,
  Search,
  Settings2,
  Stethoscope,
  Sun,
  UsersRound,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useTheme } from 'next-themes';
import * as React from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Kbd } from '@/components/ui/kbd';
import { doctorsApi } from '@/features/doctors/client';
import { doctorOptionsQuery } from '@/features/doctors/queries';
import { patientsApi } from '@/features/patients/client';
import { patientOptionsQuery } from '@/features/patients/queries';
import { useCan } from '@/features/auth/session-provider';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { cn } from '@/lib/cn';
import { withDoctorPrefix } from '@/lib/format/person';

interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

interface StaticItem {
  id: string;
  label: string;
  keywords: string;
  icon: React.ReactNode;
  run: () => void;
}

const itemClass =
  'flex min-h-11 cursor-pointer items-center gap-3 rounded-control px-3 py-2 text-body text-ink outline-none data-[selected=true]:bg-surface-2 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-ink-muted';
const headingClass =
  '[&_[cmdk-group-heading]]:px-3 [&_[cmdk-group-heading]]:pb-1 [&_[cmdk-group-heading]]:pt-3 [&_[cmdk-group-heading]]:text-caption [&_[cmdk-group-heading]]:font-semibold [&_[cmdk-group-heading]]:text-ink-muted';

/**
 * Command palette: jump anywhere, find a doctor or patient by name or code, or trigger an action.
 * Live results come from the same `/options` endpoints the pickers use.
 */
export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const router = useRouter();
  const can = useCan();
  const { setTheme } = useTheme();
  const [query, setQuery] = React.useState('');
  const debounced = useDebouncedValue(query.trim(), 200);
  const searching = open && debounced.length >= 2;

  const doctors = useQuery({ ...doctorOptionsQuery(doctorsApi, debounced), enabled: searching });
  const patients = useQuery({ ...patientOptionsQuery(patientsApi, debounced), enabled: searching });

  const go = (href: string) => {
    onOpenChange(false);
    router.push(href as never);
  };

  const statics: { heading: string; items: StaticItem[] }[] = [
    {
      heading: 'Go to',
      items: [
        {
          id: 'go-dashboard',
          label: 'Dashboard',
          keywords: 'home overview analytics',
          icon: <Gauge />,
          run: () => go('/dashboard'),
        },
        {
          id: 'go-doctors',
          label: 'Doctors',
          keywords: 'physicians list',
          icon: <Stethoscope />,
          run: () => go('/doctors'),
        },
        {
          id: 'go-patients',
          label: 'Patients',
          keywords: 'people list',
          icon: <UsersRound />,
          run: () => go('/patients'),
        },
        {
          id: 'go-settings',
          label: 'Settings',
          keywords: 'profile password appearance',
          icon: <Settings2 />,
          run: () => go('/settings'),
        },
      ],
    },
    {
      heading: 'Actions',
      items: [
        ...(can('doctor:create')
          ? [
              {
                id: 'new-doctor',
                label: 'Add doctor',
                keywords: 'new create',
                icon: <Plus />,
                run: () => go('/doctors?sheet=new'),
              },
            ]
          : []),
        ...(can('patient:create')
          ? [
              {
                id: 'new-patient',
                label: 'Add patient',
                keywords: 'new create',
                icon: <Plus />,
                run: () => go('/patients?sheet=new'),
              },
            ]
          : []),
      ],
    },
    {
      heading: 'Theme',
      items: [
        {
          id: 'theme-system',
          label: 'Use system theme',
          keywords: 'appearance auto',
          icon: <Monitor />,
          run: () => {
            setTheme('system');
            onOpenChange(false);
          },
        },
        {
          id: 'theme-light',
          label: 'Use light theme',
          keywords: 'appearance day',
          icon: <Sun />,
          run: () => {
            setTheme('light');
            onOpenChange(false);
          },
        },
        {
          id: 'theme-dark',
          label: 'Use dark theme',
          keywords: 'appearance night',
          icon: <Moon />,
          run: () => {
            setTheme('dark');
            onOpenChange(false);
          },
        },
      ],
    },
  ];

  const needle = query.trim().toLowerCase();
  const matches = (item: StaticItem) =>
    !needle || `${item.label} ${item.keywords}`.toLowerCase().includes(needle);
  const doctorRows = doctors.data ?? [];
  const patientRows = patients.data ?? [];
  const nothing =
    needle.length > 0 &&
    statics.every((g) => g.items.filter(matches).length === 0) &&
    doctorRows.length === 0 &&
    patientRows.length === 0 &&
    !doctors.isFetching &&
    !patients.isFetching;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setQuery('');
        onOpenChange(next);
      }}
    >
      <DialogContent
        title="Search and commands"
        hideTitle
        hideClose
        size="lg"
        className="top-[18%] max-h-[min(70dvh,560px)] -translate-y-0 p-0 [&>div:first-child]:hidden [&>div:last-child]:p-0"
      >
        <Command shouldFilter={false} loop label="Search and commands" className="flex flex-col">
          <div className="flex items-center gap-3 border-b border-line px-5">
            <Search className="size-[18px] shrink-0 text-ink-muted" aria-hidden />
            <Command.Input
              value={query}
              onValueChange={setQuery}
              placeholder="Search doctors, patients, or type a command"
              className="h-14 flex-1 bg-transparent text-input text-ink outline-none placeholder:text-ink-muted/80"
            />
            <Kbd>Esc</Kbd>
          </div>
          <Command.List className={cn('max-h-[min(52dvh,420px)] overflow-y-auto p-2', headingClass)}>
            {doctorRows.length > 0 && (
              <Command.Group heading="Doctors">
                {doctorRows.slice(0, 6).map((d) => (
                  <Command.Item
                    key={d.id}
                    value={`doctor-${d.id}`}
                    onSelect={() => go(`/doctors/${d.id}`)}
                    className={itemClass}
                  >
                    <Stethoscope className="!text-ceil" />
                    <span className="min-w-0 flex-1 truncate font-semibold">{withDoctorPrefix(d.name)}</span>
                    <span className="truncate text-caption text-ink-muted">{d.specialization.label}</span>
                    <span className="text-caption text-ink-muted">{d.code}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
            {patientRows.length > 0 && (
              <Command.Group heading="Patients">
                {patientRows.slice(0, 6).map((p) => (
                  <Command.Item
                    key={p.id}
                    value={`patient-${p.id}`}
                    onSelect={() => go(`/patients/${p.id}`)}
                    className={itemClass}
                  >
                    <UsersRound className="!text-scrub" />
                    <span className="min-w-0 flex-1 truncate font-semibold">{p.name}</span>
                    <span className="truncate text-caption text-ink-muted">{p.condition.label}</span>
                    <span className="text-caption text-ink-muted">{p.code}</span>
                  </Command.Item>
                ))}
              </Command.Group>
            )}
            {statics.map((group) => {
              const items = group.items.filter(matches);
              if (items.length === 0) return null;
              return (
                <Command.Group key={group.heading} heading={group.heading}>
                  {items.map((item) => (
                    <Command.Item key={item.id} value={item.id} onSelect={item.run} className={itemClass}>
                      {item.icon}
                      <span className="flex-1">{item.label}</span>
                    </Command.Item>
                  ))}
                </Command.Group>
              );
            })}
            {(doctors.isFetching || patients.isFetching) && searching && (
              <p className="px-3 py-2 text-caption text-ink-muted">Searching</p>
            )}
            {nothing && (
              <p className="px-3 py-8 text-center text-body text-ink-muted">
                Nothing matches &ldquo;{query.trim()}&rdquo;.
              </p>
            )}
          </Command.List>
          <div className="flex items-center gap-4 border-t border-line px-5 py-2.5 text-caption text-ink-muted">
            <span className="flex items-center gap-1.5">
              <Kbd>
                <CornerDownLeft className="size-3" aria-hidden />
              </Kbd>
              Open
            </span>
            <span className="flex items-center gap-1.5">
              <Kbd>Up</Kbd>
              <Kbd>Down</Kbd>
              Move
            </span>
            <span className="ms-auto hidden sm:inline">Try a code such as DR-42 or PT-1337</span>
          </div>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
