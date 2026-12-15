'use client';

import { useQuery } from '@tanstack/react-query';
import { AlertCircle } from 'lucide-react';
import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Combobox } from '@/components/ui/combobox';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { patientsApi } from '@/features/patients/client';
import { patientOptionsQuery } from '@/features/patients/queries';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { isApiError } from '@/lib/api/api-error';
import { withDoctorPrefix } from '@/lib/format/person';
import { useLinkPatient } from './mutations';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  doctor: { id: string; name: string };
}

/** Picks a patient who is not yet on this doctor's list and adds them. */
export function AddExistingPatientDialog({ open, onOpenChange, doctor }: Props) {
  const [query, setQuery] = React.useState('');
  const [selected, setSelected] = React.useState<string | undefined>();
  const [limitError, setLimitError] = React.useState(false);
  const debounced = useDebouncedValue(query, 250);
  const results = useQuery({ ...patientOptionsQuery(patientsApi, debounced, doctor.id), enabled: open });
  const link = useLinkPatient(doctor.id, doctor.name);

  const options = (results.data ?? []).map((p) => ({
    value: p.id,
    label: p.name,
    description: `${p.condition.label}, age ${p.age}`,
    hint: p.code,
  }));
  const chosen = results.data?.find((p) => p.id === selected);
  const atLimit = limitError || (chosen?.activeDoctorCount ?? 0) >= 10;

  const reset = () => {
    setQuery('');
    setSelected(undefined);
    setLimitError(false);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) reset();
        onOpenChange(next);
      }}
    >
      <DialogContent
        title="Add an existing patient"
        description={`Choose a patient to add to ${withDoctorPrefix(doctor.name)}'s list.`}
        size="md"
        className="overflow-visible"
      >
        <div className="flex flex-col gap-5">
          <Field label="Patient" htmlFor="existing-patient">
            <Combobox
              id="existing-patient"
              value={selected}
              onValueChange={(v) => {
                setSelected(v);
                setLimitError(false);
              }}
              options={options}
              onSearchChange={setQuery}
              loading={results.isFetching}
              selectedLabel={chosen?.name ?? 'Selected patient'}
              placeholder="Search by name or code"
              searchPlaceholder="Type a name or a code such as PT-1337"
              emptyText="No patients found"
            />
          </Field>

          {atLimit && (
            <p className="flex items-start gap-2 text-caption font-semibold text-danger" role="alert">
              <AlertCircle className="mt-px size-3.5 shrink-0" aria-hidden />
              This patient already has 10 doctors, which is the most allowed.
            </p>
          )}

          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button
              variant="ceil"
              disabled={!selected || atLimit}
              loading={link.isPending}
              onClick={() =>
                selected &&
                link.mutate(selected, {
                  onSuccess: () => {
                    reset();
                    onOpenChange(false);
                  },
                  onError: (e) => {
                    if (isApiError(e) && e.is('PATIENT_DOCTOR_LIMIT')) setLimitError(true);
                  },
                })
              }
            >
              Add to list
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
