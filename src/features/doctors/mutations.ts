'use client';

import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { errorMessage, isApiError } from '@/lib/api/api-error';
import { invalidateAfterDoctorWrite, invalidateAfterPatientWrite } from '@/lib/query/invalidate';
import { qk } from '@/lib/query/query-keys';
import { surname, withDoctorPrefix } from '@/lib/format/person';
import type { DoctorListItemDto, PaginationMeta, PatientDto } from '@/shared';
import { doctorsApi } from './client';
import { doctorDetailQuery } from './queries';

type ListData = { data: DoctorListItemDto[]; meta: { pagination: PaginationMeta } };

/** Removes a doctor from every cached list page right away, and returns what to restore on failure. */
function removeFromLists(qc: QueryClient, id: string) {
  const snapshots = qc.getQueriesData<ListData>({ queryKey: qk.doctors.lists() });
  for (const [key, value] of snapshots) {
    if (!value?.data.some((d) => d.id === id)) continue;
    qc.setQueryData<ListData>(key, {
      ...value,
      data: value.data.filter((d) => d.id !== id),
      meta: {
        pagination: { ...value.meta.pagination, total: Math.max(0, value.meta.pagination.total - 1) },
      },
    });
  }
  return snapshots;
}

/**
 * Deletes a doctor. The row disappears immediately and comes back if the server refuses.
 * Needs the current version, so it reads the detail first (usually already cached and fresh).
 */
export function useDeleteDoctor(options?: { onDeleted?: () => void; onHasPatients?: () => void }) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const doctor = await qc.fetchQuery({ ...doctorDetailQuery(doctorsApi, id), staleTime: 0 });
      await doctorsApi.remove(id, doctor.version);
      return doctor;
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: qk.doctors.lists() });
      return { snapshots: removeFromLists(qc, id) };
    },
    onError: (error, _id, context) => {
      for (const [key, value] of context?.snapshots ?? []) qc.setQueryData(key, value);
      if (isApiError(error) && error.is('DOCTOR_HAS_ACTIVE_PATIENTS')) options?.onHasPatients?.();
      else toast.error('Could not delete the doctor', { description: errorMessage(error) });
    },
    onSuccess: async (doctor) => {
      qc.removeQueries({ queryKey: qk.doctors.detail(doctor.id) });
      toast.success('Doctor deleted', { description: withDoctorPrefix(doctor.name) });
      options?.onDeleted?.();
    },
    onSettled: () => invalidateAfterDoctorWrite(qc),
  });
}

/** Adds an existing patient to a doctor's list. */
export function useLinkPatient(doctorId: string, doctorName: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (patientId: string) => doctorsApi.linkPatient(doctorId, patientId),
    onSuccess: async () => {
      await invalidateAfterPatientWrite(qc);
      toast.success(`Added to Dr. ${surname(doctorName)}'s list`);
    },
    onError: (error) => {
      if (isApiError(error) && error.is('PATIENT_DOCTOR_LIMIT')) return; // shown inline by the picker
      toast.error('Could not add the patient', { description: errorMessage(error) });
    },
  });
}

/**
 * Removes a patient from a doctor's list. Reversible, so there is no confirmation: the toast offers
 * Undo for a few seconds instead.
 */
export function useUnlinkPatient(doctorId: string, doctorName: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ patientId }: { patientId: string; patientName: string }) =>
      doctorsApi.unlinkPatient(doctorId, patientId),
    onSuccess: async (_res, { patientId, patientName }) => {
      await invalidateAfterPatientWrite(qc);
      toast(`${patientName} removed from Dr. ${surname(doctorName)}'s list`, {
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
    onError: (error) => toast.error('Could not remove the patient', { description: errorMessage(error) }),
  });
}

/** Creates a patient directly under a doctor (the doctor is fixed). */
export function useCreatePatientUnderDoctor(doctorId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: Parameters<typeof doctorsApi.createPatient>[1]): Promise<PatientDto> =>
      (await doctorsApi.createPatient(doctorId, body)).data,
    onSuccess: () => invalidateAfterPatientWrite(qc),
  });
}
