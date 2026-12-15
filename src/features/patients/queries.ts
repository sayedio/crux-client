import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { qk } from '@/lib/query/query-keys';
import type { PatientListParams, PatientsApi } from './api';

export const patientListQuery = (api: PatientsApi, params: PatientListParams) =>
  queryOptions({
    queryKey: qk.patients.list({ ...params }),
    queryFn: ({ signal }) => api.list(params, signal),
    placeholderData: keepPreviousData,
  });

export const patientDetailQuery = (api: PatientsApi, id: string) =>
  queryOptions({
    queryKey: qk.patients.detail(id),
    queryFn: ({ signal }) => api.get(id, signal).then((r) => r.data),
  });

export const patientAssignmentsQuery = (api: PatientsApi, id: string) =>
  queryOptions({
    queryKey: qk.patients.assignments(id),
    queryFn: ({ signal }) => api.assignments(id, signal).then((r) => r.data),
  });

export const patientOptionsQuery = (api: PatientsApi, q: string, excludeDoctorId?: string) =>
  queryOptions({
    queryKey: qk.patients.options(q, excludeDoctorId),
    queryFn: ({ signal }) => api.options({ q, excludeDoctorId }, signal).then((r) => r.data),
    staleTime: 10_000,
  });
