'use client';

import * as React from 'react';
import { SignBand } from '@/components/layout/sign-band';
import { useCan, useSession } from '@/features/auth/session-provider';
import { Census } from './census';
import { Panel } from './panel-boundary';
import {
  ActivityPanel,
  ConditionsPanel,
  IntakePanel,
  NewestPatientsPanel,
  PerDoctorPanel,
  ProfilePanel,
  SeverityPanel,
  SpecializationsPanel,
} from './panels';
import { RANGE_PHRASES, type DashboardRange } from './queries';
import { RangeSelect } from './range-select';

function greeting(hour: number): string {
  if (hour < 5) return 'Good evening';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/** Header with the range control, the totals strip, then independent panels that load and fail on their own. */
export function DashboardView({ range, tz }: { range: DashboardRange; tz: string }) {
  const can = useCan();
  const { user } = useSession();
  const [switching, setSwitching] = React.useState(false);
  const hour = Number(
    new Intl.DateTimeFormat('en-US', { hour: 'numeric', hourCycle: 'h23', timeZone: tz }).format(new Date()),
  );
  const firstName = user.name.split(' ')[0] ?? user.name;

  return (
    <div className="flex flex-col gap-6">
      <SignBand
        zone="ink"
        title="Dashboard"
        description={
          <span suppressHydrationWarning>
            {greeting(hour)}, {firstName}. Totals are live; new records cover {RANGE_PHRASES[range]}.
          </span>
        }
        fetching={switching}
        actions={<RangeSelect onPendingChange={setSwitching} />}
      />

      <Panel title="Totals" height={130}>
        <Census range={range} tz={tz} />
      </Panel>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-12">
        <Panel title="Patient intake" height={320} className="md:col-span-2 xl:col-span-8">
          <IntakePanel range={range} tz={tz} />
        </Panel>
        <Panel title="Severity mix" height={320} className="md:col-span-2 xl:col-span-4">
          <SeverityPanel />
        </Panel>
        <Panel title="Caseload by doctor" height={420} className="md:col-span-2 xl:col-span-7">
          <PerDoctorPanel range={range} tz={tz} />
        </Panel>
        <Panel title="Patient profile" height={420} className="md:col-span-2 xl:col-span-5">
          <ProfilePanel />
        </Panel>
        <Panel title="Conditions" height={392} className="xl:col-span-4">
          <ConditionsPanel />
        </Panel>
        <Panel title="Specializations" height={392} className="xl:col-span-4">
          <SpecializationsPanel />
        </Panel>
        <Panel
          title={can('audit:read') ? 'Recent activity' : 'Newest patients'}
          height={392}
          className="md:col-span-2 xl:col-span-4"
        >
          {can('audit:read') ? <ActivityPanel /> : <NewestPatientsPanel />}
        </Panel>
      </div>
    </div>
  );
}
