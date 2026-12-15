'use client';

import * as React from 'react';
import { SignBand } from '@/components/layout/sign-band';
import { useCan } from '@/features/auth/session-provider';
import { Census } from './census';
import { Panel } from './panel-boundary';
import {
  ActivityPanel,
  ConditionsPanel,
  IntakePanel,
  NewestPatientsPanel,
  PerDoctorPanel,
  SeverityPanel,
  SpecializationsPanel,
  WorkloadPanel,
} from './panels';
import type { DashboardRange } from './queries';
import { RangeSelect } from './range-select';

/** Page frame: sign band with the range control, the census sentence, then seven independent panels. */
export function DashboardView({ range, tz }: { range: DashboardRange; tz: string }) {
  const can = useCan();
  const [switching, setSwitching] = React.useState(false);

  return (
    <div className="flex flex-col gap-5">
      <SignBand
        zone="ink"
        title="Dashboard"
        fetching={switching}
        actions={<RangeSelect onPendingChange={setSwitching} />}
      />

      <Panel title="Census" height={150}>
        <Census range={range} tz={tz} />
      </Panel>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-12">
        <Panel title="Patient intake" height={280} className="md:col-span-2 xl:col-span-8">
          <IntakePanel range={range} tz={tz} />
        </Panel>
        <Panel title="Severity mix" height={280} className="md:col-span-2 xl:col-span-4">
          <SeverityPanel />
        </Panel>
        <Panel title="Patients per doctor" height={480} className="md:col-span-2 xl:col-span-7">
          <PerDoctorPanel />
        </Panel>
        <Panel title="Doctor workload" height={480} className="xl:col-span-5">
          <WorkloadPanel />
        </Panel>
        <Panel title="Conditions" height={430} className="xl:col-span-4">
          <ConditionsPanel />
        </Panel>
        <Panel title="Specializations" height={430} className="xl:col-span-4">
          <SpecializationsPanel />
        </Panel>
        <Panel
          title={can('audit:read') ? 'Recent activity' : 'Newest patients'}
          height={430}
          className="md:col-span-2 xl:col-span-4"
        >
          {can('audit:read') ? <ActivityPanel /> : <NewestPatientsPanel />}
        </Panel>
      </div>
    </div>
  );
}
