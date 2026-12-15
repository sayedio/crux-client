import type { DoctorPatientListParams } from '@/features/doctors/api';
import type { Fetcher } from '@/lib/api/fetcher';
import type {
  AssignmentDto,
  CreatePatientInput,
  PaginationMeta,
  PatientDto,
  PatientListItemDto,
  PatientOptionDto,
  UpdatePatientInput,
} from '@/shared';

export interface PatientListParams extends DoctorPatientListParams {
  doctorId?: string | undefined;
  unassigned?: boolean | undefined;
}

type Paged = { pagination: PaginationMeta };

export const createPatientsApi = (f: Fetcher) => ({
  list: (p: PatientListParams, signal?: AbortSignal) =>
    f<PatientListItemDto[], Paged>('/patients', { query: { ...p }, signal }),
  get: (id: string, signal?: AbortSignal) => f<PatientDto>(`/patients/${id}`, { signal }),
  create: (body: CreatePatientInput) => f<PatientDto>('/patients', { method: 'POST', body }),
  update: (id: string, body: UpdatePatientInput) =>
    f<PatientDto>(`/patients/${id}`, { method: 'PATCH', body }),
  remove: (id: string, version: number) => f(`/patients/${id}`, { method: 'DELETE', query: { version } }),
  assignments: (id: string, signal?: AbortSignal) =>
    f<AssignmentDto[]>(`/patients/${id}/assignments`, { signal }),
  options: (p: { q?: string | undefined; excludeDoctorId?: string | undefined }, signal?: AbortSignal) =>
    f<PatientOptionDto[]>('/patients/options', { query: { ...p, limit: 20 }, signal }),
});

export type PatientsApi = ReturnType<typeof createPatientsApi>;
