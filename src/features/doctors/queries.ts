import { keepPreviousData, queryOptions } from '@tanstack/react-query';
import { qk } from '@/lib/query/query-keys';
import type { DoctorListParams, DoctorPatientListParams, DoctorsApi } from './api';

/** Query option factories take the API instance so the same definition runs on the server and in the browser. */

export const doctorListQuery = (api: DoctorsApi, params: DoctorListParams) =>
  queryOptions({
    queryKey: qk.doctors.list({ ...params }),
    queryFn: ({ signal }) => api.list(params, signal),
    placeholderData: keepPreviousData,
  });

export const doctorDetailQuery = (api: DoctorsApi, id: string) =>
  queryOptions({
    queryKey: qk.doctors.detail(id),
    queryFn: ({ signal }) => api.get(id, signal).then((r) => r.data),
  });

export const doctorFacetsQuery = (api: DoctorsApi) =>
  queryOptions({
    queryKey: qk.doctors.facets(),
    queryFn: () => api.facets().then((r) => r.data),
    staleTime: 60_000,
  });

export const doctorOptionsQuery = (api: DoctorsApi, q: string, excludePatientId?: string) =>
  queryOptions({
    queryKey: qk.doctors.options(q, excludePatientId),
    queryFn: ({ signal }) => api.options({ q, excludePatientId }, signal).then((r) => r.data),
    staleTime: 10_000,
  });

export const doctorPatientsQuery = (api: DoctorsApi, id: string, params: DoctorPatientListParams) =>
  queryOptions({
    queryKey: qk.doctors.patients(id, { ...params }),
    queryFn: ({ signal }) => api.patients(id, params, signal),
    placeholderData: keepPreviousData,
  });
