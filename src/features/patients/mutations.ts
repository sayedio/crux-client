'use client';

import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { doctorsApi } from '@/features/doctors/client';
import { errorMessage, isApiError } from '@/lib/api/api-error';
import { invalidateAfterPatientWrite } from '@/lib/query/invalidate';
import { qk } from '@/lib/query/query-keys';
import type { PaginationMeta, PatientListItemDto } from '@/shared';
import { patientsApi } from './client';
import { patientDetailQuery } from './queries';

type ListData = { data: PatientListItemDto[]; meta: { pagination: PaginationMeta } };

function removeFromLists(qc: QueryClient, id: string) {
  const snapshots = qc.getQueriesData<ListData>({ queryKey: qk.patients.lists() });
  for (const [key, value] of snapshots) {
    if (!value?.data.some((p) => p.id === id)) continue;
    qc.setQueryData<ListData>(key, {
      ...value,
      data: value.data.filter((p) => p.id !== id),
      meta: { pagination: { ...value.meta.pagination, total: Math.max(0, value.meta.pagination.total - 1) } },
    });
  }
  return snapshots;
}

/** Deletes a patient. The row leaves the list at once and returns if the server refuses. */
export function useDeletePatient(options?: { onDeleted?: () => void }) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const patient = await qc.fetchQuery({ ...patientDetailQuery(patientsApi, id), staleTime: 0 });
      await patientsApi.remove(id, patient.version);
      return patient;
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: qk.patients.lists() });
      return { snapshots: removeFromLists(qc, id) };
    },
    onError: (error, _id, context) => {
      for (const [key, value] of context?.snapshots ?? []) qc.setQueryData(key, value);
      toast.error('Could not delete the patient', {
        description: isApiError(error) ? error.message : errorMessage(error),
      });
    },
    onSuccess: (patient) => {
      qc.removeQueries({ queryKey: qk.patients.detail(patient.id) });
      toast.success('Patient deleted', { description: patient.name });
      options?.onDeleted?.();
    },
    onSettled: () => invalidateAfterPatientWrite(qc),
  });
}

/** Adds a doctor to a patient's care team (from the patient page). */
export function useAddDoctorToPatient(patientId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (doctorId: string) => doctorsApi.linkPatient(doctorId, patientId),
    onSuccess: async () => {
      await invalidateAfterPatientWrite(qc);
      toast.success('Doctor added');
    },
    onError: (error) => {
      if (isApiError(error) && error.is('PATIENT_DOCTOR_LIMIT')) {
        toast.error('This patient already has 10 doctors');
        return;
      }
      toast.error('Could not add the doctor', { description: errorMessage(error) });
    },
  });
}

/** Removes a doctor from a patient's care team, with Undo. */
export function useRemoveDoctorFromPatient(patientId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ doctorId }: { doctorId: string; doctorName: string }) =>
      doctorsApi.unlinkPatient(doctorId, patientId),
    onSuccess: async (_res, { doctorId, doctorName }) => {
      await invalidateAfterPatientWrite(qc);
      toast(`${doctorName} removed from this patient`, {
        duration: 5000,
        action: {
          label: 'Undo',
          onClick: () => {
            void doctorsApi
              .linkPatient(doctorId, patientId)
              .then(() => invalidateAfterPatientWrite(qc))
              .catch((e: unknown) => toast.error('Could not undo', { description: errorMessage(e) }));
          },
        },
      });
    },
    onError: (error) => toast.error('Could not remove the doctor', { description: errorMessage(error) }),
  });
}
