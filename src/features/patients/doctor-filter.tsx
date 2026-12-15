'use client';

import { useQuery } from '@tanstack/react-query';
import * as React from 'react';
import { Combobox } from '@/components/ui/combobox';
import { doctorsApi } from '@/features/doctors/client';
import { doctorDetailQuery, doctorOptionsQuery } from '@/features/doctors/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { withDoctorPrefix } from '@/lib/format/person';

/** Single doctor picker with server-side search. The selected doctor's name is read from the detail query. */
export function DoctorFilterContent({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (id: string | null) => void;
}) {
  const [query, setQuery] = React.useState('');
  const debounced = useDebouncedValue(query, 250);
  const results = useQuery(doctorOptionsQuery(doctorsApi, debounced));
  const selected = useQuery({ ...doctorDetailQuery(doctorsApi, value ?? ''), enabled: Boolean(value) });

  const options = (results.data ?? []).map((d) => ({
    value: d.id,
    label: withDoctorPrefix(d.name),
    description: d.specialization.label,
    hint: d.code,
  }));

  return (
    <Combobox
      value={value ?? undefined}
      onValueChange={(id) => onChange(id ?? null)}
      options={options}
      onSearchChange={setQuery}
      loading={results.isFetching}
      clearable
      selectedLabel={selected.data ? withDoctorPrefix(selected.data.name) : 'Selected doctor'}
      placeholder="Any doctor"
      searchPlaceholder="Search by name or code"
      emptyText="No doctors found"
    />
  );
}

/** Name for a chip; falls back until the detail loads. */
export function useDoctorName(id: string | null): string | undefined {
  const q = useQuery({ ...doctorDetailQuery(doctorsApi, id ?? ''), enabled: Boolean(id) });
  return q.data ? withDoctorPrefix(q.data.name) : undefined;
}
